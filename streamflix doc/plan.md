# Distributed Video Streaming Platform — Architecture Blueprint & Technical Workflow Specification

This is a concrete, production-grade design blueprint. No implementation code — pure architecture, data flows, schemas, and configuration strategy. I've made some opinionated decisions where the spec was open-ended and called them out explicitly.

---

## 1. System Component Map

The platform is a set of independently deployable Spring Boot microservices on Kubernetes, fronted by an API Gateway, communicating synchronously over REST/gRPC and asynchronously over Kafka.

```
┌──────────────────────────────────────────────────────────────────────────────────┐
│                              CLIENT LAYER                                          │
│   React Frontend (HLS.js player, resumable uploader, JWT in memory, SSE listener)  │
└───┬───────────────────────────────────────────────────────────┬──────────────────┘
    │ HTTPS (control plane: JSON APIs)                            │ DIRECT data plane
    │                                                             │ (PUT chunks / GET segments)
┌───▼────────────────────────────────────────────────────────┐  │   pre-signed S3 URLs
│  API GATEWAY (Spring Cloud Gateway, Virtual Threads)        │  │        │
│  - TLS termination, routing, rate limiting, JWT pre-valid.  │  │        │
└──┬──────────┬──────────────┬──────────────┬─────────────────┘  │        │
   │          │              │              │                    │        │
┌──▼─────┐ ┌──▼──────────┐ ┌─▼───────────┐ ┌▼──────────────┐ ┌──▼─────────▼──┐
│ Auth   │ │ Upload Svc  │ │ Streaming   │ │ Notification  │ │     MinIO     │
│ Service│ │ (sign URLs/ │ │ Svc (mani-  │ │ Svc (SSE/WS,  │ │ staging + HLS │
│ (JWT)  │ │  finalize)  │ │  fest/sign) │ │  Redis bkplane)│ │   buckets     │
└──┬─────┘ └──┬──────┬───┘ └──┬───────┬──┘ └──┬─────────▲──┘ └───────────────┘
   │          │      │        │       │       │         │
   │          │ (Kafka)       │ (Redis cache) │  (Redis Pub/Sub backplane)
   ▼          ▼      ▼        ▼       ▼       ▼         │
┌──────┐  ┌──────┐ ┌─────┐ ┌──────┐ ┌─────┐         (Redis)
│ Pg   │  │ Pg   │ │Kafka│ │ Pg   │ │Redis│            ▲
└──────┘  └──────┘ └──┬──┘ └──────┘ └─────┘            │
                      │  video.uploaded                │ publish "video.ready"
                  ┌───▼──────────────┐                 │
                  │ Transcoder Svc   │  orchestrates   │
                  │ (ORCHESTRATOR)   ├───────┐         │
                  └───┬──────────────┘       │ K8s Java Client
                      │ updates Pg / Kafka   ▼ creates transient
                      │                ┌─────────────────┐
                      │                │ FFmpeg K8s Job  │  (CPU-heavy, isolated pod;
                      └────────────────┤ (separate pod)  │   reads staging, writes HLS
                                       └─────────────────┘   to MinIO)
```

### 1.1 React Frontend (Client)
- **Role:** SPA delivering upload UX and adaptive playback.
- **Upload:** Resumable, chunked uploads (e.g., `tus`-style or custom chunk protocol) so large files survive flaky networks.
- **Playback:** `hls.js` (or native HLS on Safari) consuming `.m3u8` manifests; the player auto-selects bitrate based on bandwidth.
- **Auth:** Holds the short-lived **access JWT in memory** (not localStorage, to reduce XSS theft) and the **refresh token in an HttpOnly, Secure, SameSite cookie**.

### 1.2 API Gateway (Spring Cloud Gateway)
- **Role:** The single ingress edge for all client traffic.
- **Responsibilities:**
  - TLS termination, CORS, request/response logging with correlation IDs.
  - **Routing** to downstream services by path (`/api/auth/**`, `/api/upload/**`, `/api/stream/**`).
  - **Coarse JWT validation** (signature + expiry) so bad tokens never reach services; fine-grained authorization stays in each service.
  - **Rate limiting** (Redis-backed `RequestRateLimiter`) — strict on auth/upload, generous on streaming.
  - Circuit-breaker fallbacks at the edge for degraded downstreams.
- **Decision:** Gateway does *authentication assertion* (token is valid) but **delegates authorization** (can this user do this?) to services. This keeps the gateway thin and stateless.

### 1.3 Auth Service
- **Role:** Identity, credentials, token lifecycle, RBAC.
- **Responsibilities:**
  - User registration/login; password hashing with **BCrypt/Argon2**.
  - Issues **access JWT** (short TTL, e.g., 15 min) and **refresh tokens** (long TTL, rotated, persisted/revocable).
  - Exposes **JWKS endpoint** (`/.well-known/jwks.json`) so other services validate JWTs offline via public key — no per-request callback to Auth.
  - Manages roles (`USER`, `CREATOR`, `ADMIN`) and token revocation (denylist in Redis).
