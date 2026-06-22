# DevOps — Docker, K8s, CI/CD

TCS: GitLab + Ansible. BankStack: partial Docker. Streamflix: full K8s + run.ps1.

# Interview questions

## Q174: Explain every stage of your GitHub Actions YAML. How do you stop secrets leaking into logs? What's OIDC vs long-lived AWS keys in CI?

### Answer

**B-tree index** (PostgreSQL default): balanced tree, O(log n) seeks. **Composite index (a,b,c)** used when query filters on leading prefix `a`, or `a,b`, etc. — not when filtering only `c`.

**Function on column** (`UPPER(email)`) prevents index use unless expression index created.

**EXPLAIN ANALYZE** runs query, shows actual rows, seq scan vs index scan — always run before/after index on slow query. Covering index includes all SELECT columns — index-only scan avoids heap fetch.

---

## Q175: Docker: image vs container; what's a layer; why does ordering COPY after dependency-install speed builds? Multi-stage build — explain yours.

### Answer

**B-tree index** (PostgreSQL default): balanced tree, O(log n) seeks. **Composite index (a,b,c)** used when query filters on leading prefix `a`, or `a,b`, etc. — not when filtering only `c`.

**Function on column** (`UPPER(email)`) prevents index use unless expression index created.

**EXPLAIN ANALYZE** runs query, shows actual rows, seq scan vs index scan — always run before/after index on slow query. Covering index includes all SELECT columns — index-only scan avoids heap fetch.

---

## Q176: What's the difference between CMD and ENTRYPOINT? EXPOSE vs -p?

### Answer

**Question:** What's the difference between CMD and ENTRYPOINT? EXPOSE vs -p?

Explain from first principles under **DevOps — Docker, K8s, CI/CD**: define terms, walk through mechanism step-by-step, give BankStack or Streamflix example if applicable, note production edge cases. Avoid one-line answers — interviewers want to hear you think aloud.

---

## Q177: docker-compose networking — how does your app container reach the postgres container by name?

### Answer

**Docker:** image = layers (union FS); container = running instance. Multi-stage build: builder stage compiles, runtime stage copies JAR only — smaller image.

**Kubernetes:** Deployments for long-running pods, Jobs for batch (Streamflix FFmpeg). Probes: startup, liveness, readiness. ConfigMap/Secret for config.

**TCS/Barclays:** GitLab CI/CD pipelines, Ansible idempotent playbooks for config/deploy across environments.

**Streamflix K8s lessons:** Kafka probe timeout 15s; Fabric8 BOM before Spring Cloud; unique image tags not `:latest`; DB pool sizing; `enableServiceLinks: false` for GATEWAY_PORT collision.

---

## Q178: Blue-green vs rolling vs canary deployment. Which does your current pipeline do, and what would canary need?

### Answer

**Question:** Blue-green vs rolling vs canary deployment. Which does your current pipeline do, and what would canary need?

Explain from first principles under **DevOps — Docker, K8s, CI/CD**: define terms, walk through mechanism step-by-step, give BankStack or Streamflix example if applicable, note production edge cases. Avoid one-line answers — interviewers want to hear you think aloud.

---

## Q179: Ansible: what makes a task idempotent? Inventory, playbook structure, handlers. Describe one playbook you actually run at TCS.

### Answer

**Docker:** image = layers (union FS); container = running instance. Multi-stage build: builder stage compiles, runtime stage copies JAR only — smaller image.

**Kubernetes:** Deployments for long-running pods, Jobs for batch (Streamflix FFmpeg). Probes: startup, liveness, readiness. ConfigMap/Secret for config.

**TCS/Barclays:** GitLab CI/CD pipelines, Ansible idempotent playbooks for config/deploy across environments.

**Streamflix K8s lessons:** Kafka probe timeout 15s; Fabric8 BOM before Spring Cloud; unique image tags not `:latest`; DB pool sizing; `enableServiceLinks: false` for GATEWAY_PORT collision.

