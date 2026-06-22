# Kubernetes Deployment Troubleshooting Log

This document records every problem encountered while bringing the full Streamflix
platform up on Kubernetes (`.\run.ps1 -Target k8s`), the diagnostic approach used for
each, and the fix that was applied. Issues are listed in the order they surfaced — each
one was only visible after the previous blocker was cleared.

**Cluster context:** Docker Desktop / `kind`-style single node (`desktop-control-plane`),
images built into the local Docker daemon, `imagePullPolicy: IfNotPresent`.

---

## Summary table

| # | Symptom | Root cause | Fix (file) |
|---|---------|------------|------------|
| 1 | `kafka` rollout times out, never Ready | Readiness probe's 1s timeout too short for the check (~7s) | `k8s/10-infra.yaml` |
| 2 | `transcoder-service` CrashLoopBackOff — `NoClassDefFoundError` | Fabric8 client 6.13.4 mixed with model/api 6.9.2 from Spring Cloud BOM | `pom.xml` |
| 3 | Rebuilt image never used by the cluster | Stale `:latest` cached by kubelet + `IfNotPresent` | `run.ps1` |
| 4 | Services crash — `FATAL: sorry, too many clients already` | Hikari pool of 20/service exhausts Postgres' 100-connection limit | `k8s/00-namespace-config.yaml`, `k8s/10-infra.yaml` |
| 5 | `gateway` CrashLoopBackOff — `NumberFormatException: tcp://10.96.x.x:8080` | K8s service-link env `GATEWAY_PORT` collides with `${GATEWAY_PORT}` | `k8s/20-apps.yaml`, `k8s/30-transcoder-rbac.yaml`, `k8s/40-frontend.yaml` |

A sixth, process-level fix was also made: `run.ps1` now **fails fast** on any rollout
timeout instead of continuing silently, which is what allowed each hidden issue to be
found one at a time.

---

## 1. Kafka readiness probe timeout

**Symptom**
```
Waiting for deployment "kafka" rollout to finish: 0 of 1 updated replicas are available...
error: timed out waiting for the condition
```
The Kafka pod stayed `0/1 Running` indefinitely even though the broker logs showed
`Kafka Server started`.

**Approach**
- `kubectl describe pod -l app=kafka` showed the events:
  `Readiness probe failed: command timed out: "...kafka-broker-api-versions.sh..." timed out after 1s`.
- Ran the probe command manually inside the pod and timed it:
  `kubectl exec ... -- kafka-broker-api-versions.sh ...` took **~7 seconds**.
- The probe had no explicit `timeoutSeconds`, so it used the Kubernetes default of **1s** —
  guaranteed to fail before the JVM-based CLI tool could connect.

**Solution** — `k8s/10-infra.yaml`
```yaml
readinessProbe:
  exec:
    command: ["/opt/kafka/bin/kafka-broker-api-versions.sh", "--bootstrap-server", "localhost:9092"]
  initialDelaySeconds: 30
  periodSeconds: 10
  timeoutSeconds: 15      # added — was defaulting to 1s
  failureThreshold: 12
```

---

## 2. Transcoder Fabric8 version mismatch

**Symptom** — `transcoder-service` in `CrashLoopBackOff`:
```
Failed to instantiate [io.fabric8.kubernetes.client.KubernetesClient]:
  ... NoClassDefFoundError: io/fabric8/kubernetes/client/dsl/V1FlowControlAPIGroupDSL
```
After the first fix attempt the error simply moved to a different missing class:
```
NoClassDefFoundError: io/fabric8/kubernetes/model/jackson/GoCompatibilityModule
```

**Approach**
- The exception came from `KubernetesClientBuilder.build()`, i.e. a classpath problem, not app code.
- `mvnw dependency:tree -Dincludes=io.fabric8:*` revealed the smoking gun:
  ```
  io.fabric8:kubernetes-client:jar:6.13.4
     io.fabric8:kubernetes-client-api:jar:6.9.2     <-- mismatched
     io.fabric8:kubernetes-model-core:jar:6.9.2     <-- mismatched
     ...all model artifacts at 6.9.2
  ```
- The parent `pom.xml` pinned `kubernetes-client` to 6.13.4, but the **Spring Cloud BOM**
  (`spring-cloud-dependencies:2023.0.3`) pins `kubernetes-client-api` and every
  `kubernetes-model-*` to 6.9.2. The 6.13.4 client called classes that only exist in the
  6.13.x model/api jars → runtime `NoClassDefFoundError`.