- **Owns:** `users`, `roles`, `refresh_tokens` tables.

### 1.4 Video Upload Service (Ingestion — control plane only)
- **Role:** Brokers **direct-to-storage** uploads and kicks off the async pipeline. **It never proxies video bytes** — clients stream directly to MinIO. (See §A1 for rationale.)
- **Responsibilities:**
  - Validates the requested upload (declared MIME/size/quota) before issuing credentials.
  - **Initiates a MinIO multipart upload** and returns a **set of pre-signed `PUT` URLs** (one per part) plus the `minio_upload_id` to the client.
  - On `POST /complete`, calls MinIO **`CompleteMultipartUpload`**, **verifies the resulting object** (existence, size, ETag/checksum) so a malicious client can't lie about what it staged.
  - Creates/updates the `videos` row (`UPLOADED` → `STAGED`) and writes the `video.uploaded` event to the **transactional outbox** in the same DB transaction (see §3.4).
- **Owns write to:** `videos` (initial), `upload_sessions`.
- **Footprint:** Lightweight, stateless, mostly DB + MinIO control-API calls — scales cheaply and never holds large request bodies in memory/heap.

### 1.5 Video Transcoder Processor (orchestrator — *not* the compute)
- **Role:** A lightweight Spring Boot **orchestrator** that consumes events and delegates the heavy CPU work to **transient Kubernetes Jobs**. The JVM never runs FFmpeg in-process. (See §A2 for rationale.)
- **Responsibilities:**
  - Consumes `video.uploaded` from Kafka (consumer group, partitioned by `videoId`).
  - Uses the **Fabric8 / official Kubernetes Java Client** to create a **transient `Job`** running a dedicated **FFmpeg container image**, parameterized with the staging object key, output prefix, and ABR ladder (passed via env/args).
  - **Watches the Job** to completion (Job watch / informer), enforcing `activeDeadlineSeconds`, `backoffLimit`, and resource requests/limits sized for transcode.
  - On Job success, reads the result manifest (Job writes a status sentinel/metadata object to MinIO, or reports via a completion record), then **updates Postgres** metadata (duration, renditions, codecs in JSONB), sets status `READY`, and emits `video.transcoded`.
  - On Job failure/timeout → status `FAILED`, emit `video.failed`, DLT routing.
- **The FFmpeg Job pod (the actual compute):**
  - Pulls the raw object from **MinIO staging** into ephemeral scratch (`emptyDir`).
  - Runs **FFmpeg** to produce **multi-bitrate HLS** (240p/480p/720p/1080p) — segmented `fMP4`/`.ts`, per-rendition + master `.m3u8`, plus poster/sprite.
  - Uploads the HLS tree to the **MinIO `video-hls` bucket**, then exits.
- **Scaling:** The orchestrator is tiny and scales on Kafka lag (KEDA). The **Jobs** are scheduled by K8s onto nodes with spare CPU — isolating bursty FFmpeg load from the web tier and preventing JVM GC starvation / OOMKills.

### 1.6 Streaming Service
- **Role:** Low-latency read path for playback.
- **Responsibilities:**
  - Serves the **HLS master manifest** and per-rendition manifests.
  - **Authorizes** playback (entitlement, signed URLs, geo/private-video checks).
  - **Redis cache** for manifests + hot metadata; **Postgres fallback** on cache miss.
  - Issues **short-lived pre-signed MinIO URLs** (or proxies via CDN) for segment delivery so the service never streams bytes itself at scale.
  - Records view/analytics events to Kafka (`video.viewed`).

### 1.7 Notification Service (real-time UI backplane)
- **Role:** Pushes upload/transcode progress and completion to the browser over **SSE (or WebSocket)** in a way that survives horizontal scaling. (See §A4 for rationale.)
- **The problem it solves:** An SSE/WS connection is **pinned to one instance**. The instance that consumes the `video.transcoded` Kafka event is usually **not** the one holding that user's open connection.
- **The fix — Redis Pub/Sub backplane:**
  - A Kafka consumer (in this service or a thin bridge) listens for `video.transcoded` / progress events and **publishes to a Redis channel** keyed by user (`notify:user:{userId}`).
  - **Every** Notification Service instance **subscribes** to the backplane; the instance that actually holds the client's SSE connection forwards the message down. Others ignore it.
- **Connection management:** Each instance tracks locally-held connections (`userId → SseEmitter`); heartbeats + idle timeouts; JWT-authenticated on connect.
- **Footprint:** With Virtual Threads (§3.5) each instance holds thousands of long-lived SSE connections cheaply.