---

## Q180: AWS: security group vs NACL; what's in your VPC mental model; EC2 instance dies — what's your recovery story? RDS multi-AZ vs read replica.

### Answer

**Question:** AWS: security group vs NACL; what's in your VPC mental model; EC2 instance dies — what's your recovery story? RDS multi-AZ vs read replica.

Explain from first principles under **DevOps — Docker, K8s, CI/CD**: define terms, walk through mechanism step-by-step, give BankStack or Streamflix example if applicable, note production edge cases. Avoid one-line answers — interviewers want to hear you think aloud.

---

## Q181: S3: storage classes, presigned URLs (your streaming project), bucket policy vs IAM policy.

### Answer

**Question:** S3: storage classes, presigned URLs (your streaming project), bucket policy vs IAM policy.

Explain from first principles under **DevOps — Docker, K8s, CI/CD**: define terms, walk through mechanism step-by-step, give BankStack or Streamflix example if applicable, note production edge cases. Avoid one-line answers — interviewers want to hear you think aloud.

---

## Q182: IAM: role vs user vs policy. Why does your EC2 instance use a role and not embedded keys?

### Answer

**Question:** IAM: role vs user vs policy. Why does your EC2 instance use a role and not embedded keys?

Explain from first principles under **DevOps — Docker, K8s, CI/CD**: define terms, walk through mechanism step-by-step, give BankStack or Streamflix example if applicable, note production edge cases. Avoid one-line answers — interviewers want to hear you think aloud.

---

## Q183: Linux quick-fire (banks love these): find the process eating CPU; find what's listening on port 8080; tail a log for a pattern; disk full — find the biggest directories; what's a zombie process; file permissions 754 means what; what does `kill -9` actually do and why prefer `kill -15`?

### Answer

**Question:** Linux quick-fire (banks love these): find the process eating CPU; find what's listening on port 8080; tail a log for a pattern; disk full — find the biggest directories; what's a zombie process; file permissions 754 means what; what does `kill -9` actually do and why prefer `kill -15`?

Explain from first principles under **DevOps — Docker, K8s, CI/CD**: define terms, walk through mechanism step-by-step, give BankStack or Streamflix example if applicable, note production edge cases. Avoid one-line answers — interviewers want to hear you think aloud.

---

## Q184: systemd: how do you make your jar a service that restarts on crash?

### Answer

**Question:** systemd: how do you make your jar a service that restarts on crash?

Explain from first principles under **DevOps — Docker, K8s, CI/CD**: define terms, walk through mechanism step-by-step, give BankStack or Streamflix example if applicable, note production edge cases. Avoid one-line answers — interviewers want to hear you think aloud.

---

## Q185: What happens during `ssh user@host` at a high level?

### Answer

**Question:** What happens during `ssh user@host` at a high level?

Explain from first principles under **DevOps — Docker, K8s, CI/CD**: define terms, walk through mechanism step-by-step, give BankStack or Streamflix example if applicable, note production edge cases. Avoid one-line answers — interviewers want to hear you think aloud.

---

## Q186: Unit vs integration vs e2e — what did you write where in NeoBank, and what does each catch that the others miss?

### Answer

**Question:** Unit vs integration vs e2e — what did you write where in NeoBank, and what does each catch that the others miss?

Explain from first principles under **DevOps — Docker, K8s, CI/CD**: define terms, walk through mechanism step-by-step, give BankStack or Streamflix example if applicable, note production edge cases. Avoid one-line answers — interviewers want to hear you think aloud.

---

## Q187: Mockito: @Mock vs @Spy vs @MockBean; when().thenReturn vs doReturn; verify with ArgumentCaptor — give your real usage.

### Answer

**Question:** Mockito: @Mock vs @Spy vs @MockBean; when().thenReturn vs doReturn; verify with ArgumentCaptor — give your real usage.