- The first attempt (overriding only `kubernetes-client-api` + `kubernetes-httpclient-okhttp`)
  fixed `V1FlowControlAPIGroupDSL` but left all the `kubernetes-model-*` jars at 6.9.2, which
  is why the error moved to `GoCompatibilityModule` (in `kubernetes-model-jackson`).

**Solution** — `pom.xml`: import the **Fabric8 BOM first** so it wins version arbitration
over the Spring Cloud BOM and aligns *all* Fabric8 artifacts to one version.
```xml
<dependencyManagement>
  <dependencies>
    <!-- Imported FIRST so it wins over Spring Cloud's BOM -->
    <dependency>
      <groupId>io.fabric8</groupId>
      <artifactId>kubernetes-client-bom</artifactId>
      <version>${fabric8.version}</version>   <!-- 6.13.4 -->
      <type>pom</type>
      <scope>import</scope>
    </dependency>
    <dependency>
      <groupId>org.springframework.cloud</groupId>
      <artifactId>spring-cloud-dependencies</artifactId>
      ...
    </dependency>
  </dependencies>
</dependencyManagement>
```
Verified with `dependency:tree` that `kubernetes-client`, `-client-api`, and all
`kubernetes-model-*` now resolve to **6.13.4**.

> **Key Maven detail:** when two imported BOMs declare the same managed dependency, the one
> declared **earlier** in `<dependencyManagement>` wins. Order matters.

---

## 3. Stale `:latest` image cache (fixes never reaching the cluster)

**Symptom** — after rebuilding the transcoder image, the pod *still* threw the original
Fabric8 error. The running pod's image digest never changed:
```
docker.io/streamflix/transcoder-service@sha256:94ec952...   <- old, from the very first build
```
even though `docker images` showed `:latest` pointing at a freshly built digest (`ad5ce82...`).

**Approach**
- Compared the pod's `.status.containerStatuses[0].imageID` against the freshly built
  `docker images` digest — they differed. The pod was running the **first ever** build.
- Force-deleted the pod; the brand-new pod *still* came up on the old digest.
- Inspected the jars inside the built image (`unzip -l app.jar`) — confirmed the image on
  disk was correct, so the problem was purely *which image the kubelet served*.
- Root cause: with `imagePullPolicy: IfNotPresent` and the tag `:latest`, the kubelet treats
  the image as "already present" by name and **never refreshes** it when `docker build`
  re-points `:latest` to a new digest. The first build's image is cached forever.

**Solution** — `run.ps1`: stop relying on a mutable `:latest`. Every run computes a unique
tag, tags all images with it, and pins every workload to that tag.
```powershell
$tag = "run-$(Get-Date -Format 'yyyyMMddHHmmss')"
# Build-Images / Tag-Images tag each image as :latest AND :$tag
...
# After kubectl apply, pin everything to the unique tag:
kubectl -n streamflix patch configmap streamflix-config --type merge --patch-file <ffmpeg-image-patch.json>
kubectl -n streamflix set image deploy/<svc> <svc>=streamflix/<svc>:$tag
```
Because the kubelet has never seen `:$tag`, `IfNotPresent` resolves it fresh from the shared
local store every run.

**Bonus bug this also fixed:** the FFmpeg transcode Jobs reference the image via the
`FFMPEG_IMAGE` ConfigMap value. With `:latest`, the Job pod's *default* pull policy is
`Always`, which would try to pull `streamflix/ffmpeg:latest` from Docker Hub and fail (no
such public image). A non-`latest` tag defaults to `IfNotPresent`, using the local image.

> Two PowerShell quirks fixed along the way:
> - `"$n:latest"` is parsed as a drive reference; must be `"${n}:latest"`.
> - Inline JSON passed to `kubectl patch -p '...'` gets its quotes stripped when forwarded to
>   a native exe — written to a `--patch-file` instead.

---

## 4. Postgres connection exhaustion

**Symptom** — `streaming-service` (and others) crash during startup:
```
FATAL: sorry, too many clients already
org.hibernate.HibernateException: Unable to determine Dialect without JDBC metadata
```

**Approach**
- The Hibernate "Unable to determine Dialect" message is a *downstream* effect; grepped the
  logs for the real cause and found Postgres' `SQLState: 53300` → `too many clients already`.
- Counted expected connections from `common/.../application-base.yml`:
  `spring.datasource.hikari.maximum-pool-size: ${DB_POOL_MAX:20}` — **20 per service**.