---

## 2. Step-by-Step End-to-End Workflows

### 2a. Video Upload (Direct-to-Storage: Pre-signed URLs → MinIO → Verify → Kafka Emission)

> **Key principle:** the Upload Service handles **only control-plane JSON**. Gigabytes of video bytes go **directly from the browser to MinIO** via pre-signed URLs — never through the API Gateway or Spring heap.

```
React            Upload Svc          MinIO(staging)      Postgres        Kafka
  │  initiate       │                    │                  │              │
  ├────────────────►│ validate + quota   │                  │              │
  │                 ├──CreateMultipartUpload────────────────►│              │
  │                 │◄──minio_upload_id──┤                  │              │
  │                 ├──INSERT upload_session, videos(UPLOADED)─────────────►│
  │◄─ uploadId, minio_upload_id, [pre-signed PUT URLs per part] ─┤          │
  │                 │                    │                  │              │
  │ PUT part[n] (DIRECT, bypasses backend)                  │              │
  ├─────────────────────────────────────►│ store part      │              │
  │◄────────────────────── 200 + ETag(part) ────────────────┤             │
  │   ... repeat for all parts, client collects ETags ...   │              │
  │ complete {parts:[{n,ETag}]}           │                  │              │
  ├────────────────►│ CompleteMultipartUpload───────────────►│             │
  │                 │◄── object (size, ETag) ─┤              │              │
  │                 ├──VERIFY object (exists, size, checksum) │             │
  │                 ├──UPDATE videos(STAGED) + INSERT outbox(video.uploaded)►│
  │◄── 202 Accepted ┤                    │  (outbox relay)──publish───────►│
```

1. **Initiate:** Client calls `POST /api/upload/initiate` with filename, size, content hash, part count. Upload Service validates quota/MIME/size, calls MinIO **`CreateMultipartUpload`**, creates an `upload_session` + `videos` row (`status=UPLOADED`), and returns the `minio_upload_id` plus a **set of short-lived pre-signed `PUT` URLs** (one per part).
2. **Direct chunk transfer:** Client **`PUT`s each part directly to MinIO** using the pre-signed URLs — **completely bypassing the API Gateway and Upload Service**. MinIO returns an `ETag` per part; the client collects them. Failed parts are simply retried with a fresh pre-signed URL (resumable).
3. **Complete + integrity:** Client calls `POST /api/upload/{uploadId}/complete` with the ordered `{partNumber, ETag}` list. Upload Service calls MinIO **`CompleteMultipartUpload`**, then **independently verifies** the resulting object (existence, size, checksum) — the client's claims are never trusted blindly.
4. **State transition:** `videos.status` → `STAGED`; raw object key recorded.
5. **Event emission (reliable):** A `video.uploaded` event is written to the **transactional outbox table in the same Postgres transaction** as the status update. A relay (Debezium CDC or a polling publisher) ships it to Kafka topic `video.uploaded` — DB commit and event always agree.
6. **Response:** `202 Accepted` returned immediately; the client receives live progress over **SSE from the Notification Service** (§1.7) rather than polling.

**Kafka event payload (schema-registry / Avro or JSON-schema governed):**
```json
{
  "eventId": "uuid",
  "videoId": "uuid",
  "ownerId": "uuid",
  "rawObjectKey": "staging/2026/06/{videoId}/master.mp4",
  "bucket": "video-staging",
  "sizeBytes": 734003200,
  "checksumSha256": "…",
  "occurredAt": "2026-06-19T01:46:00Z"
}
```

### 2b. Transcoding (Kafka Consume → spawn FFmpeg K8s Job → MinIO Upload → Postgres Update)

> **Key principle:** the Spring Boot Transcoder is an **orchestrator**. FFmpeg runs in a **separate, transient Kubernetes Job pod**, so heavy CPU never starves the JVM or triggers OOMKills.

```
Kafka      Transcoder(orchestrator)   K8s API    FFmpeg Job pod   MinIO          Postgres   Kafka
  │ video.uploaded │                     │            │           (staging/hls)     │         │
  ├───────────────►│ claim, status=TRANSCODING──────────────────────────────────► │         │
  │                ├──create Job (K8s Java Client)──►│            │                │         │
  │                │                     │      ┌─────┤ GET raw object◄────────────┤         │
  │                │                     │      │ run FFmpeg (ABR ladder, local scratch)     │
  │                │                     │      │ PUT hls tree ─────────────────► │         │
  │                │   watch Job status  │      └─────┤ exit 0 + write result meta │         │
  │                │◄── Job Succeeded ───┤            │                │           │         │
  │                ├──UPDATE videos(READY) + renditions + JSONB meta─────────────► │         │
  │                ├──commit Kafka offset │            │                │           │         │
  │                ├──emit video.transcoded ──────────────────────────────────────────────► │
```

