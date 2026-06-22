# Streamflix — Architecture & Interview Guide

# Part 1 — Project Overview & How It Is Built

## 1.1 What Streamflix Is

**Streamflix** is a distributed video platform that implements the full lifecycle:

**upload → transcode → notify → HLS playback**

A creator uploads a raw video file; the platform stages it in object storage, transcodes it into multi-bitrate HLS via FFmpeg, pushes a real-time completion event to the browser, and serves adaptive playback through presigned segment URLs.

| Attribute | Value |
|-----------|-------|
| Repository type | Maven multi-module monorepo + React SPA |
| Backend language | Java 21 |
| Framework | Spring Boot 3.3.5, Spring Cloud Gateway 2023.0.3 |
| Frontend | React 18, Vite 5, TypeScript, hls.js |
| Sync communication | HTTP REST (**Implemented** — no gRPC) |
| Async communication | Apache Kafka (KRaft mode) |
| Object storage | MinIO (S3-compatible) |
| Database | PostgreSQL 16 |
| Cache / pub-sub | Redis 7 |
| Transcode compute | FFmpeg in ephemeral Kubernetes Batch Jobs |

The platform is **Implemented** across seven phases (scaffolding through K8s deployment). Remaining work is production hardening — see [Part 4](#part-4--alternative--better-approaches).

---

## 1.2 Repository Layout & Module Responsibilities

```
video-streamining-plat/
├── common/                 # Shared JPA entities, repos, Flyway DDL, application-base.yml
├── gateway/                # Spring Cloud Gateway (:8080)
├── auth-service/           # JWT issuer (:8081)
├── upload-service/         # Presigned upload control plane (:8082)
├── transcoder-service/     # K8s Job orchestrator + OutboxRelay (:8084)
├── streaming-service/      # HLS manifest assembly (:8083)
├── notification-service/   # Kafka → Redis → SSE (:8085)
├── frontend/               # React SPA (Vite dev :5173)
├── docker/ffmpeg/          # FFmpeg K8s Job image
├── k8s/                    # Kubernetes manifests + RBAC
├── docker-compose.yml      # Local infra (Postgres, Redis, Kafka, MinIO)
├── Dockerfile              # Parameterized service image
└── run.ps1                 # Single-run launcher (local / k8s)
```

### Service Port Map

| Module | Port | Role | Status |
|--------|------|------|--------|
| `common` | — | Shared entities (`User`, `Video`, `OutboxEvent`), Flyway migrations, `application-base.yml` | **Implemented** |
| `gateway` | 8080 | Edge routing, JWT pre-validation, Redis rate limiting, CORS | **Implemented** |
| `auth-service` | 8081 | RS256 JWT + refresh tokens, JWKS, BCrypt auth | **Implemented** |
| `upload-service` | 8082 | Presigned multipart upload control plane, transactional outbox | **Implemented** |
| `streaming-service` | 8083 | HLS master/child manifests, Redis cache, presigned segments | **Implemented** |
| `transcoder-service` | 8084 | Kafka consumer, K8s Job spawner, OutboxRelay, completion handler | **Implemented** |
| `notification-service` | 8085 | Kafka → Redis pub/sub → SSE fan-out | **Implemented** |
| `frontend` | 5173 (dev) / 30080 (k8s) | Upload UI, hls.js player, SSE notifications | **Implemented** |

---

## 1.3 Build & Run Mechanics

### Build

```powershell
# Backend — all 8 Maven modules (parent + 7 services)
.\mvnw.cmd clean install -DskipTests

# Frontend
cd frontend && npm install && npm run build
```

The parent POM ([pom.xml](../pom.xml)) pins Java 21, Spring Boot 3.3.5, Spring Cloud 2023.0.3, MinIO 8.5.12, and Fabric8 Kubernetes client 6.13.4.

### Local Development (**Implemented**)

```powershell
.\run.ps1 -Target local
```

This mode:

1. Starts Doc

---

## System architecture

# Part 2 — System Architecture

## 2.1 High-Level Architecture

```mermaid
flowchart TB
    Browser[React SPA]
    GW[API Gateway :8080]
    Auth[Auth Service :8081]
    Upload[Upload Service :8082]
    Stream[Streaming Service :8083]
    Notify[Notification Service :8085]
    Trans[Transcoder Orchestrator :8084]
    MinIO[(MinIO)]
    PG[(PostgreSQL)]
    Redis[(Redis)]
    Kafka[(Kafka)]
    K8sJob[FFmpeg K8s Job]

    Browser -->|HTTPS control plane| GW
    Browser -->|PUT presigned| MinIO
    Browser -->|GET segments presigned| MinIO
    GW --> Auth
    GW --> Upload
    GW --> Stream
    GW --> Notify
    Upload --> PG
    Upload --> MinIO
    Upload -->|outbox write| PG
    Trans -->|OutboxRelay poll| PG
    Trans --> Kafka
    Kafka --> Trans
    Trans --> K8sJob
    K8sJob --> MinIO
    Trans --> PG
    Kafka --> Notify
    Notify --> Redis
    Notify -->|SSE| Browser
    Stream --> PG
    Stream --> Redis
    Stream --> MinIO
    GW --> Redis
```

All client JSON APIs traverse the gateway. Video bytes never touch the JVM tier — they flow directly between the browser and MinIO via presigned URLs.

---

## 2.2 Control Plane vs Data Plane

| Plane | Traffic | Path | Rationale |
|-------|---------|------|-----------|
| **Control plane** | JSON APIs (auth, upload initiate/complete, manifests, SSE subscribe) | Browser → Gateway → Service | Authorization, validation, metadata |
| **Data plane** | Raw video bytes (upload PUTs), HLS segment GETs | Browser ↔ MinIO directly | Avoids proxying GB through JVM/gateway |

**Implemented:** Upload service never reads request bodies containing video data. Streaming service serves manifest text only; segment bytes come from presigned MinIO GET URLs.

**Planned:** CDN (CloudFront/Cloudflare) in front of MinIO for segment delivery at scale.

---

## 2.3 End-to-End Flows

### 2.3.1 Registration & Login (**Implemented**)

1. Client `POST /api/auth/register` with `{ email, username, password }`
2. Auth service hashes password with **BCrypt**, persists `users` row
3. Client `POST /api/auth/login` → receives `{ accessToken, refreshToken, expiresInSeconds }`
4. Access JWT: **RS256**, 15-minute TTL, signed by auth-service private key
5. Refresh token: hashed in `refresh_tokens`, rotated on `POST /api/auth/refresh`
6. Gateway and all services validate JWT offline via `/.well-known/jwks.json`

**Gap (D1):** Blueprint specifies access token in memory + refresh in HttpOnly cookie. **Implemented** stores both in `localStorage` (`sf.tokens`) — XSS exposure risk.

**Gap (D7):** No Redis `jti` denylist or logout endpoint. Access tokens valid until natural expiry.

---

### 2.3.2 Upload Flow (**Implemented**)

```mermaid
sequenceDiagram
    participant B as Browser
    participant G as Gateway
    participant U as Upload Service
    participant M as MinIO
    participant PG as PostgreSQL
    participant R as OutboxRelay
    participant K as Kafka

    B->>G: POST /api/upload/initiate
    G->>U: forward (JWT validated)
    U->>PG: INSERT videos(UPLOADED), upload_sessions
    U->>M: CreateMultipartUpload
    U-->>B: uploadId, presigned PUT URLs per part

    loop Each part
        B->>M: PUT part (direct, no gateway)
        M-->>B: ETag
    end

    B->>G: POST /api/upload/{id}/complete {parts}
    G->>U: forward
    U->>M: CompleteMultipartUpload
    U->>M: statObject (verify size)
    U->>PG: UPDATE videos(STAGED) + INSERT outbox_events
    U-->>B: 200 {videoId, STAGED}

    loop Every 1s
        R->>PG: claimUnpublished FOR UPDATE SKIP LOCKED
        R->>K: publish video.uploaded
        R->>PG: markPublished
    end
```

Key implementation details from [UploadService.java](../upload-service/src/main/java/com/streamflix/upload/service/UploadService.java):

- **Video row created at initiate** (not only at complete) — enables slug/title upfront
- Presigned multipart URLs include `uploadId` and `partNumber` query params (1-hour TTL)
- `complete()` calls `statObject` — server never trusts client size claims
- Outbox event `video.uploaded` written in the **same `@Transactional`** as status → `STAGED`

**Gap (D10):** No SHA-256 checksum capture or verification — integrity is size/existence only.

---

### 2.3.3 Outbox → Kafka Relay (**Implemented**)

[OutboxRelay.java](../transcoder-service/src/main/java/com/streamflix/transcoder/outbox/OutboxRelay.java) runs in transcoder-service:

```java
@Scheduled(fixedDelay = 1000)
@Transactional
void relay() {
    var batch = outbox.claimUnpublished(PageRequest.of(0, 50));
    for (var event : batch) {
        kafka.send(event.getEventType(), event.getAggregateId().toString(), event.getPayload().toString());
    }
    outbox.markPublished(batch.stream().map(e -> e.getId()).toList());
}
```

[OutboxEventRepository](../common/src/main/java/com/streamflix/common/repository/OutboxEventRepository.java) uses `FOR UPDATE SKIP LOCKED` (`lock.timeout = -2`) so multiple relay instances never claim the same rows.

**Design note:** Relay lives in transcoder-service rather than a dedicated microservice or Debezium CDC connector (**Planned**). This couples outbox publishing to the transcoder deployment but avoids extra infrastructure for a learning project.

---

### 2.3.4 Transcode Flow (**Implemented**)

1. `VideoUploadedConsumer` receives `video.uploaded` from Kafka (consumer group `transcoder-grp`)
2. `VideoClaimService.claim()` sets status `TRANSCODING`; skips if already `TRANSCODING` or `READY` (idempotency)
3. `KubernetesJobSpawner.spawn()` creates Job `transcode-{videoId}` with FFmpeg image, resource limits (1–4 CPU, 2–4 Gi memory)
4. `JobWatcher` blocks until Job succeeds or fails (`activeDeadlineSeconds`, `backoffLimit`, `ttlSecondsAfterFinished`)
5. FFmpeg Job ([entrypoint.sh](../docker/ffmpeg/entrypoint.sh)):
   - Downloads raw object from `video-staging` bucket
   - Produces ABR ladder: 240p/480p/720p/1080p as classic `.ts` segments (`-hls_time 6`)
   - Uploads HLS tree + `poster.jpg` + `result.json` to `video-hls` bucket
6. `Trans

---

## Interview questions

## Q1: Design a YouTube-like upload pipeline.

### Answer

Separate control plane (metadata APIs) from data plane (direct-to-storage), use async events for transcode, serve via CDN-backed HLS.

Key components: ingress API, object storage staging, message queue, transcode workers, metadata DB, manifest service, CDN. Bottlenecks: upload bandwidth (solved by direct-to-storage), transcode CPU (solved by worker pool/Jobs), playback (solved by CDN + ABR).

Upload service → MinIO staging → outbox → Kafka → transcoder orchestrator → FFmpeg K8s Job → HLS in MinIO → streaming service manifests → hls.js playback.

**Follow-up:** How do you handle a 100 GB file? → Multipart upload with resumable parts, lifecycle policies on staging bucket.

---

## Q2: Why separate control plane and data plane?

### Answer

Control plane handles small JSON requests (auth, metadata); data plane moves large blobs directly between client and storage, bypassing application servers.

Proxying video through JVM wastes memory (entire file buffered or streamed through limited thread pool), creates a single throughput bottleneck, and increases cloud egress costs. Presigned URLs delegate transfer to S3/MinIO infrastructure designed for it.

Browser PUTs parts directly to MinIO. Gateway never sees video bytes. Streaming service returns manifest text; segments fetched via presigned GET.

**Follow-up:** What about CORS? → MinIO must allow browser origin and expose `ETag` header for multipart complete.

---

## Q3: How would you scale to 1M concurrent viewers?

### Answer

CDN for segment delivery, manifest service horizontally scaled with Redis cache, separate transcode from read path, shard Kafka by videoId.

At 1M viewers watching 2 Mbps average = 2 Tbps egress — impossible without CDN edge caching. Manifest service becomes read-heavy: cache master/child playlists in Redis/CDN, presign or use signed cookies for segments. Database: read replicas for metadata, connection pooling (PgBouncer).

Foundation is correct (presigned segments, Redis manifest cache) but missing CDN, cache stampede protection, and analytics pipeline.

**Follow-up:** How long should presigned URLs live? → Balance security (short) vs player buffer (long). We use 15 minutes for segments.

---

## Q4: Microservices vs monolith — when would you split differently?

### Answer

Split when components have different scaling profiles, deployment cadences, or team ownership boundaries.

Monolith wins for early-stage: simpler transactions, debugging, deployment. Split when independent scaling (transcode CPU vs API latency), technology heterogeneity, or fault isolation justify the distributed-systems tax.

7 services — arguably upload+streaming could merge (both lightweight I/O), but transcode orchestrator justifies separation due to K8s client dependency and different resource profile.

**Follow-up:** What's the cost of your split? → Shared DB couples services; outbox relay in transcoder is a smell; no service mesh.

---

## Q5: How does your API gateway add value vs direct service access?

### Answer

Single entry point for TLS, routing, rate limiting, JWT pre-validation, CORS — keeps services focused on domain logic.

Gateway pattern enables cross-cutting concerns without duplicating in every service. Trade-off: extra network hop, potential bottleneck (mitigated by reactive gateway + horizontal scaling).

Spring Cloud Gateway on `:8080` routes `/api/auth/**`, `/api/upload/**`, `/api/stream/**`, `/api/notifications/**`. Rate limits: auth 5 rps/IP, upload 10 rps/user.

**Follow-up:** Why not validate JWT only in gateway? → Defense in depth: services enforce ownership (`PRIVATE` videos) and business rules (`READY` status).

---

## Q6: Walk me through what happens when a user uploads a 2 GB video.

### Answer

Initiate → get presigned URLs → PUT parts to MinIO → complete → verify → STAGED + outbox → relay → Kafka → transcode Job → READY → SSE notification → playback.

Each step is async after complete. Multipart splits into ≥5 MiB parts (MinIO minimum). Frontend uses 10 MiB chunks. Total parts = ceil(size / 10MiB).

See [UploadService.java](../upload-service/src/main/java/com/streamflix/upload/service/UploadService.java) and [UploadPanel.tsx](../frontend/src/components/UploadPanel.tsx).

**Follow-up:** What if complete is called twice? → `409 CONFLICT` — session already completed.

---

## Q7: What is the single biggest bottleneck in your architecture?

### Answer

Transcode compute — FFmpeg is CPU-bound and each video spawns a K8s Job with scheduling overhead.

Upload and playback paths are I/O-bound and scale horizontally. Transcode is the slow step (minutes for long videos). At scale: worker pools, GPU nodes, or managed transcoding APIs.

One Job per video, 1–4 CPU cores, `activeDeadlineSeconds` timeout. No KEDA autoscaling.

**Follow-up:** How would you prioritize VIP uploads? → Priority Kafka topics or separate consumer groups.

---

## Q8: How do you ensure eventual consistency across services?

### Answer

Transactional outbox for DB→Kafka, idempotent consumers, at-least-once delivery with dedup.

Saga pattern for multi-step workflows. Our pipeline is mostly linear with status enum as source of truth. Outbox guarantees DB and event agree; claim service prevents duplicate transcode.

`videos.status` is the consistency anchor. Outbox relay + `VideoClaimService` handle duplicates.

**Follow-up:** What about zombie jobs? → `activeDeadlineSeconds` + `FAILED` status; no automatic retry (**Gap**).

---

## Q9: Explain your deployment: local vs K8s.

### Answer

Local: Docker infra + host JVMs (browser-friendly MinIO URLs). K8s: everything in `streamflix` namespace with NodePorts.

Local mode trades production parity for developer experience (presigned URLs resolve on localhost). K8s mode enables FFmpeg Jobs but has MinIO hostname issue for browsers.

`run.ps1 -Target local|k8s` automates both. See [run.ps1](../run.ps1).

**Follow-up:** How do you manage config? → ConfigMap + Secret in K8s; env vars locally.

---

## Q10: What happens if PostgreSQL goes down?

### Answer

All stateful services fail readiness probes and stop receiving traffic. In-flight uploads/transcodes may fail mid-transaction.

No circuit breaker fallback (**Gap**). Streaming could serve stale Redis-cached manifests briefly. Transcode Jobs in-flight would complete but orchestrator couldn't record results.

Readiness probes check DB connectivity. No Resilience4j fallback.

**Follow-up:** How would you add resilience? → Circuit breaker on DB, read replicas, cached manifest stale-while-revalidate.

---

## Q11: How would you add a video browse/catalog feature?

### Answer

New endpoint querying `idx_videos_ready_public` partial index, paginated, with title search via `pg_trgm`.

Consider Elasticsearch for full-text search at scale. Cache popular lists in Redis. CDN-cache thumbnail URLs.

Index exists, no API or frontend list (**Gap**). Frontend uses manual videoId input or SSE events.

**Follow-up:** N+1 query problem? → Batch-fetch renditions or denormalize thumbnail key on `videos` row.

---

## Q12: Why presigned URLs instead of proxying through API?

### Answer

Offloads bandwidth to object storage; keeps JVM memory flat regardless of file size.

Presigned URLs are cryptographically signed, time-limited grants. MinIO/S3 handles multipart protocol, erasure coding, and horizontal scaling natively.

Upload presign TTL 1 hour; segment presign TTL 15 minutes. See [MinioProps](../upload-service/src/main/java/com/streamflix/upload/config/MinioProps.java).

**Follow-up:** Can presigned URLs be stolen? → Yes, within TTL. Mitigate with short TTL, IP restriction (not implemented), or POST policy conditions.

---

## Q13: How does multipart upload work?

### Answer

Client splits file into parts ≥5 MiB, uploads each via presigned PUT, collects ETags, server calls `CompleteMultipartUpload`.

S3/MinIO multipart protocol: `CreateMultipartUpload` → N × `UploadPart` → `CompleteMultipartUpload` with ordered ETags. Failed parts retried individually.

[CustomMinioClient](../upload-service/src/main/java/com/streamflix/upload/minio/CustomMinioClient.java) wraps protected multipart APIs. Frontend computes `partCount = ceil(size / 10MiB)`.

**Follow-up:** MinIO vs S3 compatibility? → MinIO implements S3 API; presign params differ slightly (`uploadId`, `partNumber` query params).

---

## Q14: What happens if the client lies about upload completion?

### Answer

Server calls `statObject` after `CompleteMultipartUpload` — verifies object exists and reads actual size.

Client-provided ETags are needed for multipart assembly but size claims are never trusted. Missing object → `502 BAD_GATEWAY`.

[UploadService.verify()](../upload-service/src/main/java/com/streamflix/upload/service/UploadService.java) calls `minio.statObject()`.

**Follow-up:** What about content hash? → **Gap (D10)** — no SHA-256 verification, only size/existence.

---

## Q15: How to make uploads resumable?

### Answer

Track completed parts server-side; on reconnect, return presigned URLs only for missing parts.

tus protocol standardizes this. S3 multipart naturally supports part-level retry. Need session state: which parts uploaded, their ETags.

`upload_sessions` tracks state but no resume endpoint (**Gap**). Client can retry individual part PUTs with same presigned URL if not expired.

**Follow-up:** What if presigned URL expires mid-upload? → Need re-presign endpoint for remaining parts.

---

## Q16: Why MinIO instead of AWS S3?

### Answer

Local development parity; S3-compatible API; no cloud cost for learning project.

Production would use S3 + CloudFront. MinIO runs in Docker/K8s identically. SDK code transfers with endpoint change.

`MINIO_ENDPOINT` env var switches between `localhost:9000` and `minio:9000`.

**Follow-up:** Multi-part presign with MinIO quirks? → Required `CustomMinioClient` for `CreateMultipartUpload`.

---

## Q17: Explain your staging bucket lifecycle strategy.

### Answer

Raw uploads live in `video-staging`; transcoded output in `video-hls`. Staging should expire after N days.

S3 lifecycle rules: transition to Glacier or delete after 7 days. Saves storage cost for processed videos.

No lifecycle policy configured (**Gap**). Staging objects persist indefinitely.

**Follow-up:** What about deduplication? → Content-addressable keys (SHA-256 prefix) — **Planned**, not implemented.

---

## Q18: How do you handle upload quota per user?

### Answer

Check cumulative `total_bytes` against quota at initiate time; reject if exceeded.

Need per-user storage tracking table or aggregate query. Rate limiting (10 rps/user) prevents abuse but not total storage.

No quota enforcement (**Gap**). Only rate limiting at gateway.

**Follow-up:** How at Netflix scale? → Separate billing/metering service, async quota checks.

---

## Q19: Explain the transactional outbox pattern.

### Answer

Write event to an `outbox_events` table in the same DB transaction as the business state change; a relay publishes to Kafka asynchronously.

Solves the dual-write problem: if you commit DB then crash before Kafka produce, the event is lost. Outbox makes DB the single source of truth; relay provides at-least-once delivery to Kafka.

[OutboxRelay](../transcoder-service/src/main/java/com/streamflix/transcoder/outbox/OutboxRelay.java) polls every 1s, batch size 50. Upload writes outbox in [UploadService.complete()](../upload-service/src/main/java/com/streamflix/upload/service/UploadService.java).

**Follow-up:** Polling vs CDC? → CDC (Debezium) is lower latency and decouples relay; polling is simpler.

---

## Q20: At-least-once vs exactly-once — how do you handle duplicates?

### Answer

Kafka provides at-least-once with manual offset commit. Consumers must be idempotent.

Exactly-once requires Kafka transactions + idempotent producer + transactional consumer — complex. Pragmatic approach: idempotent consumer logic + dedup keys.

`VideoClaimService.claim()` skips if status is `TRANSCODING` or `READY`. Deterministic Job name `transcode-{videoId}` prevents duplicate Jobs.

**Follow-up:** What if claim succeeds but Job spawn fails? → Status stuck at `TRANSCODING` — needs timeout/reaper (**Gap**).

---

## Q21: Why is OutboxRelay in transcoder-service? Is that a smell?

### Answer

Yes, it's coupling — relay should be independent of any consumer. Pragmatic for a learning project.

Ideal: dedicated outbox-relay service or Debezium CDC connector reading `outbox_events` WAL. Coupling means relay goes down if transcoder is down (though relay is lightweight).

Upload writes outbox; only transcoder runs relay. Both `video.uploaded` and `video.transcoded` events relayed by same component.

**Follow-up:** How to decouple? → Extract to standalone `@Scheduled` service or Debezium source connector on `outbox_events`.

---

## Q22: What is a dead-letter topic and when do you need one?

### Answer

DLT quarantines messages that fail processing after N retries, preventing poison pills from blocking the consumer.

`DefaultErrorHandler` with exponential backoff → DLT. Operators monitor DLT depth, alert, replay after fix.

**Gap** — no DLT, no `DefaultErrorHandler`. Failed transcodes set `FAILED` status but message may be lost on consumer exception.

**Follow-up:** How to replay DLT? → Manual consumer or Kafka Connect sink with retry logic.

---

## Q23: Kafka partitioning strategy for `video.uploaded`.

### Answer

Partition by `videoId` key — ensures ordered processing per video, enables parallel transcode across videos.

Producer sends with key = `aggregateId` (videoId). Consumer group assigns partitions to instances. Hot partition risk if one creator uploads thousands simultaneously.

[OutboxRelay](../transcoder-service/src/main/java/com/streamflix/transcoder/outbox/OutboxRelay.java) uses `event.getAggregateId().toString()` as Kafka key.

**Follow-up:** How many partitions? → Start with 12–24; scale with consumer instances (max one consumer per partition).

---

## Q24: When do you commit Kafka offsets?

### Answer

After successful processing — for us, after Job completes and DB is updated.

Early commit risks message loss (crash after commit, before processing). Late commit risks redelivery (at-least-once). Our manual approach: process → persist → commit.

Consumer processes transcode synchronously (blocks on Job watch), then commits.

**Follow-up:** What about long-running Jobs? → `max.poll.interval.ms` must exceed worst-case transcode time.

---

## Q25: Why Kafka instead of RabbitMQ?

### Answer

Kafka excels at high-throughput event log, replay, and multiple consumers reading same events.

RabbitMQ better for task queues with per-message ACK and complex routing. Kafka better for event sourcing, stream processing, replay for new consumers.

Two topics, two consumer groups — Kafka is appropriate. Notification and transcoder both consume different topics.

**Follow-up:** Could you use Redis Streams? → Yes for simpler setup; lose replay and durability guarantees.

---

## Q26: How would you add a `video.failed` event?

### Answer

In `TranscodeCompletionService.fail()`, write outbox event alongside `FAILED` status; relay publishes to Kafka.

Notification service would consume and push SSE error to user. DLT for unrecoverable consumer failures.

`fail()` only updates status — no outbox event (**Gap**).

**Follow-up:** Should user see failure reason? → Include error code/message in event payload.

---

## Q27: Schema registry — do you use one?

### Answer

Not currently. Production should use Avro/Protobuf with Confluent Schema Registry for contract enforcement.

JSON payloads are flexible but brittle — schema evolution causes consumer breakage. Registry enforces compatibility checks.

JSON strings in outbox `payload` JSONB and Kafka value. **Gap** — no schema registry.

**Follow-up:** How to evolve schema? → Add optional fields; never remove/rename without version bump.

---

## Q28: Why run FFmpeg in Jobs, not in the JVM?

### Answer

FFmpeg is CPU-bound and memory-hungry; isolating it prevents JVM starvation and OOMKills.

`ProcessBuilder` in Spring shares cgroup with the web container. One 4K transcode can consume all CPU, causing GC pauses on concurrent API requests. K8s Jobs get separate resource limits and scheduling.

[KubernetesJobSpawner](../transcoder-service/src/main/java/com/streamflix/transcoder/k8s/KubernetesJobSpawner.java) — 1–4 CPU, 2–4 Gi memory limits.

**Follow-up:** Job vs sidecar? → Sidecar still shares pod resources; Job is truly isolated.

---

## Q29: How does the orchestrator know transcode succeeded?

### Answer

FFmpeg Job writes `result.json` to MinIO; orchestrator reads it after Job reaches `Succeeded`.

Contract-based completion: Job is responsible for uploading output + sentinel. Orchestrator doesn't parse HLS files — decouples transcode logic from orchestration.

[entrypoint.sh](../docker/ffmpeg/entrypoint.sh) writes `hls/{videoId}/result.json` with duration, renditions, keys. [TranscodeResultReader](../transcoder-service/src/main/java/com/streamflix/transcoder/service/TranscodeResultReader.java) parses it.

**Follow-up:** What if Job succeeds but `result.json` is missing? → Orchestrator should treat as failure and retry.

---

## Q30: Explain RBAC least privilege for Job spawner.

### Answer

ServiceAccount `transcoder` gets Role limited to `batch/jobs` and `pods` CRUD + `pods/log` read in `streamflix` namespace only.

Principle of least privilege: no cluster-admin, no secrets access, no cross-namespace. If compromised, attacker can only manage Jobs in one namespace.

[k8s/30-transcoder-rbac.yaml](../k8s/30-transcoder-rbac.yaml).

**Follow-up:** Network policies? → **Gap** — no NetworkPolicy restricting Job egress to MinIO only.

---

## Q31: Job vs Deployment for batch work.

### Answer

Jobs run to completion and exit; Deployments maintain long-running replicas.

Jobs: `backoffLimit`, `activeDeadlineSeconds`, `ttlSecondsAfterFinished` for cleanup. Deployments: rolling updates, HPA. Batch = Job; streaming API = Deployment.

FFmpeg = Job (run-to-completion). All services = Deployment.

**Follow-up:** What about CronJob? → For scheduled batch (e.g., nightly cleanup), not per-upload transcode.

---

## Q32: What happens if Kafka redelivers after Job already succeeded?

### Answer

`VideoClaimService` returns false (status already `READY`); consumer skips reprocessing.

Idempotent consumer pattern. Deterministic Job name prevents duplicate Job creation even if claim check had a race.

Claim checks `TRANSCODING || READY` → skip. Job name `transcode-{videoId}` is deterministic.

**Follow-up:** Race between two consumers? → DB transaction on claim provides mutual exclusion; `FOR UPDATE` would be stronger.

---

## Q33: How would you scale transcoding to 1000 concurrent uploads?

### Answer

KEDA autoscaling on Kafka consumer lag; larger K8s node pool; GPU nodes for faster transcode; managed API fallback.

Each Job needs 1–4 CPU for minutes. 1000 concurrent = 1000–4000 CPU cores. Need cluster autoscaler, priority classes, and queue depth monitoring.

Single transcoder replica, no KEDA. Jobs compete for cluster resources.

**Follow-up:** Preemption? → Lower-priority Jobs evicted under resource pressure.

---

## Q34: Explain your ABR ladder choices.

### Answer

240p/480p/720p/1080p H.264/AAC — standard rungs covering mobile to desktop.

Bitrates: 400k/1.2M/2.8M/5M video + 64–128k audio. hls.js switches based on measured throughput. More rungs = better adaptation but more storage/transcode cost.

Configurable via `ABR_HEIGHTS` env var. FFmpeg [entrypoint.sh](../docker/ffmpeg/entrypoint.sh) maps heights to bitrates.

**Follow-up:** Why not AV1? → 5–10× slower encode; GPU required for real-time.

---

## Q35: How does HLS adaptive bitrate work?

### Answer

Player downloads master manifest listing renditions, picks one based on bandwidth, switches per segment.

Master `.m3u8` lists variants with `BANDWIDTH` and `RESOLUTION`. Media playlist lists `.ts` segments (~6s). Player estimates throughput, switches up/down without rebuffering.

Master built from `video_renditions` rows. hls.js handles ABR client-side.

**Follow-up:** What's ttfb for first frame? → Manifest fetch + first segment download. Redis cache reduces manifest latency.

---

## Q36: Master vs media playlist — what does your streaming service rewrite?

### Answer

Master manifest: built from DB (rendition metadata). Child manifest: fetched from MinIO, segment lines rewritten to presigned URLs.

Master references child playlists by relative path (`720p/index.m3u8`). Child lists segment filenames (`seg_001.ts`). We rewrite only segment lines, not `#EXT-*` tags.

[ManifestService.childManifest()](../streaming-service/src/main/java/com/streamflix/streaming/service/ManifestService.java) — presigns `prefix + segmentFilename`.

**Follow-up:** Why not presign the child playlist URL too? → Child is served through our API (auth check); segments go direct to MinIO.

---

## Q37: Why cache manifests in Redis but not segments?

### Answer

Manifests are small (KB), dynamic (presigned URLs expire), and benefit from fast regeneration. Segments are large (MB), immutable, and should be CDN-cached.

Caching segments in Redis would be expensive and hit memory limits. Segments are content-addressed and immutable once written — perfect for CDN with long TTL.

Redis caches manifest text (master 10m, child 2m). Segments served via presigned MinIO URLs.

**Follow-up:** Stale presigned URLs in cached child manifest? → 2-minute child TTL < 15-minute presign TTL. Safe margin.

---

## Q38: Cache stampede problem — how would you fix it?

### Answer

Per-key mutex: only one thread rebuilds on cache miss; others wait or serve stale.

`SET NX` lock with short TTL. First miss acquires lock, rebuilds, sets cache, releases. Others spin briefly or return stale-while-revalidate.

**Gap (D5)** — no mutex. Short TTL limits damage; viral video could cause duplicate rebuilds.

**Follow-up:** Probabilistic early expiration? → Jitter TTL to spread expirations.

---

## Q39: CMAF/fMP4 vs MPEG-TS trade-offs.

### Answer

fMP4 (CMAF) enables low-latency HLS and DASH reuse; MPEG-TS is legacy but universally compatible.

CMAF: single fragmented MP4 used by both HLS and DASH. LL-HLS requires fMP4. MPEG-TS: higher overhead, no DASH reuse, but simpler FFmpeg pipeline.

**Gap (D2)** — classic `.ts` with `EXT-X-VERSION:3`. Works with hls.js; LL-HLS deferred.

**Follow-up:** Migration path? → Change FFmpeg output format; players still support both.

---

## Q40: How would you integrate a CDN?

### Answer

CloudFront/Cloudflare origin-pull from MinIO; signed cookies for auth instead of per-segment presign.

CDN caches segments at edge (long TTL, immutable content). Manifest served from API or short-TTL CDN. Signed cookies reduce presign API calls.

Direct MinIO presign — every child manifest rewrite generates N presign calls.

**Follow-up:** Cache invalidation on re-transcode? → Versioned paths (`hls/{videoId}/v2/`) or purge API.

---

## Q41: DRM — how would you add it?

### Answer

Widevine/FairPlay via encrypted HLS (AES-128 or SAMPLE-AES) with license server.

FFmpeg produces encrypted segments; player requests license from DRM provider. `metadata.playback.drm.enabled` flag exists in schema.

`drm.enabled: false` in metadata. No encryption (**Planned**).

**Follow-up:** Forensic watermarking? → Per-user watermark in transcode — very expensive.

---

## Q42: Why SSE over WebSockets here?

### Answer

One-way server→client push is all we need. SSE is simpler, works over HTTP/2, auto-reconnects.

WebSockets: bidirectional, harder to scale, proxy issues. SSE: text/event-stream, built into HTTP, firewall-friendly. For "your video is ready" notifications, SSE is sufficient.

`SseEmitter` with `text/event-stream`. Event name: `video`.

**Follow-up:** When would you switch to WebSocket? → Live chat, collaborative editing, game state.

---

## Q43: How do you scale SSE across multiple pods?

### Answer

Redis pub/sub backplane: every pod subscribes; only the pod holding the connection delivers.

Sticky sessions are an alternative but complicate load balancing. Redis bridge decouples Kafka consumer placement from SSE connection placement.

[VideoTranscodedConsumer](../notification-service/src/main/java/com/streamflix/notification/kafka/VideoTranscodedConsumer.java) → Redis → [SseConnectionRegistry](../notification-service/src/main/java/com/streamflix/notification/sse/SseConnectionRegistry.java).

**Follow-up:** Redis down? → Notifications lost; SSE connections may survive but no new events.

---

## Q44: Why Kafka AND Redis — why not Kafka directly to SSE?

### Answer

Kafka consumer can't push to a specific browser connection — it doesn't know which pod holds it.

Kafka is a durable log for event processing. SSE needs connection-aware delivery. Redis pub/sub bridges the gap with O(1) fan-out to all pods.

2-hop: Kafka → notification consumer → Redis → SSE. Acceptable latency for async transcode completion.

**Follow-up:** Could Redis Streams replace Kafka here? → For this scale, yes. Kafka chosen for pipeline consistency.

---

## Q45: EventSource can't send Authorization header — how did you solve it?

### Answer

Use `@microsoft/fetch-event-source` library which supports custom headers via `fetch` API.

Native `EventSource` only supports GET without custom headers. Alternatives: cookie-based auth, query param token (leaks in logs), or fetch-based SSE polyfill.

[useNotifications.ts](../frontend/src/hooks/useNotifications.ts) passes `Authorization: Bearer ${accessToken}`.

**Follow-up:** Token expiry during long SSE? → Reconnect with refreshed token on 401.

---

## Q46: How many SSE connections can one instance handle?

### Answer

With virtual threads: thousands. Each connection parks a virtual thread (~KB overhead).

Bottleneck is file descriptors and memory for connection state, not threads. OS limits (`ulimit -n`) matter. Redis pub/sub fan-out is O(instances), not O(connections).

Virtual threads enabled. No load test data (**Gap**).

**Follow-up:** Connection heartbeat? → SseEmitter timeout configured; client reconnects.

---

## Q47: RS256 vs HS256 for JWT.

### Answer

RS256 (asymmetric): auth signs with private key, services verify with public key. HS256 (symmetric): shared secret — simpler but every service needs the secret.

RS256 enables offline verification via JWKS without distributing signing secrets. Key rotation: publish new key in JWKS, old tokens expire naturally.

RS256 with [JwtKeyConfig](../auth-service/src/main/java/com/streamflix/auth/config/JwtKeyConfig.java). JWKS at `/.well-known/jwks.json`.

**Follow-up:** Key rotation strategy? → Add new key to JWKS, sign with new, verify accepts both during transition.

---

## Q48: JWKS flow — step by step.

### Answer

Auth generates RSA keypair → exposes public keys at JWKS endpoint → services fetch once (cached) → validate JWT signature locally.

JWKS response: `{ "keys": [{ "kty": "RSA", "kid": "...", "n": "...", "e": "..." }] }`. JWT header `kid` selects key. Spring Security `jwk-set-uri` handles caching and refresh.

[JwksController](../auth-service/src/main/java/com/streamflix/auth/web/JwksController.java). Gateway + all services use `AUTH_JWKS_URI`.

**Follow-up:** JWKS cache TTL? → Spring caches; stale cache during rotation causes temporary 401s.

---

## Q49: Access vs refresh token — rotation, revocation.

### Answer

Access token: short-lived (15m), stateless validation. Refresh token: long-lived (30d), stored hashed in DB, rotated on use, revocable.

Rotation: each refresh issues new refresh token, invalidates old. Compromised refresh detected if old token reused (reuse detection — not implemented).

[TokenService](../auth-service/src/main/java/com/streamflix/auth/service/TokenService.java) — 15m access, 30d refresh, BCrypt-hashed storage.

**Follow-up:** No logout endpoint → **Gap (D7)**. Access tokens live until expiry.

---

## Q50: XSS risk with localStorage tokens.

### Answer

Any XSS vulnerability lets attacker read `localStorage` and steal tokens. HttpOnly cookies are immune to JS access.

Defense: CSP headers, sanitize user input, HttpOnly+Secure+SameSite cookies for refresh, in-memory access token.

**Gap (D1)** — both tokens in `localStorage` (`sf.tokens`). Functional for dev, not production-safe.

**Follow-up:** What about CSRF with cookies? → SameSite=Strict + CSRF token for state-changing requests.

---

## Q51: Gateway auth vs service auth — defense in depth.

### Answer

Gateway rejects invalid/expired tokens (coarse). Services enforce business authorization (ownership, status, visibility).

Gateway-only auth is insufficient: internal callers could bypass gateway. Service-level checks ensure `PRIVATE` videos aren't streamed by non-owners even with a valid JWT.

Gateway validates signature+expiry. Streaming checks `READY` + `ownerId` for private videos.

**Follow-up:** Should gateway pass user ID as header? → Could, but services should extract from validated JWT claims.

---

## Q52: How would you implement role-based access control?

### Answer

`@PreAuthorize("hasRole('CREATOR')")` on upload endpoints; `ADMIN` for moderation.

JWT carries `roles` claim. Method security enabled via `@EnableMethodSecurity`. Gateway doesn't check roles — services do.

**Gap (D6)** — `user_role` enum exists, all users default to `USER`, no `@PreAuthorize`.

**Follow-up:** How to assign CREATOR role? → Admin API or self-service with verification.

---

## Q53: mTLS between services — when needed?

### Answer

When network perimeter can't be trusted (multi-tenant cluster, zero-trust). Encrypts + authenticates service-to-service traffic.

Istio/Linkerd auto-mTLS. Alternative: service mesh with SPIFFE IDs. Overhead: cert rotation, latency.

**Gap (D9)** — plain HTTP within cluster/network.

**Follow-up:** Is K8s network enough? → RBAC on API server, but pod-to-pod traffic is unencrypted by default.

---

## Q54: Why JSONB for video metadata?

### Answer

Technical metadata evolves (codecs, probe data, tags) without schema migrations. Relational columns hold queried fields; JSONB holds flexible data.

GIN index on JSONB enables `@>` containment queries. Avoids 50 nullable columns for optional probe fields.

`VideoMetadata` record with `probe`, `transcode`, `descriptive`, `playback`. GIN index `idx_videos_metadata_gin`.

**Follow-up:** When to promote JSONB field to column? → When queried in every list/search endpoint.

---

## Q55: Index design for `videos` read path.

### Answer

Partial index `idx_videos_ready_public` for catalog queries; `idx_renditions_video` for manifest build; PK for direct lookup.

Partial indexes are smaller and faster — only index rows matching `WHERE` clause. Covering indexes avoid table lookups.

See [V1__init.sql](../common/src/main/resources/db/migration/V1__init.sql). Catalog API not built yet.

**Follow-up:** `pg_trgm` on title? → Index exists for fuzzy search; no search endpoint yet.

---

## Q56: Shared database anti-pattern in microservices — your take?

### Answer

It couples services and prevents independent schema evolution, but simplifies transactions and avoids distributed transaction complexity.

Database-per-service is ideal for true autonomy. Shared DB is pragmatic when: same team, strong consistency needed, event sourcing not justified.

Shared Postgres + `common` module. Flyway runs on auth, upload, transcoder (safe via locking).

**Follow-up:** Migration path? → Event sourcing + CQRS read models per service.

---

## Q57: Redis cache invalidation on transcode complete.

### Answer

Delete `stream:master:{id}` and `stream:child:{id}:*` keys when video reaches `READY`.

Options: explicit delete on event, TTL-only (stale window), versioned cache keys. Pub/sub invalidation signal to all streaming instances.

**Gap (D5)** — TTL-only (10m master, 2m child). New transcode may serve stale manifest until TTL expires.

**Follow-up:** Is stale manifest harmful? → Old manifest may 404 on segments if keys changed; short TTL limits window.

---

## Q58: Connection pooling with multiple service replicas.

### Answer

Each pod opens `DB_POOL_MAX` connections. Total = pods × services × pool size. Must stay under Postgres `max_connections`.

PgBouncer in transaction mode multiplexes connections. K8s ConfigMap sets `DB_POOL_MAX: "5"` conservatively.

5 DB-backed services, some with 2 replicas. `DB_POOL_MAX=5` in [k8s/00-namespace-config.yaml](../k8s/00-namespace-config.yaml).

**Follow-up:** What if pool exhausted? → HikariCP timeout → 503; readiness probe should catch degraded state.

---

## Q59: Liveness vs readiness vs startup probes.

### Answer

Startup: slow boot gate. Liveness: restart if wedged. Readiness: remove from service endpoints if deps down.

Startup probe prevents liveness kills during slow init (Flyway, Kafka connect). Readiness removes pod from load balancer without restart.

All services have all three probes targeting actuator endpoints. Enabled via `management.endpoint.health.probes.enabled=true`.

**Follow-up:** SSE long connections vs liveness? → SSE doesn't affect liveness; only JVM health matters.

---

## Q60: ConfigMap vs Secret pattern.

### Answer

ConfigMap for non-sensitive config (hostnames, ports). Secret for passwords, API keys (base64 encoded, not encrypted by default).

Production: sealed-secrets, External Secrets Operator, or Vault. Never commit real secrets to git.

[k8s/00-namespace-config.yaml](../k8s/00-namespace-config.yaml) — ConfigMap for endpoints, Secret for `DB_PASSWORD` and MinIO keys (dev values).

**Follow-up:** How to rotate secrets? → Update Secret, rolling restart deployments.

---

## Q61: Parameterized Dockerfile multi-stage build.

### Answer

One Dockerfile builds any service via `--build-arg MODULE=upload-service`. Builder stage caches Maven deps; runtime stage is JRE-only.

Multi-stage reduces image size (no Maven, no source). Shared builder layer caches dependencies across services.

[Dockerfile](../Dockerfile) — `MODULE` arg selects which jar to copy.

**Follow-up:** Build time optimization? → Mount `.m2` cache, build common module first.

---

## Q62: MinIO presign hostname problem in K8s.

### Answer

Services generate presigned URLs with `MINIO_ENDPOINT=http://minio:9000`. Browser can't resolve in-cluster DNS.

Fix: separate internal vs external endpoint. MinIO supports `MINIO_SERVER_URL` for external hostname in presigned URLs. Or Ingress with public domain.

**Gap** — documented in [k8s/README.md](../k8s/README.md). Local mode uses `localhost:9000` (works). K8s needs port-forward or Ingress.

**Follow-up:** Dual-endpoint pattern? → Internal for pods, external for presign generation in upload/streaming services.

---

## Q63: Graceful shutdown with Kafka consumers.

### Answer

`server.shutdown=graceful` + `terminationGracePeriodSeconds` > max transcode time. Consumer finishes in-flight, commits offset, then exits.

K8s sends SIGTERM; Spring Boot stops accepting new requests, waits for in-flight. Kafka consumer `max.poll.interval.ms` must accommodate long processing.

`server.shutdown=graceful` in application-base.yml. Transcode consumer blocks on Job watch — needs long grace period.

**Follow-up:** What if grace period exceeded? → SIGKILL; Kafka redelivers message; idempotent claim handles it.

---

## Q64: Virtual threads vs WebFlux — why gateway is reactive.

### Answer

Gateway uses WebFlux (Netty) — idiomatic for Spring Cloud Gateway, efficient for proxying. Servlet services use virtual threads for I/O-bound domain logic.

WebFlux shines at proxy/routing with backpressure. Virtual threads make blocking JDBC/Redis code scale without reactive rewrite. Mixing both is fine in microservices.

Gateway: WebFlux. All other services: MVC + virtual threads (`spring.threads.virtual.enabled=true`).

**Follow-up:** Pinning risk? → Avoid `synchronized` around blocking I/O in virtual thread code.

---

## Q65: `FOR UPDATE SKIP LOCKED` in outbox relay.

### Answer

PostgreSQL row lock that skips already-locked rows — enables multiple relay instances without duplicate processing.

`SKIP LOCKED` (lock timeout -2 in JPA) means: if another relay holds the lock, skip those rows and claim the next available. Combined with `markPublished` in same transaction.

[OutboxEventRepository.claimUnpublished()](../common/src/main/java/com/streamflix/common/repository/OutboxEventRepository.java).

**Follow-up:** What if relay crashes after Kafka send but before markPublished? → At-least-once to Kafka; consumer idempotency handles dup.

---

## Q66: Spring Cloud Gateway rate limiter key resolvers.

### Answer

Custom `KeyResolver` beans extract rate-limit key from exchange — by IP for auth, by JWT subject for upload.

Redis token bucket: `replenishRate` tokens/second, `burstCapacity` max bucket. Returns 429 when exhausted.

[RateLimiterConfig](../gateway/src/main/java/com/streamflix/gateway/config/RateLimiterConfig.java) — `ipKeyResolver` (auth), `userKeyResolver` (upload).

**Follow-up:** Distributed rate limiting? → Redis-backed — works across gateway replicas.

---

## Q67: `@Transactional` on scheduled outbox relay — why?

### Answer

Claim and markPublished must be atomic — if relay crashes mid-batch, unmarked events are reclaimed on next poll.

Transaction boundary: `claimUnpublished` (SELECT FOR UPDATE) → Kafka send → `markPublished` (UPDATE). If Kafka send fails, transaction rolls back, events remain unpublished.

Potential issue: Kafka send is outside DB transaction in practice if auto-commit — current code sends then marks in same `@Transactional` method. Kafka failure could leave events claimed but not published if not careful.

**Follow-up:** Ideal pattern? → Send to Kafka, then mark in same TX with idempotent producer.

---

## Q68: What would you productionize first?

### Answer

(1) Stable JWT keys + HttpOnly cookies, (2) CDN/public MinIO endpoint, (3) Kafka DLT + observability, (4) PVCs + image registry.

Prioritize security (token storage), reliability (DLT, tracing), and operability (persistent storage, pinned images) before features.

All 7 phases functional. Hardening gaps documented in [progress.md](progress.md).

**Follow-up:** How long to production-ready? → 2–4 weeks for a small team focusing on hardening.

---

## Q69: Biggest technical debt in this project?

### Answer

Shared database + outbox relay coupling + localStorage tokens + no observability.

Debt items: (1) `OutboxRelay` in transcoder-service, (2) no DLT/circuit breakers, (3) ephemeral JWT keys, (4) MinIO hostname for K8s browsers, (5) no catalog API.

Acceptable for learning/portfolio. Each item has a clear migration path.

**Follow-up:** How to pay down outbox debt? → Extract relay or adopt Debezium.

---

## Q70: How would you test the full pipeline E2E?

### Answer

Integration test with Testcontainers (Postgres, Kafka, MinIO) + Kind cluster for FFmpeg Job. Or scripted manual test via `run.ps1 -Target k8s`.

Layers: unit tests (claim logic, manifest rewrite), integration (outbox relay with Testcontainers), E2E (upload → wait for SSE → play manifest). FFmpeg test: mock Job with pre-built HLS output.

Build verified (`mvnw install`, `npm run build`). Runtime E2E not automated (**Gap**).

**Follow-up:** Contract testing? → Pact for upload→transcoder event schema.

---

## K8s deployment — lessons learned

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