- DB-backed workloads: auth (1) + upload (1) + streaming (2) + notification (2) + transcoder (1)
  = 7 pods × 20 = **140 connections** at steady state, and even more while old + new pods
  overlap during a rolling update. Postgres' default `max_connections` is **100** → overflow.

**Solution** — two complementary, image-free (config-only) changes:

- `k8s/00-namespace-config.yaml` — cap the per-service pool:
  ```yaml
  DB_POOL_MAX: "5"
  ```
  New worst case: 7 × 5 = 35, ~70 during rollout overlap — comfortably under the limit.

- `k8s/10-infra.yaml` — give Postgres headroom anyway:
  ```yaml
  - name: postgres
    image: postgres:16-alpine
    args: ["-c", "max_connections=200"]
  ```

---

## 5. Gateway env-var collision (`GATEWAY_PORT`)

**Symptom** — both old and new `gateway` pods CrashLoopBackOff:
```
ConversionFailedException: Failed to convert from type [String] to type [Integer]
  for value [tcp://10.96.85.115:8080]
NumberFormatException: For input string: "tcp://10.96.85.115:8080"
```

**Approach**
- Both image versions failed identically → not an image/code-version problem, but the
  environment.
- The bad value `tcp://10.96.x.x:8080` is exactly the Kubernetes **legacy service-link env
  var**. For a Service named `gateway`, the kubelet injects `GATEWAY_PORT=tcp://<clusterIP>:8080`.
- `gateway/.../application.yml` has `server.port: ${GATEWAY_PORT:8080}`. Spring resolved
  `GATEWAY_PORT` from the injected service env (the `tcp://...` URL) instead of the intended
  port number, then failed to parse it as an `Integer`.
- The other services don't collide because their port placeholders (`AUTH_PORT`, `STREAM_PORT`,
  …) don't match their Service-derived env names (`AUTH_SERVICE_PORT`, `STREAMING_SERVICE_PORT`, …).

**Solution** — disable the legacy service-link env injection on every Spring deployment
(they use DNS service names, not link vars anyway). Added to each pod spec in
`k8s/20-apps.yaml`, `k8s/30-transcoder-rbac.yaml`, and `k8s/40-frontend.yaml`:
```yaml
spec:
  enableServiceLinks: false
  containers:
    - ...
```
Applied to all of them for defense-in-depth against future name collisions.

---

## 6. Process fix: fail fast on rollout timeout

Originally `run.ps1` looped through `kubectl rollout status` but ignored the exit code, so a
failed rollout was silently skipped and the script reported partial success. Added an explicit
check so the script stops at the first failing deployment and points at the right debug command:
```powershell
kubectl -n streamflix rollout status "deploy/$d" --timeout=180s
if ($LASTEXITCODE -ne 0) { throw "Rollout failed for $d (see 'kubectl -n streamflix describe pod -l app=$d')." }
```

---

## Final state

All 14 workloads `Ready` / `Running` (the `minio-init` Job correctly shows `Succeeded`), and
the gateway health endpoint returns:
```
200 {"status":"UP","groups":["liveness","readiness"]}
```

### Accessing the stack
This is a `kind`-style cluster without host NodePort mappings, so `localhost:30080/30088`
are not reachable directly. Use port-forwards:
```powershell
kubectl -n streamflix port-forward svc/frontend 8080:80    # UI  -> http://localhost:8080
kubectl -n streamflix port-forward svc/gateway 8088:8080   # API -> http://localhost:8088
```

### Teardown
```powershell
.\run.ps1 -Target k8s -Down
```

---

## Files changed

| File | Change |
|------|--------|
| `pom.xml` | Import Fabric8 `kubernetes-client-bom` first to align all Fabric8 artifacts to 6.13.4 |
| `run.ps1` | Unique per-run image tag + pin all workloads/ConfigMap to it; fail-fast on rollout timeout |
| `k8s/00-namespace-config.yaml` | Add `DB_POOL_MAX: "5"` |
| `k8s/10-infra.yaml` | Kafka probe `timeoutSeconds: 15`; Postgres `max_connections=200` |
| `k8s/20-apps.yaml` | `enableServiceLinks: false` on all five service deployments |
| `k8s/30-transcoder-rbac.yaml` | `enableServiceLinks: false` on the transcoder deployment |
| `k8s/40-frontend.yaml` | `enableServiceLinks: false` on the frontend deployment |