1. **Consume:** Orchestrator (consumer group `transcoder-grp`, topic partitioned by `videoId` for ordered per-video processing) pulls `video.uploaded`. Manual offset commit **after** the Job completes and metadata is persisted (at-least-once).
2. **Idempotency guard:** Check `videos.status`. If already `READY`/`TRANSCODING`, skip (dedupe) — protects against redelivery. Use a deterministic Job name (e.g., `transcode-{videoId}`) so a duplicate event can't spawn a second Job.
3. **Spawn Job:** Orchestrator uses the **Kubernetes Java Client** to create a transient `Job` from a dedicated **FFmpeg container image**, passing staging key, output prefix, and ABR ladder via args/env. Set `backoffLimit`, `activeDeadlineSeconds`, `ttlSecondsAfterFinished` (auto-cleanup), and CPU/memory requests+limits sized for transcoding.
4. **FFmpeg Job executes (inside the Job pod):** Pull raw object from MinIO staging to local `emptyDir` scratch, run the ABR ladder below, upload the HLS tree to MinIO, write a result/metadata sentinel, and exit `0`. The orchestrator **watches** the Job (watch/informer) for `Succeeded`/`Failed`.

   **FFmpeg ABR ladder** produced by the Job, e.g.:

| Rendition | Resolution | Video bitrate | Audio | Codec |
|-----------|-----------|---------------|-------|-------|
| 240p | 426×240 | 400 kbps | 64k | H.264/AAC |
| 480p | 854×480 | 1.2 Mbps | 96k | H.264/AAC |
| 720p | 1280×720 | 2.8 Mbps | 128k | H.264/AAC |
| 1080p | 1920×1080 | 5 Mbps | 128k | H.264/AAC |

   Output: segmented media (`.ts` or CMAF `fMP4`, ~4–6s segments), per-rendition `index.m3u8`, a **master `master.m3u8`** referencing all renditions, plus poster + scrubbing sprite — all written by the Job to the **MinIO `video-hls` bucket** under deterministic prefix `hls/{videoId}/`.
5. **Job completion:** Orchestrator observes the Job's terminal state. On `Succeeded` it reads the result metadata the Job emitted (sentinel object in MinIO and/or probe JSON); the Job pod is auto-removed via `ttlSecondsAfterFinished`, and its `emptyDir` scratch is reclaimed automatically.
6. **Metadata update (orchestrator, one transaction):**
   - `videos.status = READY`, set `duration_seconds`, `master_playlist_key`, `thumbnail_key`.
   - Insert one `video_renditions` row per quality (height, bandwidth, codec, playlist key).
   - Populate the `metadata` JSONB (probe data, codecs, color, segment count).
7. **Commit & notify:** Commit Kafka offset; emit `video.transcoded` (consumed by the **Notification Service** → Redis backplane → SSE to the creator). On Job `Failed`/timeout → `status=FAILED`, emit `video.failed`, route to **dead-letter topic** after N retries (exponential backoff via `DefaultErrorHandler`).
8. **Cleanup:** Job pod and scratch are reclaimed by K8s; optionally schedule the raw staging object for lifecycle expiry (e.g., MinIO bucket lifecycle: delete staging after 7 days).

### 2c. Playback (React Player → Streaming Svc → Redis → Postgres Fallback → Segments)

```
React           API GW        Streaming Svc      Redis        Postgres      MinIO(hls)/CDN
  │ GET manifest   │               │               │             │              │
  ├───────────────►├──────────────►│ authorize(JWT) │             │              │
  │                │               ├──GET cache─────►│             │              │
  │                │               │◄─ MISS ─────────┤             │              │
  │                │               ├──SELECT video + renditions───►│             │
  │                │               │◄────metadata─────────────────┤              │
  │                │               ├──SETEX cache (manifest+meta)─►│             │
  │                │               ├──rewrite manifest w/ signed segment URLs    │
  │◄── master.m3u8 (+ child manifests) ────────────┤             │              │
  │  player picks rendition, requests segments      │             │              │
  ├─────────────── GET segment (pre-signed URL) ───────────────────────────────►│
  │◄──────────────────── .ts / fMP4 bytes (direct from MinIO/CDN) ──────────────┤
  │  (repeat; ABR switches rendition on bandwidth change)         │              │
```

