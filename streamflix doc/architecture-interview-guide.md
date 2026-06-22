# Streamflix — Architecture & Interview Guide

> **Purpose:** A standalone, interview-ready reference for the Streamflix distributed video streaming platform. Synthesizes the [architecture blueprint](plan.md), [implementation status](progress.md), and concrete source code into one document.
>
> **Legend:** **Implemented** = running in the repo today · **Planned** = specified in [plan.md](plan.md) but not yet built · **Gap** = intentional deviation or missing production hardening

---

## Table of Contents

1. [Part 1 — Project Overview & How It Is Built](#part-1--project-overview--how-it-is-built)
2. [Part 2 — System Architecture](#part-2--system-architecture)
3. [Part 3 — Why Built This Way](#part-3--why-built-this-way)
4. [Part 4 — Alternative & Better Approaches](#part-4--alternative--better-approaches)
5. [Part 5 — Interview Question Bank](#part-5--interview-question-bank)
6. [Part 6 — Quick Reference Appendices](#part-6--quick-reference-appendices)

---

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

1. Starts Docker Compose infra: Postgres (`:5433`), Redis (`:6379`), Kafka KRaft (`:9092`), MinIO (`:9000`/`:9001`)
2. Launches all Spring Boot services on the host JVM
3. Starts Vite dev server at `http://localhost:5173` (proxies `/api` → gateway `:8080`)

**Key constraint:** Transcoding requires a reachable Kubernetes cluster. Local mode can exercise upload and playback of already-transcoded content, but **cannot spawn FFmpeg Jobs** without `~/.kube/config` and a loaded `streamflix/ffmpeg:latest` image.

### Kubernetes Deployment (**Implemented**)

```powershell
.\run.ps1 -Target k8s
```

This mode:

1. Builds parameterized Docker images via root [Dockerfile](../Dockerfile) (`--build-arg MODULE=<service>`)
2. Builds FFmpeg image from [docker/ffmpeg/](../docker/ffmpeg/)
3. Applies all manifests in [k8s/](../k8s/) to namespace `streamflix`
4. Waits for rollouts; exposes NodePorts: frontend `:30080`, gateway `:30088`, MinIO `:30900`/`:30901`

**Gap:** Presigned MinIO URLs generated inside the cluster use hostname `minio:9000`, which browsers cannot resolve. Local dev avoids this (`localhost:9000`). K8s browser E2E requires Ingress or a public MinIO endpoint override.

### Tear Down

```powershell
.\run.ps1 -Down
```

---

## 1.4 Tech Stack Summary

| Layer | Technology | Status |
|-------|-----------|--------|
| API edge | Spring Cloud Gateway (reactive WebFlux) | **Implemented** |
| Services | Spring Web MVC + Virtual Threads | **Implemented** (gateway excluded) |
| Auth | OAuth2 Resource Server, RS256 JWT, JWKS | **Implemented** |
| Persistence | Spring Data JPA, Flyway, PostgreSQL | **Implemented** |
| Object storage | MinIO Java SDK, presigned URLs | **Implemented** |
| Messaging | Spring Kafka | **Implemented** |
| Caching | Spring Data Redis (`StringRedisTemplate`) | **Implemented** |
| K8s orchestration | Fabric8 client 6.13.4 | **Implemented** |
| Transcode | FFmpeg 6.x in Batch Jobs | **Implemented** (classic `.ts` HLS) |
| Frontend player | hls.js | **Implemented** |
| Real-time push | SSE via `@microsoft/fetch-event-source` | **Implemented** |
| Observability | Actuator health/prometheus endpoints | **Implemented** (partial) |
| Distributed tracing | OpenTelemetry | **Planned** |
| Circuit breakers | Resilience4j | **Planned** |
| Outbox relay | Polling `@Scheduled` relay | **Implemented** (Debezium CDC **Planned**) |
| gRPC internal | — | **Planned** in blueprint, **not implemented** |

---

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
6. `TranscodeResultReader` reads `hls/{videoId}/result.json`
7. `TranscodeCompletionService.complete()` → `READY`, inserts `video_renditions`, writes outbox `video.transcoded`
8. OutboxRelay publishes `video.transcoded` to Kafka

**Gap:** On failure, status → `FAILED` only — no `video.failed` Kafka event (**Planned**). No dead-letter topic.

**Gap (D2):** FFmpeg emits MPEG-TS (`.ts`), not CMAF/fMP4 as blueprint preferred.

---

### 2.3.5 Notification Flow (**Implemented**)

```mermaid
sequenceDiagram
    participant K as Kafka
    participant N as Notification Service
    participant R as Redis Pub/Sub
    participant I1 as Notify Instance 1
    participant I2 as Notify Instance 2
    participant B as Browser

  B->>I1: GET /api/notifications/subscribe (SSE, JWT)
    Note over I1: SseConnectionRegistry holds connection

    K->>N: video.transcoded
    N->>R: PUBLISH notify:user:{ownerId}
    R->>I1: message (has connection → deliver)
    R->>I2: message (no connection → ignore)
    I1->>B: SSE event "video" {payload}
```

Components:

- [VideoTranscodedConsumer](../notification-service/src/main/java/com/streamflix/notification/kafka/VideoTranscodedConsumer.java) — Kafka → Redis bridge
- [RedisBackplaneListener](../notification-service/src/main/java/com/streamflix/notification/config/RedisConfig.java) — pattern-subscribes `notify:user:*`
- [SseConnectionRegistry](../notification-service/src/main/java/com/streamflix/notification/sse/SseConnectionRegistry.java) — per-instance `userId → Set<SseEmitter>` (multi-tab safe)

**Gap:** Redis pub/sub is fire-and-forget — no persistence. If no instance holds a connection, the event is lost (acceptable for "video ready" notifications).

Frontend uses `@microsoft/fetch-event-source` because native `EventSource` cannot send `Authorization` headers.

---

### 2.3.6 Playback Flow (**Implemented**)

1. User clicks Play → hls.js loads `GET /api/stream/{videoId}/master.m3u8` (JWT via `xhrSetup`)
2. [ManifestService](../streaming-service/src/main/java/com/streamflix/streaming/service/ManifestService.java):
   - Checks Redis `stream:master:{id}` (10-minute TTL)
   - On miss: queries `video_renditions`, builds master manifest, caches
3. hls.js requests child manifest `GET /api/stream/{videoId}/{height}p/index.m3u8`
   - Fetches raw playlist from MinIO, rewrites segment lines to presigned GET URLs (15-minute TTL)
   - Caches in Redis `stream:child:{id}:{height}` (2-minute TTL)
4. hls.js fetches segments directly from presigned MinIO URLs (no JWT)
5. ABR: player switches renditions based on measured bandwidth

Authorization: video must be `READY`; `PRIVATE` videos require `ownerId == requesterId`.

**Gap (D5):** No cache stampede mutex or explicit invalidation on transcode complete — relies on TTL only.

**Gap (D8):** No `video.viewed` analytics events; `video_views` table unused.

---

## 2.4 Database Schema

Source: [V1__init.sql](../common/src/main/resources/db/migration/V1__init.sql) + [V2__upload_session_video_link.sql](../common/src/main/resources/db/migration/V2__upload_session_video_link.sql)

### Core Tables

| Table | Purpose | Status |
|-------|---------|--------|
| `users` | Identity, BCrypt hash, `user_role` enum | **Implemented** |
| `refresh_tokens` | Hashed refresh tokens with `jti`, revocation flag | **Implemented** |
| `upload_sessions` | Multipart session tracking, 24h expiry | **Implemented** |
| `videos` | Core entity: status, visibility, staging/HLS keys, JSONB metadata | **Implemented** |
| `video_renditions` | One row per ABR quality (height, bandwidth, playlist key) | **Implemented** |
| `outbox_events` | Transactional outbox for reliable Kafka emission | **Implemented** |
| `video_views` | Partitioned analytics (range by `created_at`) | **Gap** — table exists, unused |

### Key Indexes (Streaming Read Path)

```sql
CREATE INDEX idx_videos_ready_public ON videos (published_at DESC)
    WHERE status = 'READY' AND visibility = 'PUBLIC';

CREATE INDEX idx_renditions_video ON video_renditions (video_id);

CREATE INDEX idx_outbox_unpublished ON outbox_events (created_at) WHERE published = FALSE;
```

### JSONB `metadata` on `videos`

**Implemented:** Typed `VideoMetadata` record with `probe`, `transcode`, `descriptive`, `playback` sections. GIN index `idx_videos_metadata_gin` for ad-hoc queries.

### Video Status State Machine

```
UPLOADED → STAGED → TRANSCODING → READY
                              ↘ FAILED
```

Any state → `DELETED` (**Planned** — soft-delete lifecycle not wired).

---

## 2.5 Security Model

| Layer | Mechanism | Status |
|-------|-----------|--------|
| Gateway | Coarse JWT validation (signature + expiry) via JWKS | **Implemented** |
| Services | OAuth2 Resource Server — fine-grained auth per endpoint | **Implemented** |
| Upload | Owner check on complete | **Implemented** |
| Streaming | `READY` status + `PRIVATE` ownership check | **Implemented** |
| Rate limiting | Auth: 5 rps/IP; Upload: 10 rps/user (Redis token bucket) | **Implemented** |
| RBAC (`@PreAuthorize`) | `USER`/`CREATOR`/`ADMIN` roles | **Gap (D6)** — enum exists, no method-level authz |
| Token revocation | Redis `jti` denylist | **Gap (D7)** |
| Service-to-service | mTLS / client-credentials JWT | **Gap (D9)** |
| Refresh token delivery | HttpOnly Secure cookie | **Gap (D1)** — JSON body + localStorage |
| Stable JWT keys | Vault / sealed-secrets | **Gap** — ephemeral RSA keys in dev |

Gateway routes public paths: `/api/auth/**`, actuator endpoints. All other routes require valid JWT.

---

## 2.6 Deployment Topology

### Local (Docker Compose + Host JVMs)

| Component | Location | Port |
|-----------|----------|------|
| PostgreSQL | Docker | 5433 (host) → 5432 (container) |
| Redis, Kafka, MinIO | Docker | Standard ports |
| Spring services | Host JVM | 8080–8085 |
| Frontend | Vite dev server | 5173 |

### Kubernetes (namespace `streamflix`)

| Resource | File | Notes |
|----------|------|-------|
| Namespace + ConfigMap + Secret | [k8s/00-namespace-config.yaml](../k8s/00-namespace-config.yaml) | Shared env for all services |
| Infra (Postgres, Redis, Kafka, MinIO) | [k8s/10-infra.yaml](../k8s/10-infra.yaml) | `emptyDir` volumes (**Gap** — no PVCs) |
| App Deployments | [k8s/20-apps.yaml](../k8s/20-apps.yaml) | streaming×2, notification×2 replicas |
| Transcoder + RBAC | [k8s/30-transcoder-rbac.yaml](../k8s/30-transcoder-rbac.yaml) | SA `transcoder`, Role `transcoder-job-manager` |
| Frontend | [k8s/40-frontend.yaml](../k8s/40-frontend.yaml) | nginx, NodePort 30080 |

**Implemented probes:** `startupProbe` → `/actuator/health`, `livenessProbe` → `/actuator/health/liveness`, `readinessProbe` → `/actuator/health/readiness`.

**Gap:** Images use `:latest` tags loaded locally — no container registry with pinned tags.

---

# Part 3 — Why Built This Way

Each decision follows **problem → solution → trade-off**. Status labels indicate implementation state.

## 3.1 Direct-to-Storage Uploads

| | |
|---|---|
| **Problem** | Proxying gigabytes through the API gateway or upload service exhausts JVM heap, threads, and network bandwidth |
| **Solution** | Upload service issues presigned multipart PUT URLs; browser streams directly to MinIO | **Implemented** |
| **Trade-off** | Client must handle part retries; MinIO CORS must expose `ETag`; no server-side content inspection during upload |

## 3.2 FFmpeg in Kubernetes Jobs

| | |
|---|---|
| **Problem** | Running FFmpeg in-process starves the JVM, causes GC pauses, risks OOMKills |
| **Solution** | Transcoder service is a lightweight orchestrator; Fabric8 client spawns ephemeral Batch Jobs | **Implemented** |
| **Trade-off** | Requires reachable K8s cluster even for transcode; job scheduling adds latency (~seconds); image must be pre-built and loaded |

## 3.3 Transactional Outbox

| | |
|---|---|
| **Problem** | Dual-write (DB update + Kafka produce) can lose events on partial failure |
| **Solution** | Write `outbox_events` in same transaction as state change; relay publishes asynchronously | **Implemented** (polling relay) |
| **Trade-off** | ~1s publish latency (poll interval); relay coupled to transcoder-service; Debezium CDC would be lower-latency (**Planned**) |

## 3.4 JWKS Offline JWT Validation

| | |
|---|---|
| **Problem** | Per-request token introspection to Auth service creates bottleneck and single point of failure |
| **Solution** | Auth exposes `/.well-known/jwks.json`; all services validate RS256 signatures locally | **Implemented** |
| **Trade-off** | Key rotation requires coordinated JWKS update; ephemeral dev keys invalidate tokens on restart (**Gap**) |

## 3.5 Redis Notification Backplane

| | |
|---|---|
| **Problem** | SSE connections are pinned to one pod; Kafka consumer may run on a different pod |
| **Solution** | Kafka → Redis `PUBLISH notify:user:{userId}` → all notification pods subscribe → local delivery | **Implemented** |
| **Trade-off** | Fire-and-forget (no persistence); adds Redis dependency; alternative is sticky sessions or WebSocket with shared state |

## 3.6 Presigned Segment URLs

| | |
|---|---|
| **Problem** | Proxying HLS segments through streaming service doesn't scale to millions of concurrent viewers |
| **Solution** | Serve manifest text only; rewrite segment lines to short-lived presigned MinIO GET URLs | **Implemented** |
| **Trade-off** | URL expiry management; many presign calls per manifest; CDN integration needed at scale (**Planned**) |

## 3.7 Shared PostgreSQL + `common` Module

| | |
|---|---|
| **Problem** | Microservices need consistent schema; duplicate entities cause drift |
| **Solution** | Single Postgres database; `common` module shares JPA entities, repos, Flyway migrations | **Implemented** |
| **Trade-off** | Not true database-per-service; coupling between services; simpler transactions and joins |

## 3.8 Virtual Threads on Servlet Services

| | |
|---|---|
| **Problem** | Traditional thread-per-request limits concurrency on I/O-bound paths (manifest lookups, SSE) |
| **Solution** | `spring.threads.virtual.enabled=true` in [application-base.yml](../common/src/main/resources/application-base.yml) | **Implemented** |
| **Trade-off** | Gateway stays reactive WebFlux (idiomatic for Spring Cloud Gateway + Redis rate limiter); avoid `synchronized` around blocking I/O (pinning) |

## 3.9 Maven Monorepo

| | |
|---|---|
| **Problem** | Shared schema, entities, and build consistency across 7 services |
| **Solution** | Single parent POM, shared `common` module, parameterized Dockerfile | **Implemented** |
| **Trade-off** | Larger repo; modules still deploy independently via `--build-arg MODULE=...` |

## 3.10 Intentional Deviations from Blueprint

| # | Decision | Rationale |
|---|----------|-----------|
| 1 | Postgres host port `5433` | Avoids conflict with local PostgreSQL on `:5432` |
| 2 | Flyway on multiple services | Safe via Flyway locking; avoids fragile boot ordering |
| 3 | `OutboxRelay` in transcoder-service | Bridges upload outbox → Kafka without Debezium |
| 4 | Video created at initiate | Enables slug/title upfront; `upload_sessions.video_id` link |
| 5 | `result.json` contract | Job writes sentinel; orchestrator reads instead of probing HLS manually |
| 6 | Child manifest endpoint | Required for segment URL rewriting at serve time |
| 7 | Kafka→Redis bridge in notification-service | Avoids separate relay microservice |
| 8 | Notification service has no DB | Stateless fan-out only |
| 9 | No video catalog API | Frontend plays by `videoId` from SSE or manual paste |

---

# Part 4 — Alternative & Better Approaches

Honest critique: what production would change and when alternatives win.

## 4.1 Architecture Alternatives

| Alternative | When It Wins | Streamflix Today |
|-------------|-------------|------------------|
| **Monolith first** | Small team, <10 endpoints, no independent scaling needs | Microservices justified: transcode CPU vs read-path latency have different scaling profiles |
| **Debezium CDC outbox** | Need sub-second event latency, want relay decoupled from consumer | Polling relay @ 1s — simpler, fewer moving parts |
| **AWS MediaConvert / GCP Transcoder** | Don't want to operate FFmpeg; pay per minute | Self-managed FFmpeg Jobs — full control, learning value |
| **gRPC internal** | High-throughput service mesh, strong contracts | Plain HTTP REST — simpler debugging, no proto codegen |
| **CDN-first delivery** | >10K concurrent viewers, global edge | Direct MinIO presign — works for demo, breaks at scale |
| **Separate DB per service** | True bounded contexts, independent schema evolution | Shared Postgres — pragmatic for transactional consistency |
| **WebSocket over SSE** | Bidirectional real-time (chat, live control) | SSE — simpler, one-way push sufficient for "video ready" |

## 4.2 Upload Alternatives

| Alternative | Trade-off |
|-------------|-----------|
| **tus protocol** | Standard resumable uploads; more client library support than custom multipart presign |
| **S3 Transfer Acceleration** | Faster global uploads; vendor lock-in, cost |
| **Content-addressable storage (SHA-256)** | Deduplication, integrity verification | **Planned** in blueprint, **Gap** in implementation |
| **Virus/malware scanning** | Required for user-generated content in production | Not implemented |

## 4.3 Transcode Alternatives

| Alternative | Trade-off |
|-------------|-----------|
| **KEDA on Kafka lag** | Auto-scale orchestrator replicas; adds KEDA operator dependency |
| **GPU nodes (NVENC)** | 10× faster AV1/HEVC; cost, node pool management |
| **Long-running worker pool** | Lower per-job latency; wastes resources when idle |
| **Per-video Jobs (current)** | Pay only for compute used; scheduling overhead per video |

## 4.4 Observability & Resilience Gaps

| Item | Blueprint | Current | Priority for Production |
|------|-----------|---------|------------------------|
| Resilience4j circuit breakers | **Planned** | **Gap** | High — gateway fallbacks |
| Kafka DLT + `DefaultErrorHandler` | **Planned** | **Gap** | High — poison message handling |
| OpenTelemetry tracing | **Planned** | **Gap** | High — debug distributed flows |
| Structured JSON logging | **Planned** | **Gap** | Medium |
| Stable JWT keys (Vault) | **Planned** | **Gap** | High — tokens survive restarts |
| HttpOnly refresh cookies | **Planned** | **Gap** | High — XSS mitigation |
| Redis `jti` denylist | **Planned** | **Gap** | Medium |
| `video.failed` events | **Planned** | **Gap** | Medium |
| Cache stampede lock | **Planned** | **Gap** | Low — short TTL mitigates |
| PVCs for K8s infra | **Planned** | **Gap** | High — data survives pod restart |
| Image registry + pinned tags | **Planned** | **Gap** | High — reproducible deploys |
| MinIO Ingress for browser presign | Documented | **Gap** | High — K8s browser E2E |

### What to Productionize First

1. Stable JWT keypair + HttpOnly refresh cookies
2. MinIO public endpoint / CDN for segment delivery
3. Kafka DLT + idempotent consumer error handling
4. OpenTelemetry + structured logging with correlation IDs
5. PVCs + image registry for K8s durability

---

# Part 5 — Interview Question Bank

~45 questions organized by category. Each answer follows: **Short answer** → **Deep dive** → **This project** → **Follow-up they'd ask**.

---

## 5.1 System Design & Architecture (11 questions)

### Q1: Design a YouTube-like upload pipeline.

**Short:** Separate control plane (metadata APIs) from data plane (direct-to-storage), use async events for transcode, serve via CDN-backed HLS.

**Deep dive:** Key components: ingress API, object storage staging, message queue, transcode workers, metadata DB, manifest service, CDN. Bottlenecks: upload bandwidth (solved by direct-to-storage), transcode CPU (solved by worker pool/Jobs), playback (solved by CDN + ABR).

**This project:** Upload service → MinIO staging → outbox → Kafka → transcoder orchestrator → FFmpeg K8s Job → HLS in MinIO → streaming service manifests → hls.js playback.

**Follow-up:** How do you handle a 100 GB file? → Multipart upload with resumable parts, lifecycle policies on staging bucket.

---

### Q2: Why separate control plane and data plane?

**Short:** Control plane handles small JSON requests (auth, metadata); data plane moves large blobs directly between client and storage, bypassing application servers.

**Deep dive:** Proxying video through JVM wastes memory (entire file buffered or streamed through limited thread pool), creates a single throughput bottleneck, and increases cloud egress costs. Presigned URLs delegate transfer to S3/MinIO infrastructure designed for it.

**This project:** Browser PUTs parts directly to MinIO. Gateway never sees video bytes. Streaming service returns manifest text; segments fetched via presigned GET.

**Follow-up:** What about CORS? → MinIO must allow browser origin and expose `ETag` header for multipart complete.

---

### Q3: How would you scale to 1M concurrent viewers?

**Short:** CDN for segment delivery, manifest service horizontally scaled with Redis cache, separate transcode from read path, shard Kafka by videoId.

**Deep dive:** At 1M viewers watching 2 Mbps average = 2 Tbps egress — impossible without CDN edge caching. Manifest service becomes read-heavy: cache master/child playlists in Redis/CDN, presign or use signed cookies for segments. Database: read replicas for metadata, connection pooling (PgBouncer).

**This project:** Foundation is correct (presigned segments, Redis manifest cache) but missing CDN, cache stampede protection, and analytics pipeline.

**Follow-up:** How long should presigned URLs live? → Balance security (short) vs player buffer (long). We use 15 minutes for segments.

---

### Q4: Microservices vs monolith — when would you split differently?

**Short:** Split when components have different scaling profiles, deployment cadences, or team ownership boundaries.

**Deep dive:** Monolith wins for early-stage: simpler transactions, debugging, deployment. Split when independent scaling (transcode CPU vs API latency), technology heterogeneity, or fault isolation justify the distributed-systems tax.

**This project:** 7 services — arguably upload+streaming could merge (both lightweight I/O), but transcode orchestrator justifies separation due to K8s client dependency and different resource profile.

**Follow-up:** What's the cost of your split? → Shared DB couples services; outbox relay in transcoder is a smell; no service mesh.

---

### Q5: How does your API gateway add value vs direct service access?

**Short:** Single entry point for TLS, routing, rate limiting, JWT pre-validation, CORS — keeps services focused on domain logic.

**Deep dive:** Gateway pattern enables cross-cutting concerns without duplicating in every service. Trade-off: extra network hop, potential bottleneck (mitigated by reactive gateway + horizontal scaling).

**This project:** Spring Cloud Gateway on `:8080` routes `/api/auth/**`, `/api/upload/**`, `/api/stream/**`, `/api/notifications/**`. Rate limits: auth 5 rps/IP, upload 10 rps/user.

**Follow-up:** Why not validate JWT only in gateway? → Defense in depth: services enforce ownership (`PRIVATE` videos) and business rules (`READY` status).

---

### Q6: Walk me through what happens when a user uploads a 2 GB video.

**Short:** Initiate → get presigned URLs → PUT parts to MinIO → complete → verify → STAGED + outbox → relay → Kafka → transcode Job → READY → SSE notification → playback.

**Deep dive:** Each step is async after complete. Multipart splits into ≥5 MiB parts (MinIO minimum). Frontend uses 10 MiB chunks. Total parts = ceil(size / 10MiB).

**This project:** See [UploadService.java](../upload-service/src/main/java/com/streamflix/upload/service/UploadService.java) and [UploadPanel.tsx](../frontend/src/components/UploadPanel.tsx).

**Follow-up:** What if complete is called twice? → `409 CONFLICT` — session already completed.

---

### Q7: What is the single biggest bottleneck in your architecture?

**Short:** Transcode compute — FFmpeg is CPU-bound and each video spawns a K8s Job with scheduling overhead.

**Deep dive:** Upload and playback paths are I/O-bound and scale horizontally. Transcode is the slow step (minutes for long videos). At scale: worker pools, GPU nodes, or managed transcoding APIs.

**This project:** One Job per video, 1–4 CPU cores, `activeDeadlineSeconds` timeout. No KEDA autoscaling.

**Follow-up:** How would you prioritize VIP uploads? → Priority Kafka topics or separate consumer groups.

---

### Q8: How do you ensure eventual consistency across services?

**Short:** Transactional outbox for DB→Kafka, idempotent consumers, at-least-once delivery with dedup.

**Deep dive:** Saga pattern for multi-step workflows. Our pipeline is mostly linear with status enum as source of truth. Outbox guarantees DB and event agree; claim service prevents duplicate transcode.

**This project:** `videos.status` is the consistency anchor. Outbox relay + `VideoClaimService` handle duplicates.

**Follow-up:** What about zombie jobs? → `activeDeadlineSeconds` + `FAILED` status; no automatic retry (**Gap**).

---

### Q9: Explain your deployment: local vs K8s.

**Short:** Local: Docker infra + host JVMs (browser-friendly MinIO URLs). K8s: everything in `streamflix` namespace with NodePorts.

**Deep dive:** Local mode trades production parity for developer experience (presigned URLs resolve on localhost). K8s mode enables FFmpeg Jobs but has MinIO hostname issue for browsers.

**This project:** `run.ps1 -Target local|k8s` automates both. See [run.ps1](../run.ps1).

**Follow-up:** How do you manage config? → ConfigMap + Secret in K8s; env vars locally.

---

### Q10: What happens if PostgreSQL goes down?

**Short:** All stateful services fail readiness probes and stop receiving traffic. In-flight uploads/transcodes may fail mid-transaction.

**Deep dive:** No circuit breaker fallback (**Gap**). Streaming could serve stale Redis-cached manifests briefly. Transcode Jobs in-flight would complete but orchestrator couldn't record results.

**This project:** Readiness probes check DB connectivity. No Resilience4j fallback.

**Follow-up:** How would you add resilience? → Circuit breaker on DB, read replicas, cached manifest stale-while-revalidate.

---

### Q11: How would you add a video browse/catalog feature?

**Short:** New endpoint querying `idx_videos_ready_public` partial index, paginated, with title search via `pg_trgm`.

**Deep dive:** Consider Elasticsearch for full-text search at scale. Cache popular lists in Redis. CDN-cache thumbnail URLs.

**This project:** Index exists, no API or frontend list (**Gap**). Frontend uses manual videoId input or SSE events.

**Follow-up:** N+1 query problem? → Batch-fetch renditions or denormalize thumbnail key on `videos` row.

---

## 5.2 Upload & Object Storage (7 questions)

### Q12: Why presigned URLs instead of proxying through API?

**Short:** Offloads bandwidth to object storage; keeps JVM memory flat regardless of file size.

**Deep dive:** Presigned URLs are cryptographically signed, time-limited grants. MinIO/S3 handles multipart protocol, erasure coding, and horizontal scaling natively.

**This project:** Upload presign TTL 1 hour; segment presign TTL 15 minutes. See [MinioProps](../upload-service/src/main/java/com/streamflix/upload/config/MinioProps.java).

**Follow-up:** Can presigned URLs be stolen? → Yes, within TTL. Mitigate with short TTL, IP restriction (not implemented), or POST policy conditions.

---

### Q13: How does multipart upload work?

**Short:** Client splits file into parts ≥5 MiB, uploads each via presigned PUT, collects ETags, server calls `CompleteMultipartUpload`.

**Deep dive:** S3/MinIO multipart protocol: `CreateMultipartUpload` → N × `UploadPart` → `CompleteMultipartUpload` with ordered ETags. Failed parts retried individually.

**This project:** [CustomMinioClient](../upload-service/src/main/java/com/streamflix/upload/minio/CustomMinioClient.java) wraps protected multipart APIs. Frontend computes `partCount = ceil(size / 10MiB)`.

**Follow-up:** MinIO vs S3 compatibility? → MinIO implements S3 API; presign params differ slightly (`uploadId`, `partNumber` query params).

---

### Q14: What happens if the client lies about upload completion?

**Short:** Server calls `statObject` after `CompleteMultipartUpload` — verifies object exists and reads actual size.

**Deep dive:** Client-provided ETags are needed for multipart assembly but size claims are never trusted. Missing object → `502 BAD_GATEWAY`.

**This project:** [UploadService.verify()](../upload-service/src/main/java/com/streamflix/upload/service/UploadService.java) calls `minio.statObject()`.

**Follow-up:** What about content hash? → **Gap (D10)** — no SHA-256 verification, only size/existence.

---

### Q15: How to make uploads resumable?

**Short:** Track completed parts server-side; on reconnect, return presigned URLs only for missing parts.

**Deep dive:** tus protocol standardizes this. S3 multipart naturally supports part-level retry. Need session state: which parts uploaded, their ETags.

**This project:** `upload_sessions` tracks state but no resume endpoint (**Gap**). Client can retry individual part PUTs with same presigned URL if not expired.

**Follow-up:** What if presigned URL expires mid-upload? → Need re-presign endpoint for remaining parts.

---

### Q16: Why MinIO instead of AWS S3?

**Short:** Local development parity; S3-compatible API; no cloud cost for learning project.

**Deep dive:** Production would use S3 + CloudFront. MinIO runs in Docker/K8s identically. SDK code transfers with endpoint change.

**This project:** `MINIO_ENDPOINT` env var switches between `localhost:9000` and `minio:9000`.

**Follow-up:** Multi-part presign with MinIO quirks? → Required `CustomMinioClient` for `CreateMultipartUpload`.

---

### Q17: Explain your staging bucket lifecycle strategy.

**Short:** Raw uploads live in `video-staging`; transcoded output in `video-hls`. Staging should expire after N days.

**Deep dive:** S3 lifecycle rules: transition to Glacier or delete after 7 days. Saves storage cost for processed videos.

**This project:** No lifecycle policy configured (**Gap**). Staging objects persist indefinitely.

**Follow-up:** What about deduplication? → Content-addressable keys (SHA-256 prefix) — **Planned**, not implemented.

---

### Q18: How do you handle upload quota per user?

**Short:** Check cumulative `total_bytes` against quota at initiate time; reject if exceeded.

**Deep dive:** Need per-user storage tracking table or aggregate query. Rate limiting (10 rps/user) prevents abuse but not total storage.

**This project:** No quota enforcement (**Gap**). Only rate limiting at gateway.

**Follow-up:** How at Netflix scale? → Separate billing/metering service, async quota checks.

---

## 5.3 Kafka & Event-Driven (9 questions)

### Q19: Explain the transactional outbox pattern.

**Short:** Write event to an `outbox_events` table in the same DB transaction as the business state change; a relay publishes to Kafka asynchronously.

**Deep dive:** Solves the dual-write problem: if you commit DB then crash before Kafka produce, the event is lost. Outbox makes DB the single source of truth; relay provides at-least-once delivery to Kafka.

**This project:** [OutboxRelay](../transcoder-service/src/main/java/com/streamflix/transcoder/outbox/OutboxRelay.java) polls every 1s, batch size 50. Upload writes outbox in [UploadService.complete()](../upload-service/src/main/java/com/streamflix/upload/service/UploadService.java).

**Follow-up:** Polling vs CDC? → CDC (Debezium) is lower latency and decouples relay; polling is simpler.

---

### Q20: At-least-once vs exactly-once — how do you handle duplicates?

**Short:** Kafka provides at-least-once with manual offset commit. Consumers must be idempotent.

**Deep dive:** Exactly-once requires Kafka transactions + idempotent producer + transactional consumer — complex. Pragmatic approach: idempotent consumer logic + dedup keys.

**This project:** `VideoClaimService.claim()` skips if status is `TRANSCODING` or `READY`. Deterministic Job name `transcode-{videoId}` prevents duplicate Jobs.

**Follow-up:** What if claim succeeds but Job spawn fails? → Status stuck at `TRANSCODING` — needs timeout/reaper (**Gap**).

---

### Q21: Why is OutboxRelay in transcoder-service? Is that a smell?

**Short:** Yes, it's coupling — relay should be independent of any consumer. Pragmatic for a learning project.

**Deep dive:** Ideal: dedicated outbox-relay service or Debezium CDC connector reading `outbox_events` WAL. Coupling means relay goes down if transcoder is down (though relay is lightweight).

**This project:** Upload writes outbox; only transcoder runs relay. Both `video.uploaded` and `video.transcoded` events relayed by same component.

**Follow-up:** How to decouple? → Extract to standalone `@Scheduled` service or Debezium source connector on `outbox_events`.

---

### Q22: What is a dead-letter topic and when do you need one?

**Short:** DLT quarantines messages that fail processing after N retries, preventing poison pills from blocking the consumer.

**Deep dive:** `DefaultErrorHandler` with exponential backoff → DLT. Operators monitor DLT depth, alert, replay after fix.

**This project:** **Gap** — no DLT, no `DefaultErrorHandler`. Failed transcodes set `FAILED` status but message may be lost on consumer exception.

**Follow-up:** How to replay DLT? → Manual consumer or Kafka Connect sink with retry logic.

---

### Q23: Kafka partitioning strategy for `video.uploaded`.

**Short:** Partition by `videoId` key — ensures ordered processing per video, enables parallel transcode across videos.

**Deep dive:** Producer sends with key = `aggregateId` (videoId). Consumer group assigns partitions to instances. Hot partition risk if one creator uploads thousands simultaneously.

**This project:** [OutboxRelay](../transcoder-service/src/main/java/com/streamflix/transcoder/outbox/OutboxRelay.java) uses `event.getAggregateId().toString()` as Kafka key.

**Follow-up:** How many partitions? → Start with 12–24; scale with consumer instances (max one consumer per partition).

---

### Q24: When do you commit Kafka offsets?

**Short:** After successful processing — for us, after Job completes and DB is updated.

**Deep dive:** Early commit risks message loss (crash after commit, before processing). Late commit risks redelivery (at-least-once). Our manual approach: process → persist → commit.

**This project:** Consumer processes transcode synchronously (blocks on Job watch), then commits.

**Follow-up:** What about long-running Jobs? → `max.poll.interval.ms` must exceed worst-case transcode time.

---

### Q25: Why Kafka instead of RabbitMQ?

**Short:** Kafka excels at high-throughput event log, replay, and multiple consumers reading same events.

**Deep dive:** RabbitMQ better for task queues with per-message ACK and complex routing. Kafka better for event sourcing, stream processing, replay for new consumers.

**This project:** Two topics, two consumer groups — Kafka is appropriate. Notification and transcoder both consume different topics.

**Follow-up:** Could you use Redis Streams? → Yes for simpler setup; lose replay and durability guarantees.

---

### Q26: How would you add a `video.failed` event?

**Short:** In `TranscodeCompletionService.fail()`, write outbox event alongside `FAILED` status; relay publishes to Kafka.

**Deep dive:** Notification service would consume and push SSE error to user. DLT for unrecoverable consumer failures.

**This project:** `fail()` only updates status — no outbox event (**Gap**).

**Follow-up:** Should user see failure reason? → Include error code/message in event payload.

---

### Q27: Schema registry — do you use one?

**Short:** Not currently. Production should use Avro/Protobuf with Confluent Schema Registry for contract enforcement.

**Deep dive:** JSON payloads are flexible but brittle — schema evolution causes consumer breakage. Registry enforces compatibility checks.

**This project:** JSON strings in outbox `payload` JSONB and Kafka value. **Gap** — no schema registry.

**Follow-up:** How to evolve schema? → Add optional fields; never remove/rename without version bump.

---

## 5.4 Transcoding & Kubernetes (7 questions)

### Q28: Why run FFmpeg in Jobs, not in the JVM?

**Short:** FFmpeg is CPU-bound and memory-hungry; isolating it prevents JVM starvation and OOMKills.

**Deep dive:** `ProcessBuilder` in Spring shares cgroup with the web container. One 4K transcode can consume all CPU, causing GC pauses on concurrent API requests. K8s Jobs get separate resource limits and scheduling.

**This project:** [KubernetesJobSpawner](../transcoder-service/src/main/java/com/streamflix/transcoder/k8s/KubernetesJobSpawner.java) — 1–4 CPU, 2–4 Gi memory limits.

**Follow-up:** Job vs sidecar? → Sidecar still shares pod resources; Job is truly isolated.

---

### Q29: How does the orchestrator know transcode succeeded?

**Short:** FFmpeg Job writes `result.json` to MinIO; orchestrator reads it after Job reaches `Succeeded`.

**Deep dive:** Contract-based completion: Job is responsible for uploading output + sentinel. Orchestrator doesn't parse HLS files — decouples transcode logic from orchestration.

**This project:** [entrypoint.sh](../docker/ffmpeg/entrypoint.sh) writes `hls/{videoId}/result.json` with duration, renditions, keys. [TranscodeResultReader](../transcoder-service/src/main/java/com/streamflix/transcoder/service/TranscodeResultReader.java) parses it.

**Follow-up:** What if Job succeeds but `result.json` is missing? → Orchestrator should treat as failure and retry.

---

### Q30: Explain RBAC least privilege for Job spawner.

**Short:** ServiceAccount `transcoder` gets Role limited to `batch/jobs` and `pods` CRUD + `pods/log` read in `streamflix` namespace only.

**Deep dive:** Principle of least privilege: no cluster-admin, no secrets access, no cross-namespace. If compromised, attacker can only manage Jobs in one namespace.

**This project:** [k8s/30-transcoder-rbac.yaml](../k8s/30-transcoder-rbac.yaml).

**Follow-up:** Network policies? → **Gap** — no NetworkPolicy restricting Job egress to MinIO only.

---

### Q31: Job vs Deployment for batch work.

**Short:** Jobs run to completion and exit; Deployments maintain long-running replicas.

**Deep dive:** Jobs: `backoffLimit`, `activeDeadlineSeconds`, `ttlSecondsAfterFinished` for cleanup. Deployments: rolling updates, HPA. Batch = Job; streaming API = Deployment.

**This project:** FFmpeg = Job (run-to-completion). All services = Deployment.

**Follow-up:** What about CronJob? → For scheduled batch (e.g., nightly cleanup), not per-upload transcode.

---

### Q32: What happens if Kafka redelivers after Job already succeeded?

**Short:** `VideoClaimService` returns false (status already `READY`); consumer skips reprocessing.

**Deep dive:** Idempotent consumer pattern. Deterministic Job name prevents duplicate Job creation even if claim check had a race.

**This project:** Claim checks `TRANSCODING || READY` → skip. Job name `transcode-{videoId}` is deterministic.

**Follow-up:** Race between two consumers? → DB transaction on claim provides mutual exclusion; `FOR UPDATE` would be stronger.

---

### Q33: How would you scale transcoding to 1000 concurrent uploads?

**Short:** KEDA autoscaling on Kafka consumer lag; larger K8s node pool; GPU nodes for faster transcode; managed API fallback.

**Deep dive:** Each Job needs 1–4 CPU for minutes. 1000 concurrent = 1000–4000 CPU cores. Need cluster autoscaler, priority classes, and queue depth monitoring.

**This project:** Single transcoder replica, no KEDA. Jobs compete for cluster resources.

**Follow-up:** Preemption? → Lower-priority Jobs evicted under resource pressure.

---

### Q34: Explain your ABR ladder choices.

**Short:** 240p/480p/720p/1080p H.264/AAC — standard rungs covering mobile to desktop.

**Deep dive:** Bitrates: 400k/1.2M/2.8M/5M video + 64–128k audio. hls.js switches based on measured throughput. More rungs = better adaptation but more storage/transcode cost.

**This project:** Configurable via `ABR_HEIGHTS` env var. FFmpeg [entrypoint.sh](../docker/ffmpeg/entrypoint.sh) maps heights to bitrates.

**Follow-up:** Why not AV1? → 5–10× slower encode; GPU required for real-time.

---

## 5.5 Streaming / HLS / CDN (7 questions)

### Q35: How does HLS adaptive bitrate work?

**Short:** Player downloads master manifest listing renditions, picks one based on bandwidth, switches per segment.

**Deep dive:** Master `.m3u8` lists variants with `BANDWIDTH` and `RESOLUTION`. Media playlist lists `.ts` segments (~6s). Player estimates throughput, switches up/down without rebuffering.

**This project:** Master built from `video_renditions` rows. hls.js handles ABR client-side.

**Follow-up:** What's ttfb for first frame? → Manifest fetch + first segment download. Redis cache reduces manifest latency.

---

### Q36: Master vs media playlist — what does your streaming service rewrite?

**Short:** Master manifest: built from DB (rendition metadata). Child manifest: fetched from MinIO, segment lines rewritten to presigned URLs.

**Deep dive:** Master references child playlists by relative path (`720p/index.m3u8`). Child lists segment filenames (`seg_001.ts`). We rewrite only segment lines, not `#EXT-*` tags.

**This project:** [ManifestService.childManifest()](../streaming-service/src/main/java/com/streamflix/streaming/service/ManifestService.java) — presigns `prefix + segmentFilename`.

**Follow-up:** Why not presign the child playlist URL too? → Child is served through our API (auth check); segments go direct to MinIO.

---

### Q37: Why cache manifests in Redis but not segments?

**Short:** Manifests are small (KB), dynamic (presigned URLs expire), and benefit from fast regeneration. Segments are large (MB), immutable, and should be CDN-cached.

**Deep dive:** Caching segments in Redis would be expensive and hit memory limits. Segments are content-addressed and immutable once written — perfect for CDN with long TTL.

**This project:** Redis caches manifest text (master 10m, child 2m). Segments served via presigned MinIO URLs.

**Follow-up:** Stale presigned URLs in cached child manifest? → 2-minute child TTL < 15-minute presign TTL. Safe margin.

---

### Q38: Cache stampede problem — how would you fix it?

**Short:** Per-key mutex: only one thread rebuilds on cache miss; others wait or serve stale.

**Deep dive:** `SET NX` lock with short TTL. First miss acquires lock, rebuilds, sets cache, releases. Others spin briefly or return stale-while-revalidate.

**This project:** **Gap (D5)** — no mutex. Short TTL limits damage; viral video could cause duplicate rebuilds.

**Follow-up:** Probabilistic early expiration? → Jitter TTL to spread expirations.

---

### Q39: CMAF/fMP4 vs MPEG-TS trade-offs.

**Short:** fMP4 (CMAF) enables low-latency HLS and DASH reuse; MPEG-TS is legacy but universally compatible.

**Deep dive:** CMAF: single fragmented MP4 used by both HLS and DASH. LL-HLS requires fMP4. MPEG-TS: higher overhead, no DASH reuse, but simpler FFmpeg pipeline.

**This project:** **Gap (D2)** — classic `.ts` with `EXT-X-VERSION:3`. Works with hls.js; LL-HLS deferred.

**Follow-up:** Migration path? → Change FFmpeg output format; players still support both.

---

### Q40: How would you integrate a CDN?

**Short:** CloudFront/Cloudflare origin-pull from MinIO; signed cookies for auth instead of per-segment presign.

**Deep dive:** CDN caches segments at edge (long TTL, immutable content). Manifest served from API or short-TTL CDN. Signed cookies reduce presign API calls.

**This project:** Direct MinIO presign — every child manifest rewrite generates N presign calls.

**Follow-up:** Cache invalidation on re-transcode? → Versioned paths (`hls/{videoId}/v2/`) or purge API.

---

### Q41: DRM — how would you add it?

**Short:** Widevine/FairPlay via encrypted HLS (AES-128 or SAMPLE-AES) with license server.

**Deep dive:** FFmpeg produces encrypted segments; player requests license from DRM provider. `metadata.playback.drm.enabled` flag exists in schema.

**This project:** `drm.enabled: false` in metadata. No encryption (**Planned**).

**Follow-up:** Forensic watermarking? → Per-user watermark in transcode — very expensive.

---

## 5.6 Real-Time Notifications (5 questions)

### Q42: Why SSE over WebSockets here?

**Short:** One-way server→client push is all we need. SSE is simpler, works over HTTP/2, auto-reconnects.

**Deep dive:** WebSockets: bidirectional, harder to scale, proxy issues. SSE: text/event-stream, built into HTTP, firewall-friendly. For "your video is ready" notifications, SSE is sufficient.

**This project:** `SseEmitter` with `text/event-stream`. Event name: `video`.

**Follow-up:** When would you switch to WebSocket? → Live chat, collaborative editing, game state.

---

### Q43: How do you scale SSE across multiple pods?

**Short:** Redis pub/sub backplane: every pod subscribes; only the pod holding the connection delivers.

**Deep dive:** Sticky sessions are an alternative but complicate load balancing. Redis bridge decouples Kafka consumer placement from SSE connection placement.

**This project:** [VideoTranscodedConsumer](../notification-service/src/main/java/com/streamflix/notification/kafka/VideoTranscodedConsumer.java) → Redis → [SseConnectionRegistry](../notification-service/src/main/java/com/streamflix/notification/sse/SseConnectionRegistry.java).

**Follow-up:** Redis down? → Notifications lost; SSE connections may survive but no new events.

---

### Q44: Why Kafka AND Redis — why not Kafka directly to SSE?

**Short:** Kafka consumer can't push to a specific browser connection — it doesn't know which pod holds it.

**Deep dive:** Kafka is a durable log for event processing. SSE needs connection-aware delivery. Redis pub/sub bridges the gap with O(1) fan-out to all pods.

**This project:** 2-hop: Kafka → notification consumer → Redis → SSE. Acceptable latency for async transcode completion.

**Follow-up:** Could Redis Streams replace Kafka here? → For this scale, yes. Kafka chosen for pipeline consistency.

---

### Q45: EventSource can't send Authorization header — how did you solve it?

**Short:** Use `@microsoft/fetch-event-source` library which supports custom headers via `fetch` API.

**Deep dive:** Native `EventSource` only supports GET without custom headers. Alternatives: cookie-based auth, query param token (leaks in logs), or fetch-based SSE polyfill.

**This project:** [useNotifications.ts](../frontend/src/hooks/useNotifications.ts) passes `Authorization: Bearer ${accessToken}`.

**Follow-up:** Token expiry during long SSE? → Reconnect with refreshed token on 401.

---

### Q46: How many SSE connections can one instance handle?

**Short:** With virtual threads: thousands. Each connection parks a virtual thread (~KB overhead).

**Deep dive:** Bottleneck is file descriptors and memory for connection state, not threads. OS limits (`ulimit -n`) matter. Redis pub/sub fan-out is O(instances), not O(connections).

**This project:** Virtual threads enabled. No load test data (**Gap**).

**Follow-up:** Connection heartbeat? → SseEmitter timeout configured; client reconnects.

---

## 5.7 Security & Auth (7 questions)

### Q47: RS256 vs HS256 for JWT.

**Short:** RS256 (asymmetric): auth signs with private key, services verify with public key. HS256 (symmetric): shared secret — simpler but every service needs the secret.

**Deep dive:** RS256 enables offline verification via JWKS without distributing signing secrets. Key rotation: publish new key in JWKS, old tokens expire naturally.

**This project:** RS256 with [JwtKeyConfig](../auth-service/src/main/java/com/streamflix/auth/config/JwtKeyConfig.java). JWKS at `/.well-known/jwks.json`.

**Follow-up:** Key rotation strategy? → Add new key to JWKS, sign with new, verify accepts both during transition.

---

### Q48: JWKS flow — step by step.

**Short:** Auth generates RSA keypair → exposes public keys at JWKS endpoint → services fetch once (cached) → validate JWT signature locally.

**Deep dive:** JWKS response: `{ "keys": [{ "kty": "RSA", "kid": "...", "n": "...", "e": "..." }] }`. JWT header `kid` selects key. Spring Security `jwk-set-uri` handles caching and refresh.

**This project:** [JwksController](../auth-service/src/main/java/com/streamflix/auth/web/JwksController.java). Gateway + all services use `AUTH_JWKS_URI`.

**Follow-up:** JWKS cache TTL? → Spring caches; stale cache during rotation causes temporary 401s.

---

### Q49: Access vs refresh token — rotation, revocation.

**Short:** Access token: short-lived (15m), stateless validation. Refresh token: long-lived (30d), stored hashed in DB, rotated on use, revocable.

**Deep dive:** Rotation: each refresh issues new refresh token, invalidates old. Compromised refresh detected if old token reused (reuse detection — not implemented).

**This project:** [TokenService](../auth-service/src/main/java/com/streamflix/auth/service/TokenService.java) — 15m access, 30d refresh, BCrypt-hashed storage.

**Follow-up:** No logout endpoint → **Gap (D7)**. Access tokens live until expiry.

---

### Q50: XSS risk with localStorage tokens.

**Short:** Any XSS vulnerability lets attacker read `localStorage` and steal tokens. HttpOnly cookies are immune to JS access.

**Deep dive:** Defense: CSP headers, sanitize user input, HttpOnly+Secure+SameSite cookies for refresh, in-memory access token.

**This project:** **Gap (D1)** — both tokens in `localStorage` (`sf.tokens`). Functional for dev, not production-safe.

**Follow-up:** What about CSRF with cookies? → SameSite=Strict + CSRF token for state-changing requests.

---

### Q51: Gateway auth vs service auth — defense in depth.

**Short:** Gateway rejects invalid/expired tokens (coarse). Services enforce business authorization (ownership, status, visibility).

**Deep dive:** Gateway-only auth is insufficient: internal callers could bypass gateway. Service-level checks ensure `PRIVATE` videos aren't streamed by non-owners even with a valid JWT.

**This project:** Gateway validates signature+expiry. Streaming checks `READY` + `ownerId` for private videos.

**Follow-up:** Should gateway pass user ID as header? → Could, but services should extract from validated JWT claims.

---

### Q52: How would you implement role-based access control?

**Short:** `@PreAuthorize("hasRole('CREATOR')")` on upload endpoints; `ADMIN` for moderation.

**Deep dive:** JWT carries `roles` claim. Method security enabled via `@EnableMethodSecurity`. Gateway doesn't check roles — services do.

**This project:** **Gap (D6)** — `user_role` enum exists, all users default to `USER`, no `@PreAuthorize`.

**Follow-up:** How to assign CREATOR role? → Admin API or self-service with verification.

---

### Q53: mTLS between services — when needed?

**Short:** When network perimeter can't be trusted (multi-tenant cluster, zero-trust). Encrypts + authenticates service-to-service traffic.

**Deep dive:** Istio/Linkerd auto-mTLS. Alternative: service mesh with SPIFFE IDs. Overhead: cert rotation, latency.

**This project:** **Gap (D9)** — plain HTTP within cluster/network.

**Follow-up:** Is K8s network enough? → RBAC on API server, but pod-to-pod traffic is unencrypted by default.

---

## 5.8 Databases & Caching (5 questions)

### Q54: Why JSONB for video metadata?

**Short:** Technical metadata evolves (codecs, probe data, tags) without schema migrations. Relational columns hold queried fields; JSONB holds flexible data.

**Deep dive:** GIN index on JSONB enables `@>` containment queries. Avoids 50 nullable columns for optional probe fields.

**This project:** `VideoMetadata` record with `probe`, `transcode`, `descriptive`, `playback`. GIN index `idx_videos_metadata_gin`.

**Follow-up:** When to promote JSONB field to column? → When queried in every list/search endpoint.

---

### Q55: Index design for `videos` read path.

**Short:** Partial index `idx_videos_ready_public` for catalog queries; `idx_renditions_video` for manifest build; PK for direct lookup.

**Deep dive:** Partial indexes are smaller and faster — only index rows matching `WHERE` clause. Covering indexes avoid table lookups.

**This project:** See [V1__init.sql](../common/src/main/resources/db/migration/V1__init.sql). Catalog API not built yet.

**Follow-up:** `pg_trgm` on title? → Index exists for fuzzy search; no search endpoint yet.

---

### Q56: Shared database anti-pattern in microservices — your take?

**Short:** It couples services and prevents independent schema evolution, but simplifies transactions and avoids distributed transaction complexity.

**Deep dive:** Database-per-service is ideal for true autonomy. Shared DB is pragmatic when: same team, strong consistency needed, event sourcing not justified.

**This project:** Shared Postgres + `common` module. Flyway runs on auth, upload, transcoder (safe via locking).

**Follow-up:** Migration path? → Event sourcing + CQRS read models per service.

---

### Q57: Redis cache invalidation on transcode complete.

**Short:** Delete `stream:master:{id}` and `stream:child:{id}:*` keys when video reaches `READY`.

**Deep dive:** Options: explicit delete on event, TTL-only (stale window), versioned cache keys. Pub/sub invalidation signal to all streaming instances.

**This project:** **Gap (D5)** — TTL-only (10m master, 2m child). New transcode may serve stale manifest until TTL expires.

**Follow-up:** Is stale manifest harmful? → Old manifest may 404 on segments if keys changed; short TTL limits window.

---

### Q58: Connection pooling with multiple service replicas.

**Short:** Each pod opens `DB_POOL_MAX` connections. Total = pods × services × pool size. Must stay under Postgres `max_connections`.

**Deep dive:** PgBouncer in transaction mode multiplexes connections. K8s ConfigMap sets `DB_POOL_MAX: "5"` conservatively.

**This project:** 5 DB-backed services, some with 2 replicas. `DB_POOL_MAX=5` in [k8s/00-namespace-config.yaml](../k8s/00-namespace-config.yaml).

**Follow-up:** What if pool exhausted? → HikariCP timeout → 503; readiness probe should catch degraded state.

---

## 5.9 DevOps / K8s / Docker (5 questions)

### Q59: Liveness vs readiness vs startup probes.

**Short:** Startup: slow boot gate. Liveness: restart if wedged. Readiness: remove from service endpoints if deps down.

**Deep dive:** Startup probe prevents liveness kills during slow init (Flyway, Kafka connect). Readiness removes pod from load balancer without restart.

**This project:** All services have all three probes targeting actuator endpoints. Enabled via `management.endpoint.health.probes.enabled=true`.

**Follow-up:** SSE long connections vs liveness? → SSE doesn't affect liveness; only JVM health matters.

---

### Q60: ConfigMap vs Secret pattern.

**Short:** ConfigMap for non-sensitive config (hostnames, ports). Secret for passwords, API keys (base64 encoded, not encrypted by default).

**Deep dive:** Production: sealed-secrets, External Secrets Operator, or Vault. Never commit real secrets to git.

**This project:** [k8s/00-namespace-config.yaml](../k8s/00-namespace-config.yaml) — ConfigMap for endpoints, Secret for `DB_PASSWORD` and MinIO keys (dev values).

**Follow-up:** How to rotate secrets? → Update Secret, rolling restart deployments.

---

### Q61: Parameterized Dockerfile multi-stage build.

**Short:** One Dockerfile builds any service via `--build-arg MODULE=upload-service`. Builder stage caches Maven deps; runtime stage is JRE-only.

**Deep dive:** Multi-stage reduces image size (no Maven, no source). Shared builder layer caches dependencies across services.

**This project:** [Dockerfile](../Dockerfile) — `MODULE` arg selects which jar to copy.

**Follow-up:** Build time optimization? → Mount `.m2` cache, build common module first.

---

### Q62: MinIO presign hostname problem in K8s.

**Short:** Services generate presigned URLs with `MINIO_ENDPOINT=http://minio:9000`. Browser can't resolve in-cluster DNS.

**Deep dive:** Fix: separate internal vs external endpoint. MinIO supports `MINIO_SERVER_URL` for external hostname in presigned URLs. Or Ingress with public domain.

**This project:** **Gap** — documented in [k8s/README.md](../k8s/README.md). Local mode uses `localhost:9000` (works). K8s needs port-forward or Ingress.

**Follow-up:** Dual-endpoint pattern? → Internal for pods, external for presign generation in upload/streaming services.

---

### Q63: Graceful shutdown with Kafka consumers.

**Short:** `server.shutdown=graceful` + `terminationGracePeriodSeconds` > max transcode time. Consumer finishes in-flight, commits offset, then exits.

**Deep dive:** K8s sends SIGTERM; Spring Boot stops accepting new requests, waits for in-flight. Kafka consumer `max.poll.interval.ms` must accommodate long processing.

**This project:** `server.shutdown=graceful` in application-base.yml. Transcode consumer blocks on Job watch — needs long grace period.

**Follow-up:** What if grace period exceeded? → SIGKILL; Kafka redelivers message; idempotent claim handles it.

---

## 5.10 Java / Spring Specific (4 questions)

### Q64: Virtual threads vs WebFlux — why gateway is reactive.

**Short:** Gateway uses WebFlux (Netty) — idiomatic for Spring Cloud Gateway, efficient for proxying. Servlet services use virtual threads for I/O-bound domain logic.

**Deep dive:** WebFlux shines at proxy/routing with backpressure. Virtual threads make blocking JDBC/Redis code scale without reactive rewrite. Mixing both is fine in microservices.

**This project:** Gateway: WebFlux. All other services: MVC + virtual threads (`spring.threads.virtual.enabled=true`).

**Follow-up:** Pinning risk? → Avoid `synchronized` around blocking I/O in virtual thread code.

---

### Q65: `FOR UPDATE SKIP LOCKED` in outbox relay.

**Short:** PostgreSQL row lock that skips already-locked rows — enables multiple relay instances without duplicate processing.

**Deep dive:** `SKIP LOCKED` (lock timeout -2 in JPA) means: if another relay holds the lock, skip those rows and claim the next available. Combined with `markPublished` in same transaction.

**This project:** [OutboxEventRepository.claimUnpublished()](../common/src/main/java/com/streamflix/common/repository/OutboxEventRepository.java).

**Follow-up:** What if relay crashes after Kafka send but before markPublished? → At-least-once to Kafka; consumer idempotency handles dup.

---

### Q66: Spring Cloud Gateway rate limiter key resolvers.

**Short:** Custom `KeyResolver` beans extract rate-limit key from exchange — by IP for auth, by JWT subject for upload.

**Deep dive:** Redis token bucket: `replenishRate` tokens/second, `burstCapacity` max bucket. Returns 429 when exhausted.

**This project:** [RateLimiterConfig](../gateway/src/main/java/com/streamflix/gateway/config/RateLimiterConfig.java) — `ipKeyResolver` (auth), `userKeyResolver` (upload).

**Follow-up:** Distributed rate limiting? → Redis-backed — works across gateway replicas.

---

### Q67: `@Transactional` on scheduled outbox relay — why?

**Short:** Claim and markPublished must be atomic — if relay crashes mid-batch, unmarked events are reclaimed on next poll.

**Deep dive:** Transaction boundary: `claimUnpublished` (SELECT FOR UPDATE) → Kafka send → `markPublished` (UPDATE). If Kafka send fails, transaction rolls back, events remain unpublished.

**This project:** Potential issue: Kafka send is outside DB transaction in practice if auto-commit — current code sends then marks in same `@Transactional` method. Kafka failure could leave events claimed but not published if not careful.

**Follow-up:** Ideal pattern? → Send to Kafka, then mark in same TX with idempotent producer.

---

## 5.11 Behavioral / Trade-off Questions (3 questions)

### Q68: What would you productionize first?

**Short:** (1) Stable JWT keys + HttpOnly cookies, (2) CDN/public MinIO endpoint, (3) Kafka DLT + observability, (4) PVCs + image registry.

**Deep dive:** Prioritize security (token storage), reliability (DLT, tracing), and operability (persistent storage, pinned images) before features.

**This project:** All 7 phases functional. Hardening gaps documented in [progress.md](progress.md).

**Follow-up:** How long to production-ready? → 2–4 weeks for a small team focusing on hardening.

---

### Q69: Biggest technical debt in this project?

**Short:** Shared database + outbox relay coupling + localStorage tokens + no observability.

**Deep dive:** Debt items: (1) `OutboxRelay` in transcoder-service, (2) no DLT/circuit breakers, (3) ephemeral JWT keys, (4) MinIO hostname for K8s browsers, (5) no catalog API.

**This project:** Acceptable for learning/portfolio. Each item has a clear migration path.

**Follow-up:** How to pay down outbox debt? → Extract relay or adopt Debezium.

---

### Q70: How would you test the full pipeline E2E?

**Short:** Integration test with Testcontainers (Postgres, Kafka, MinIO) + Kind cluster for FFmpeg Job. Or scripted manual test via `run.ps1 -Target k8s`.

**Deep dive:** Layers: unit tests (claim logic, manifest rewrite), integration (outbox relay with Testcontainers), E2E (upload → wait for SSE → play manifest). FFmpeg test: mock Job with pre-built HLS output.

**This project:** Build verified (`mvnw install`, `npm run build`). Runtime E2E not automated (**Gap**).

**Follow-up:** Contract testing? → Pact for upload→transcoder event schema.

---

# Part 6 — Quick Reference Appendices

## 6.1 API Endpoint Table

All routes go through gateway `:8080` unless noted.

| Method | Path | Service | Auth | Status |
|--------|------|---------|------|--------|
| POST | `/api/auth/register` | auth | Public | **Implemented** |
| POST | `/api/auth/login` | auth | Public | **Implemented** |
| POST | `/api/auth/refresh` | auth | Public | **Implemented** |
| GET | `/.well-known/jwks.json` | auth | Public | **Implemented** |
| POST | `/api/upload/initiate` | upload | JWT | **Implemented** |
| POST | `/api/upload/{uploadId}/complete` | upload | JWT | **Implemented** |
| GET | `/api/stream/{videoId}/master.m3u8` | streaming | JWT | **Implemented** |
| GET | `/api/stream/{videoId}/{height}p/index.m3u8` | streaming | JWT | **Implemented** |
| GET | `/api/notifications/subscribe` | notification | JWT (SSE) | **Implemented** |
| GET | `/api/videos` (catalog) | — | — | **Planned** |
| POST | `/api/auth/logout` | auth | JWT | **Planned** |
| GET | `/actuator/health` | all | Public | **Implemented** |
| GET | `/actuator/prometheus` | all | Public | **Implemented** |

Rate limits: auth 5 rps/IP (burst 10), upload 10 rps/user (burst 20).

---

## 6.2 Environment Variable Cheat Sheet

### PostgreSQL

| Variable | Default | Used By |
|----------|---------|---------|
| `DB_HOST` | `localhost` | auth, upload, transcoder, streaming |
| `DB_PORT` | `5433` (local) / `5432` (k8s) | all DB services |
| `DB_NAME` | `streamflix` | all DB services |
| `DB_USER` | `streamflix` | all DB services |
| `DB_PASSWORD` | `anurag` | all DB services |
| `DB_POOL_MAX` | `20` (local) / `5` (k8s) | all DB services |

### Redis

| Variable | Default | Used By |
|----------|---------|---------|
| `REDIS_HOST` | `localhost` | gateway, streaming, notification |
| `REDIS_PORT` | `6379` | gateway, streaming, notification |

### Kafka

| Variable | Default | Used By |
|----------|---------|---------|
| `KAFKA_BOOTSTRAP` | `localhost:9092` | transcoder, notification |

### MinIO

| Variable | Default | Used By |
|----------|---------|---------|
| `MINIO_ENDPOINT` | `http://localhost:9000` | upload, transcoder, streaming, FFmpeg Job |
| `MINIO_ACCESS_KEY` | `minioadmin` | all MinIO clients |
| `MINIO_SECRET_KEY` | `minioadmin` | all MinIO clients |
| `MINIO_STAGING_BUCKET` | `video-staging` | upload, transcoder |
| `MINIO_HLS_BUCKET` | `video-hls` | transcoder, streaming |
| `MINIO_PRESIGN_TTL` | `1h` | upload-service |
| `MINIO_SEGMENT_TTL` | `15m` | streaming-service |

### Auth / JWT

| Variable | Default | Used By |
|----------|---------|---------|
| `AUTH_JWKS_URI` | `http://localhost:8081/.well-known/jwks.json` | gateway, all resource servers |
| `JWT_ISSUER` | `auth-service` | auth-service |
| `JWT_ACCESS_TTL` | `PT15M` | auth-service |
| `JWT_REFRESH_TTL` | `P30D` | auth-service |

### Gateway

| Variable | Default | Purpose |
|----------|---------|---------|
| `GATEWAY_PORT` | `8080` | Listen port |
| `AUTH_URI` | `http://localhost:8081` | Upstream |
| `UPLOAD_URI` | `http://localhost:8082` | Upstream |
| `STREAM_URI` | `http://localhost:8083` | Upstream |
| `NOTIFICATION_URI` | `http://localhost:8085` | Upstream |
| `CORS_ALLOWED_ORIGINS` | `http://localhost:5173` | Browser CORS |

### Transcoder / K8s

| Variable | Default | Purpose |
|----------|---------|---------|
| `K8S_NAMESPACE` | `streamflix` (k8s) / `default` (local) | Job namespace |
| `FFMPEG_IMAGE` | `streamflix/ffmpeg:latest` | Job container image |
| `ABR_HEIGHTS` | `240,480,720,1080` | Rendition heights |

### Frontend

| Variable | Default | Purpose |
|----------|---------|---------|
| `VITE_GATEWAY` | `http://localhost:8080` | Vite dev proxy target |

---

## 6.3 Video Status State Machine

```
                    initiate()
    ┌─────────┐ ──────────────► ┌─────────┐
    │ (start) │                 │ UPLOADED │
    └─────────┘                 └────┬────┘
                                     │ complete() + verify
                                     ▼
                                ┌─────────┐
                                │ STAGED  │
                                └────┬────┘
                                     │ claim() — Kafka video.uploaded
                                     ▼
                              ┌──────────────┐
                              │ TRANSCODING  │
                              └──────┬───────┘
                         ┌───────────┴───────────┐
                         ▼                       ▼
                    ┌─────────┐            ┌─────────┐
                    │  READY  │            │ FAILED  │
                    └─────────┘            └─────────┘
                         │
                         │ (any state)
                         ▼
                    ┌─────────┐
                    │ DELETED │  ← Planned (soft-delete)
                    └─────────┘
```

---

## 6.4 Kafka Topics & Consumer Groups

| Topic | Producer | Consumer | Key | Status |
|-------|----------|----------|-----|--------|
| `video.uploaded` | OutboxRelay | transcoder-service (`transcoder-grp`) | `videoId` | **Implemented** |
| `video.transcoded` | OutboxRelay | notification-service (`notification-grp`) | `videoId` | **Implemented** |
| `video.failed` | — | — | — | **Planned** |
| `video.viewed` | — | — | — | **Planned** |
| `video.uploaded.DLT` | — | — | — | **Planned** |

### Redis Pub/Sub Channels

| Channel | Publisher | Subscriber | Status |
|---------|-----------|------------|--------|
| `notify:user:{userId}` | notification-service | all notification instances | **Implemented** |

---

## 6.5 File Map — "If They Ask About X, Read File Y"

| Topic | File |
|-------|------|
| Upload initiate/complete | [upload-service/.../UploadService.java](../upload-service/src/main/java/com/streamflix/upload/service/UploadService.java) |
| MinIO multipart presign | [upload-service/.../CustomMinioClient.java](../upload-service/src/main/java/com/streamflix/upload/minio/CustomMinioClient.java) |
| Outbox relay | [transcoder-service/.../OutboxRelay.java](../transcoder-service/src/main/java/com/streamflix/transcoder/outbox/OutboxRelay.java) |
| Outbox claim query | [common/.../OutboxEventRepository.java](../common/src/main/java/com/streamflix/common/repository/OutboxEventRepository.java) |
| Kafka consumer (transcode) | [transcoder-service/.../VideoUploadedConsumer.java](../transcoder-service/src/main/java/com/streamflix/transcoder/kafka/VideoUploadedConsumer.java) |
| Idempotent claim | [transcoder-service/.../VideoClaimService.java](../transcoder-service/src/main/java/com/streamflix/transcoder/service/VideoClaimService.java) |
| K8s Job spawn | [transcoder-service/.../KubernetesJobSpawner.java](../transcoder-service/src/main/java/com/streamflix/transcoder/k8s/KubernetesJobSpawner.java) |
| Transcode completion | [transcoder-service/.../TranscodeCompletionService.java](../transcoder-service/src/main/java/com/streamflix/transcoder/service/TranscodeCompletionService.java) |
| FFmpeg Job script | [docker/ffmpeg/entrypoint.sh](../docker/ffmpeg/entrypoint.sh) |
| HLS manifest assembly | [streaming-service/.../ManifestService.java](../streaming-service/src/main/java/com/streamflix/streaming/service/ManifestService.java) |
| Kafka → Redis bridge | [notification-service/.../VideoTranscodedConsumer.java](../notification-service/src/main/java/com/streamflix/notification/kafka/VideoTranscodedConsumer.java) |
| SSE connection registry | [notification-service/.../SseConnectionRegistry.java](../notification-service/src/main/java/com/streamflix/notification/sse/SseConnectionRegistry.java) |
| Gateway routes + rate limits | [gateway/.../application.yml](../gateway/src/main/resources/application.yml) |
| JWT issuance | [auth-service/.../TokenService.java](../auth-service/src/main/java/com/streamflix/auth/service/TokenService.java) |
| DB schema | [common/.../V1__init.sql](../common/src/main/resources/db/migration/V1__init.sql) |
| Shared config | [common/.../application-base.yml](../common/src/main/resources/application-base.yml) |
| K8s ConfigMap | [k8s/00-namespace-config.yaml](../k8s/00-namespace-config.yaml) |
| Transcoder RBAC | [k8s/30-transcoder-rbac.yaml](../k8s/30-transcoder-rbac.yaml) |
| Frontend upload | [frontend/src/components/UploadPanel.tsx](../frontend/src/components/UploadPanel.tsx) |
| Frontend SSE | [frontend/src/hooks/useNotifications.ts](../frontend/src/hooks/useNotifications.ts) |
| Frontend player | [frontend/src/components/Player.tsx](../frontend/src/components/Player.tsx) |
| Single-run launcher | [run.ps1](../run.ps1) |
| Architecture blueprint | [documents/plan.md](plan.md) |
| Implementation status | [documents/progress.md](progress.md) |

---

## Document Metadata

| Attribute | Value |
|-----------|-------|
| Generated | 2026-06-21 |
| Word count | ~10,500 |
| Sections | 6 parts, 70 interview questions |
| Source docs | [plan.md](plan.md), [progress.md](progress.md), codebase |
| Status key | **Implemented** · **Planned** · **Gap** |

---

*End of Streamflix Architecture & Interview Guide.*