Explain from first principles under **DevOps — Docker, K8s, CI/CD**: define terms, walk through mechanism step-by-step, give BankStack or Streamflix example if applicable, note production edge cases. Avoid one-line answers — interviewers want to hear you think aloud.

---

## Q188: Why Testcontainers over H2/embedded? Cost? How do you keep the test suite fast anyway?

### Answer

**Question:** Why Testcontainers over H2/embedded? Cost? How do you keep the test suite fast anyway?

Explain from first principles under **DevOps — Docker, K8s, CI/CD**: define terms, walk through mechanism step-by-step, give BankStack or Streamflix example if applicable, note production edge cases. Avoid one-line answers — interviewers want to hear you think aloud.

---

## Q189: How do you test code that uses the current time? Random values? Kafka producers?

### Answer

**Question:** How do you test code that uses the current time? Random values? Kafka producers?

Explain from first principles under **DevOps — Docker, K8s, CI/CD**: define terms, walk through mechanism step-by-step, give BankStack or Streamflix example if applicable, note production edge cases. Avoid one-line answers — interviewers want to hear you think aloud.

---

## Q190: What's a flaky test? Name causes and fixes. How do you test the pessimistic-locking path deterministically?

### Answer

**Question:** What's a flaky test? Name causes and fixes. How do you test the pessimistic-locking path deterministically?

Explain from first principles under **DevOps — Docker, K8s, CI/CD**: define terms, walk through mechanism step-by-step, give BankStack or Streamflix example if applicable, note production edge cases. Avoid one-line answers — interviewers want to hear you think aloud.

---

## Q191: TDD — did you use it? Honest answer + when it helps and when it slows you down.

### Answer

**Question:** TDD — did you use it? Honest answer + when it helps and when it slows you down.

Explain from first principles under **DevOps — Docker, K8s, CI/CD**: define terms, walk through mechanism step-by-step, give BankStack or Streamflix example if applicable, note production edge cases. Avoid one-line answers — interviewers want to hear you think aloud.

---

## Q192: Metrics vs logs vs traces. p50/p95/p99 — why averages lie. RED vs USE method.

### Answer

**Question:** Metrics vs logs vs traces. p50/p95/p99 — why averages lie. RED vs USE method.

Explain from first principles under **DevOps — Docker, K8s, CI/CD**: define terms, walk through mechanism step-by-step, give BankStack or Streamflix example if applicable, note production edge cases. Avoid one-line answers — interviewers want to hear you think aloud.

---

## Q193: How does Prometheus scraping work (pull model)? What's a counter vs gauge vs histogram — which is request latency?

### Answer

**Question:** How does Prometheus scraping work (pull model)? What's a counter vs gauge vs histogram — which is request latency?

Explain from first principles under **DevOps — Docker, K8s, CI/CD**: define terms, walk through mechanism step-by-step, give BankStack or Streamflix example if applicable, note production edge cases. Avoid one-line answers — interviewers want to hear you think aloud.

---

## Q194: Design the alert rules for NeoBank: which 3 alerts, what thresholds, why?

### Answer

**Question:** Design the alert rules for NeoBank: which 3 alerts, what thresholds, why?

Explain from first principles under **DevOps — Docker, K8s, CI/CD**: define terms, walk through mechanism step-by-step, give BankStack or Streamflix example if applicable, note production edge cases. Avoid one-line answers — interviewers want to hear you think aloud.

---

## Q195: A user reports a failed transfer at 14:32 yesterday. Walk me through finding it across your logs/metrics/traces (correlation ID story).

### Answer

**Question:** A user reports a failed transfer at 14:32 yesterday. Walk me through finding it across your logs/metrics/traces (correlation ID story).

Explain from first principles under **DevOps — Docker, K8s, CI/CD**: define terms, walk through mechanism step-by-step, give BankStack or Streamflix example if applicable, note production edge cases. Avoid one-line answers — interviewers want to hear you think aloud.

---