1. **Request manifest:** Player requests `GET /api/stream/{videoId}/master.m3u8`. Gateway validates JWT and routes to Streaming Service.
2. **Authorize:** Streaming Service checks entitlement (public vs private, owner, subscription/geo rules).
3. **Redis check:** Look up `stream:meta:{videoId}` and the cached manifest. **Hit →** serve immediately.
4. **Postgres fallback (miss):** Query `videos` + `video_renditions`; rebuild the manifest; **`SETEX`** into Redis with a TTL (e.g., 5–15 min) and cache the metadata.
5. **URL signing:** The served manifest references **short-lived pre-signed MinIO URLs** (or CDN URLs with signed tokens) for each child manifest and segment — so segment bytes are delivered directly by MinIO/CDN, not proxied through the service.
6. **Adaptive delivery:** `hls.js` measures throughput and switches renditions per segment. Segment requests bypass the service entirely (direct to MinIO/CDN edge).
7. **Analytics:** Streaming Service emits `video.viewed`/heartbeat events to Kafka for view counts and QoE metrics (non-blocking, fire-and-forget).

**Cache strategy details:**
- **Keys:** `stream:meta:{videoId}` (JSON metadata), `stream:manifest:{videoId}:{quality}` (rendered manifest).
- **Invalidation:** On `video.transcoded`/metadata change, publish cache-evict; or rely on short TTL.
- **Stampede protection:** Use a per-key mutex / `SET NX` lock so only one request rebuilds a cold manifest while others briefly wait.

---

## 3. Production-Grade Microservice Requirements

### 3.1 Spring Security (JWT)
- **Token model:** Asymmetric **RS256** JWTs signed by Auth Service's private key. All other services are **OAuth2 Resource Servers** validating via the **JWKS endpoint** (`spring.security.oauth2.resourceserver.jwt.jwk-set-uri`). No shared secret, no Auth callback per request.
- **Claims:** `sub` (userId), `roles`/`scope`, `tenant`, `iat`, `exp`, `jti`. `jti` enables revocation.
- **Access vs refresh:** Access JWT short-lived (15 min); refresh token long-lived, **rotated on use**, stored hashed in Postgres, revocable. Logout/compromise → blacklist `jti` in Redis until natural expiry.
- **Authorization:** Method-level `@PreAuthorize` per endpoint; gateway only asserts validity.
- **Service-to-service:** Internal calls use **client-credentials JWTs** (separate audience) or mTLS within the mesh; never forward end-user tokens blindly to internal admin paths.
- **Transport:** mTLS between services (Istio/Linkerd or cert-manager-issued certs).

### 3.2 Resilience Patterns (Resilience4j)
Applied on every **synchronous outbound dependency** (DB pools, MinIO, inter-service, Auth JWKS).

| Pattern | Where | Strategy |
|---------|-------|----------|
| **Circuit Breaker** | Streaming→Postgres, Gateway→services, any sync hop | Open on 50% failure over sliding window; half-open probes; **fallback** to cached/stale data or graceful `503`. |
| **Retry** | Transient MinIO/DB errors | Exponential backoff + jitter, capped attempts; **never** on non-idempotent writes without idempotency keys. |
| **Bulkhead** | Per-dependency thread/semaphore pools | Isolate slow MinIO calls from fast metadata calls so one can't exhaust threads. |
| **Rate Limiter** | Upload initiate, auth login | Protect from abuse/brute force. |
| **Time Limiter** | All remote calls | Hard deadline; fail fast rather than pile up. |

- **Fallbacks:** Streaming Service on Postgres-open-circuit serves last-known cached manifest from Redis (stale-while-revalidate). Gateway returns a friendly degraded response.
- **Kafka resilience:** `DefaultErrorHandler` with exponential backoff + **Dead Letter Topic** (`video.uploaded.DLT`); poison messages quarantined, alerting fires.

### 3.3 Centralized Logging & Observability
- **Structured logging:** JSON logs (Logback + Logstash encoder) with **correlation/trace IDs** (`traceId`, `spanId`, `videoId`, `userId`) injected via MDC. Gateway generates the correlation ID and propagates via headers (W3C `traceparent`).
- **Aggregation:** Logs → **Loki** (or ELK/EFK). Ship via Promtail/Fluent Bit sidecars/daemonsets.
- **Distributed tracing:** **OpenTelemetry** → Tempo/Jaeger. Auto-instrument Spring (Micrometer Tracing); trace spans across HTTP **and** Kafka (propagate context in headers).
- **Metrics:** **Micrometer → Prometheus → Grafana**. Key SLO metrics: upload success rate, transcode latency & Kafka consumer lag, manifest cache hit ratio, p99 stream-start latency, circuit-breaker state.
- **Alerting:** Alertmanager on Kafka lag, DLT growth, CB open, error budget burn.

### 3.4 Health Checks & Reliability Plumbing
- **Spring Boot Actuator** exposes:
  - `/actuator/health/liveness` → K8s **livenessProbe** (restart if process is wedged).
  - `/actuator/health/readiness` → K8s **readinessProbe** (only receive traffic when Postgres/Redis/Kafka/MinIO deps are reachable). Custom `HealthIndicator`s for each dependency.
  - `/actuator/prometheus`, `/actuator/info`.
- **Startup probe** for slow-booting services (Transcoder loading FFmpeg).
- **Graceful shutdown:** `server.shutdown=graceful`; Kafka consumers finish in-flight records and commit before exit (respect `terminationGracePeriodSeconds`).
- **Transactional Outbox** (critical for correctness): event publication is tied to the DB transaction, eliminating dual-write inconsistencies between Postgres and Kafka.
- **Config & secrets:** Spring Cloud Config / K8s ConfigMaps for config; **Secrets via Vault / sealed-secrets** (DB creds, MinIO keys, JWT keypair). Never bake into images.
- **Transcoder RBAC:** The orchestrator's ServiceAccount gets a narrowly-scoped `Role` (create/get/list/watch/delete `jobs` and read `pods`/logs in its own namespace) bound via `RoleBinding` — least privilege for spawning FFmpeg Jobs (§A2).

### 3.5 Concurrency Model — Java 21 Virtual Threads
- **Decision:** Use standard **Spring Web MVC with Virtual Threads enabled** (`spring.threads.virtual.enabled=true`) instead of reactive WebFlux/Project Reactor. (See §A3.)
- **Why:** The hot paths here are **I/O-bound, not CPU-bound** — manifest lookups, Redis/Postgres queries, MinIO control calls, and long-lived SSE connections. Virtual threads let each instance handle **thousands of concurrent requests/connections** with a tiny memory footprint, using ordinary **blocking, readable, synchronous code** — no reactive operator chains, no `Mono`/`Flux` cognitive tax, far simpler debugging and stack traces.
- **Best fit:** API Gateway, Streaming Service (concurrent manifest requests), and especially the **Notification Service** (each SSE/WS connection parks a cheap virtual thread).
- **Caveats:** Avoid `synchronized` blocks around blocking I/O (thread *pinning*) — prefer `ReentrantLock`; keep thread-local usage light; CPU-bound work (none in the JVM tier now, since FFmpeg moved to Jobs) would still need bounded pools.

---

## 4. Database Schema (PostgreSQL DDL)

> Design notes: relational core for transactional integrity (`users`, `videos`, `video_renditions`), JSONB for flexible/evolving technical metadata, GIN index on JSONB, and B-tree indexes tuned for the streaming read path (lookup by id, owner, status, slug).

```sql
-- ============ EXTENSIONS ============
CREATE EXTENSION IF NOT EXISTS "pgcrypto";   -- gen_random_uuid()
CREATE EXTENSION IF NOT EXISTS "pg_trgm";    -- fuzzy title search (optional)

-- ============ ENUMS ============
CREATE TYPE video_status AS ENUM
  ('UPLOADED', 'STAGED', 'TRANSCODING', 'READY', 'FAILED', 'DELETED');
CREATE TYPE visibility  AS ENUM ('PUBLIC', 'UNLISTED', 'PRIVATE');
CREATE TYPE user_role   AS ENUM ('USER', 'CREATOR', 'ADMIN');

-- ============ USERS / AUTH ============
CREATE TABLE users (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email           CITEXT UNIQUE NOT NULL,
    username        VARCHAR(50) UNIQUE NOT NULL,
    password_hash   TEXT NOT NULL,
    role            user_role NOT NULL DEFAULT 'USER',
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE refresh_tokens (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash      TEXT NOT NULL,            -- store hash, never raw
    jti             UUID NOT NULL UNIQUE,
    expires_at      TIMESTAMPTZ NOT NULL,
    revoked         BOOLEAN NOT NULL DEFAULT FALSE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_refresh_user      ON refresh_tokens (user_id);
CREATE INDEX idx_refresh_expires   ON refresh_tokens (expires_at) WHERE revoked = FALSE;

-- ============ UPLOAD SESSIONS (resumable) ============
CREATE TABLE upload_sessions (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    minio_upload_id TEXT,                      -- MinIO multipart upload id
    staging_key     TEXT NOT NULL,
    total_bytes     BIGINT,
    bytes_received  BIGINT NOT NULL DEFAULT 0,
    checksum_sha256 TEXT,
    completed       BOOLEAN NOT NULL DEFAULT FALSE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    expires_at      TIMESTAMPTZ NOT NULL DEFAULT now() + INTERVAL '24 hours'
);
CREATE INDEX idx_upload_user ON upload_sessions (user_id);

-- ============ VIDEOS (core entity) ============
CREATE TABLE videos (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_id            UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    slug                VARCHAR(80) UNIQUE NOT NULL,
    title               VARCHAR(255) NOT NULL,
    description         TEXT,
    status              video_status NOT NULL DEFAULT 'UPLOADED',
    visibility          visibility   NOT NULL DEFAULT 'PRIVATE',

    duration_seconds    INTEGER,
    staging_object_key  TEXT,                  -- raw file in MinIO staging
    master_playlist_key TEXT,                  -- hls/{id}/master.m3u8
    thumbnail_key       TEXT,

    view_count          BIGINT NOT NULL DEFAULT 0,

    -- Flexible technical + descriptive metadata (see JSONB outline below)
    metadata            JSONB NOT NULL DEFAULT '{}'::jsonb,

    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    published_at        TIMESTAMPTZ
);

-- ---- Indexes optimized for the streaming/read path ----
-- 1. Primary playback lookup is by id (PK) — covered.
-- 2. Public catalog / listing by owner, newest first:
CREATE INDEX idx_videos_owner_created
    ON videos (owner_id, created_at DESC);
-- 3. Serve only READY+PUBLIC videos fast (partial index keeps it tiny/hot):
CREATE INDEX idx_videos_ready_public
    ON videos (published_at DESC)
    WHERE status = 'READY' AND visibility = 'PUBLIC';
-- 4. Slug lookup for shareable URLs (unique already creates one; explicit clarity):
--    handled by UNIQUE(slug).
-- 5. Worker queue scans by status (transcoder / cleanup jobs):
CREATE INDEX idx_videos_status ON videos (status);
-- 6. JSONB metadata querying (codecs, tags, resolution facets):
CREATE INDEX idx_videos_metadata_gin ON videos USING GIN (metadata jsonb_path_ops);
-- 7. Fuzzy title search (optional, for search UX):
CREATE INDEX idx_videos_title_trgm ON videos USING GIN (title gin_trgm_ops);

-- ============ RENDITIONS (one row per ABR quality) ============
CREATE TABLE video_renditions (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    video_id        UUID NOT NULL REFERENCES videos(id) ON DELETE CASCADE,
    height          INTEGER NOT NULL,          -- 240, 480, 720, 1080
    width           INTEGER NOT NULL,
    bandwidth_bps   INTEGER NOT NULL,          -- for HLS BANDWIDTH attribute
    codecs          VARCHAR(64) NOT NULL,      -- e.g. avc1.640028,mp4a.40.2
    playlist_key    TEXT NOT NULL,             -- hls/{id}/{height}p/index.m3u8
    segment_count   INTEGER,
    avg_segment_sec NUMERIC(5,2),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (video_id, height)
);
-- Critical: building the master manifest fetches all renditions for one video:
CREATE INDEX idx_renditions_video ON video_renditions (video_id);

-- ============ TRANSACTIONAL OUTBOX (reliable Kafka emission) ============
CREATE TABLE outbox_events (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    aggregate_type  VARCHAR(50) NOT NULL,      -- 'VIDEO'
    aggregate_id    UUID NOT NULL,
    event_type      VARCHAR(50) NOT NULL,      -- 'video.uploaded'
    payload         JSONB NOT NULL,
    published       BOOLEAN NOT NULL DEFAULT FALSE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_outbox_unpublished
    ON outbox_events (created_at) WHERE published = FALSE;

-- ============ VIEW / ANALYTICS (append-only; consider partitioning) ============
CREATE TABLE video_views (
    id              BIGGENERATED ALWAYS AS IDENTITY,
    video_id        UUID NOT NULL,
    user_id         UUID,
    watched_seconds INTEGER,
    quality         VARCHAR(10),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
) PARTITION BY RANGE (created_at);
```

> Note: `video_views` would be **range-partitioned by month** in production (declare partitions per period) to keep analytics writes/queries fast and enable cheap data aging. (`BIGGENERATED` above is shorthand — in real DDL use `BIGINT GENERATED ALWAYS AS IDENTITY`.)

### 4.1 JSONB `metadata` Structural Outline (`videos.metadata`)
The relational columns hold the *queried, authoritative* fields; JSONB holds *flexible, evolving, technical* probe data so we avoid wide nullable columns and schema churn.

```json
{
  "probe": {
    "container": "mp4",
    "originalSizeBytes": 734003200,
    "originalCodec": { "video": "h264", "audio": "aac" },
    "originalResolution": { "width": 3840, "height": 2160 },
    "frameRate": 29.97,
    "bitDepth": 8,
    "colorSpace": "bt709",
    "hasAudio": true
  },
  "transcode": {
    "engine": "ffmpeg",
    "engineVersion": "6.1",
    "segmentFormat": "fmp4",
    "targetSegmentSeconds": 6,
    "completedAt": "2026-06-19T02:05:00Z",
    "renditionsGenerated": [240, 480, 720, 1080]
  },
  "descriptive": {
    "tags": ["tutorial", "kubernetes", "java"],
    "category": "education",
    "language": "en",
    "captionsAvailable": ["en", "es"]
  },
  "playback": {
    "posterKey": "hls/{id}/poster.jpg",
    "spriteKey": "hls/{id}/sprite.jpg",
    "drm": { "enabled": false }
  }
}
```

**Why this split works:**
- **Indexed relational columns** (`status`, `visibility`, `owner_id`, `slug`) drive fast, predictable streaming/listing queries.
- **GIN-indexed JSONB** allows ad-hoc faceting (`metadata @> '{"descriptive":{"category":"education"}}'`) without migrations every time the product adds a technical field.
- Single database → **no split-DB overhead**, transactional consistency between metadata and core rows, one backup/restore story.

---

## Cross-Cutting Decisions I Made (flag if you disagree)
- **Direct-to-storage uploads** via pre-signed multipart URLs — clients stream bytes straight to MinIO; the backend handles only control-plane JSON (§A1).
- **FFmpeg in transient K8s Jobs**, orchestrated by the Transcoder service — isolates bursty CPU from the JVM (§A2).
- **Java 21 Virtual Threads on Web MVC** rather than reactive WebFlux — high concurrency with simple synchronous code (§A3).
- **Redis Pub/Sub notification backplane + SSE** — real-time UI that survives horizontal scaling and instance-pinned connections (§A4).
- **CMAF/fMP4 over classic `.ts`** for HLS — future-proofs toward low-latency HLS and DASH reuse. Easily switchable.
- **Pre-signed MinIO/CDN segment URLs** instead of proxying bytes through the Streaming Service — the single most important scaling decision for the read path.
- **Transactional Outbox** for Kafka emission rather than naive produce-after-commit — prevents the classic dual-write data-loss bug.
- **JWKS-based offline JWT validation** rather than introspection callbacks — keeps Auth off the hot path.
- **KEDA autoscaling the Transcoder orchestrator on Kafka consumer lag** — transcoding is bursty; scale to zero when idle.

---

## Appendix A — Architectural Refinements (rationale)

### A1. Direct-to-Storage Uploads (bypass the backend data plane)
**Problem:** Routing gigabytes of video bytes through the API Gateway and Upload Service proxies all that data through Spring Boot threads/heap — exhausting memory and network bandwidth and capping throughput on the most expensive resource.
**Fix:** The Upload Service issues **pre-signed multipart `PUT` URLs**; the React client streams chunks **directly to MinIO**. On finish, the client calls `POST /api/upload/{id}/complete`, and the service **verifies the MinIO object**, updates Postgres, and writes the outbox event. Backend stays lightweight and stateless. (Reflected in §1.4 and §2a.)

### A2. Isolate FFmpeg Compute (Kubernetes Jobs)
**Problem:** Running FFmpeg via `ProcessBuilder` inside the Transcoder's Spring container lets FFmpeg consume all CPU, starving the JVM, triggering GC pauses, and inviting K8s **OOMKills**.
**Fix:** The Transcoder becomes an **orchestrator**: on consuming the Kafka event it uses the **Kubernetes Java Client** to spin up a **transient Job** running a dedicated FFmpeg container, watches it to completion, then records results. K8s schedules the Job on a node with spare CPU, fully isolating heavy compute from the web framework. (Reflected in §1.5, §2b, §3.4 RBAC.)

### A3. Java 21 Virtual Threads
**Problem:** Reactive programming (WebFlux/Reactor) adds large cognitive/debugging overhead for what is mostly I/O-bound work.
**Fix:** Keep standard **Spring Web MVC** and set `spring.threads.virtual.enabled=true`. The Gateway, Streaming, and Notification services then handle thousands of concurrent manifest requests / DB queries / SSE connections with a microscopic memory footprint using plain synchronous code. (Reflected in §3.5.)

### A4. Notification Backplane for Real-Time UI
**Problem:** An SSE/WebSocket connection is **pinned to one service instance**. The instance that consumes the `video.transcoded` Kafka event is usually not the one holding that user's live connection — so the push is lost.
**Fix:** Introduce a lightweight **Redis Pub/Sub backplane**. When a video finishes, publish to a Redis channel; **all** Notification Service instances subscribe, and whichever instance holds the user's active SSE/WS connection delivers the message. (Reflected in §1.7, §2a step 6, §2b step 7.)

---

Next, when you're ready to move past the blueprint, good follow-ups would be: (1) the Kubernetes deployment topology (namespaces, HPA/KEDA, the transcoder's Job RBAC + network policies, ingress), (2) the Kafka topic/partition/retention design and DLT strategy, or (3) the concrete FFmpeg ABR command profiles and the FFmpeg Job manifest. Tell me which to expand and I'll go deep — and whether you'd like me to start scaffolding the Spring Boot multi-module project.