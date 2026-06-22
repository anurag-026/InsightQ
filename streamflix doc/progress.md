# Streamflix — Implementation Progress

Last updated: 2026-06-19

Reference docs: [`plan.md`](plan.md) (architecture blueprint), [`phase.md`](phase.md) (implementation phases), [`arch_update.md`](arch_update.md) (refinements adopted into build).

---

## Overall Status

| Phase | Description | Status |
|-------|-------------|--------|
| **1** | Scaffolding & core DB layer | **Done** |
| **2** | API Gateway & Auth Service | **Done** |
| **3** | Upload Service (control plane) | **Done** |
| **4** | Transcoder Orchestrator (K8s Jobs) | **Done** (needs K8s cluster + FFmpeg image to run E2E) |
| **5** | Notification & Streaming Services | **Done** |
| **6** | React Frontend SPA | **Done** |
| **7** | K8s deployment manifests & RBAC | **Done** (manifests, RBAC, service images, single-run script) |
| **Infra** | Docker Compose (Postgres, Redis, Kafka, MinIO) | **Done** |

**Modules in repo:** `common`, `gateway`, `auth-service`, `upload-service`, `transcoder-service`, `streaming-service`, `notification-service`, `frontend` (React SPA)

**Deployment artifacts:** `Dockerfile` (parameterized service image), `frontend/Dockerfile`, `k8s/` (manifests + RBAC), `run.ps1` (single-run launcher)

**All 7 planned phases complete.** Remaining work is hardening (see production-grade items below).

### Build & verification (full review 2026-06-19)

- ✅ `mvnw clean install -DskipTests` — **all 8 Maven modules compile and package** (build SUCCESS).
- ✅ `frontend` — `npm run build` (tsc + vite) succeeds.
- ✅ K8s manifests decode (`kubectl` RESTMapper needs a live cluster for full schema validation).
- ✅ DB DDL (`V1__init.sql`) matches `plan.md` §4 — including `video_views` range-partitioned table (with a default partition) and all indexes.
- ⚠️ **Runtime not E2E-verified in this review** — no live cluster running locally; transcoding requires Kubernetes. Use `.\run.ps1 -Target local` for the app + infra, `-Target k8s` for end-to-end transcode.
- See **"Behavioral deviations from `plan.md`"** below for differences found during this review.

---

## Phase-by-Phase: Planned vs Implemented

### Phase 1 — Scaffolding & Core Database Layer ✅

| Planned | Implemented |
|---------|-------------|
| Maven multi-module parent POM | `pom.xml` — Boot 3.3.5, Java 21, Spring Cloud BOM, MinIO + Fabric8 version management |
| Dependencies: Web, JPA, PostgreSQL, Security, Kafka, MinIO, Redis | Declared per-module; `common` has JPA + JSON; others pull what they need |
| Virtual threads (`spring.threads.virtual.enabled=true`) | In `common/.../application-base.yml` — applies to all servlet services |
| Entities: User, UploadSession, Video, VideoRendition, OutboxEvent | All in `common/domain/` + enums + `VideoMetadata` record for JSONB |
| JSONB mapping on `Video.metadata` | `@JdbcTypeCode(SqlTypes.JSON)` + typed `VideoMetadata` record |
| Repositories with streaming-path queries | `VideoRepository`, `VideoRenditionRepository`, `OutboxEventRepository` (incl. `claimUnpublished` with SKIP LOCKED), etc. |
| — | **Added:** Flyway `V1__init.sql` (full DDL from plan) + `V2__upload_session_video_link.sql` |
| — | **Added:** Maven Wrapper (`mvnw`, `.mvn/`) at repo root |

---

### Phase 2 — Edge Layer (Gateway & Auth) ✅

| Planned | Implemented |
|---------|-------------|
| Gateway routes: `/api/auth/**`, `/api/upload/**`, `/api/stream/**` | `gateway/.../application.yml` — auth→8081, upload→8082, stream→8083 |
| Global JWT validation (signature + expiry via JWKS) | OAuth2 Resource Server on gateway; `/api/auth/**` + actuator public |
| Redis rate limiter on auth & upload | `RequestRateLimiter` — auth: 5 rps/IP; upload: 10 rps/user |
| Auth: stateless Spring Security | `auth-service/.../SecurityConfig.java` |
| `/register`, `/login` with BCrypt | `AuthController` + `AuthService` |
| RS256 JWT, 15 min access + refresh token (hashed in DB) | `TokenService` + `JwtKeyConfig` + `RefreshToken` entity |
| `/.well-known/jwks.json` | `JwksController` |
| — | **Extra:** `POST /api/auth/refresh` with token rotation (not in phase spec) |
| — | **Extra:** `RefreshToken` lives in `auth-service`, not `common` |

---

### Phase 3 — Direct-to-Storage Upload Service ✅

| Planned | Implemented |
|---------|-------------|
| Control plane only — never proxy bytes | Pre-signed multipart PUT URLs; client uploads direct to MinIO |
| `POST /api/upload/initiate` | Creates `Video` (UPLOADED) + `UploadSession`, MinIO multipart, returns presigned URLs |
| `POST /api/upload/{uploadId}/complete` | CompleteMultipartUpload + server-side `statObject` verification |
| Status → STAGED + outbox `video.uploaded` in same transaction | `@Transactional` in `UploadService.complete()` |
| — | **Extra:** Creates `Video` row at initiate (not only at complete) |
| — | **Extra:** JWT resource server on upload-service (gateway validates too) |
| — | **Extra:** `CustomMinioClient` subclass for protected multipart APIs |

---

### Phase 4 — Transcoder Orchestrator ✅

| Planned | Implemented |
|---------|-------------|
| Kafka consumer on `video.uploaded` | `VideoUploadedConsumer` |
| Idempotency: skip if TRANSCODING or READY | `VideoClaimService.claim()` |
| Fabric8 K8s Job spawner with FFmpeg image + env vars | `KubernetesJobSpawner` |
| Job watcher/poller | `JobWatcher` (`waitUntilCondition`) |
| On success: update Video metadata, READY, outbox `video.transcoded` | `TranscodeCompletionService` + `TranscodeResultReader` (reads `hls/{id}/result.json`) |
| No FFmpeg in JVM | FFmpeg only in `docker/ffmpeg/` Job image |
| — | **Extra:** `OutboxRelay` — polls `outbox_events` → publishes to Kafka (bridges Phase 3 → 4) |
| — | **Extra:** `docker/ffmpeg/Dockerfile` + `entrypoint.sh` (Phase 7 item, done early) |

---

### Phase 5 — Notification & Streaming ✅

| Planned | Implemented |
|---------|-------------|
| Redis Pub/Sub listener on `notify:user:{userId}` | `RedisBackplaneListener` + `RedisConfig` — pattern-subscribes to `notify:user:*` |
| SSE endpoint `/api/notifications/subscribe` | `NotificationController` + `SseConnectionRegistry` (in-memory `userId → SseEmitter` map, multi-tab safe) |
| Route Redis messages to local SSE connections | `RedisBackplaneListener.onMessage()` → `SseConnectionRegistry.deliver()` |
| `GET /api/stream/{videoId}/master.m3u8` | `StreamController` + `ManifestService.masterManifest()` |
| Redis cache on manifest miss | Keys `stream:master:{id}` (10m TTL), `stream:child:{id}:{height}` (2m TTL) |
| Pre-signed MinIO GET URLs for segments | Child manifest fetched from MinIO; segment lines rewritten to presigned URLs (15m TTL) |
| Virtual Threads on both services | Streaming inherits `application-base.yml`; notification sets `spring.threads.virtual.enabled=true` |
| — | **Extra:** Gateway route `/api/notifications/**` → `:8085` |
| — | **Extra:** `GET /api/stream/{videoId}/{height}p/index.m3u8` child manifest endpoint (required for segment URL rewriting) |
| — | **Extra:** Kafka→Redis bridge (`VideoTranscodedConsumer`) — consumes `video.transcoded`, publishes to `notify:user:{ownerId}` |
| — | **Extra:** JWT resource server on both services; streaming enforces `READY` status + `PRIVATE` ownership |

**Data flow (notifications):**
```
transcoder OutboxRelay → Kafka video.transcoded
  → notification-service VideoTranscodedConsumer
  → Redis PUBLISH notify:user:{ownerId}
  → all instances' RedisBackplaneListener
  → local SseConnectionRegistry.deliver() → browser SSE
```

**Data flow (streaming):**
```
Client → GET master.m3u8 → Redis cache / Postgres renditions
Client → GET {height}p/index.m3u8 → Redis cache / MinIO playlist + presigned segment URLs
Client → GET presigned URL → MinIO (bytes bypass Spring)
```

**Known Phase 5 gap (resolved in Phase 6):** Browser native `EventSource` cannot send `Authorization` headers — frontend uses `@microsoft/fetch-event-source` with JWT header injection.

---

### Phase 6 — React Frontend ✅

| Planned | Implemented |
|---------|-------------|
| File select + local chunking | `UploadPanel.tsx` — 10 MiB chunks (`ceil(size / 10MiB)` parts, MinIO ≥5 MiB minimum) |
| `POST /api/upload/initiate` | `uploadApi.initiate()` via authenticated `api()` wrapper |
| Direct `PUT` to MinIO presigned URLs + collect ETags | `putPart()` — no auth header on MinIO URLs; reads `ETag` response header |
| `POST /api/upload/{uploadId}/complete` | `uploadApi.complete()` with ordered `{ partNumber, etag }[]` |
| SSE for `video.transcoded` updates | `useNotifications.ts` — `@microsoft/fetch-event-source` with `Authorization: Bearer` |
| hls.js on `<video>` via `useRef` | `Player.tsx` — `Hls` instance with `xhrSetup` JWT on `/api/stream/` only |
| Fetch `master.m3u8` from Streaming Service | Loads `/api/stream/{videoId}/master.m3u8`; child manifests + presigned segments handled by hls.js |
| Functional components + hooks | All components functional; `AuthProvider`, `useAuth`, `useNotifications` |
| — | **Extra:** Vite + TypeScript scaffold (`frontend/`) — React 18, strict TS, dark UI |
| — | **Extra:** Login/register tabs (`Login.tsx`) + token storage + transparent 401→refresh retry (`api.ts`) |
| — | **Extra:** `NotificationsFeed.tsx` — live feed with connection dot + **Play** button per transcode event |
| — | **Extra:** Manual “Play by ID” input (no video-list API exists yet) |
| — | **Extra:** Vite dev proxy `/api` → gateway `:8080` (same-origin, SSE-friendly) |
| — | **Extra:** Gateway `globalcors` for production (`CORS_ALLOWED_ORIGINS`, exposes `ETag`) |

**Stack:** Vite 5, React 18, TypeScript, hls.js, `@microsoft/fetch-event-source`

**Data flow (upload):**
```
Browser → POST /api/upload/initiate (via Vite proxy → gateway)
Browser → PUT presigned URLs → MinIO (direct, CORS)
Browser → POST /api/upload/{id}/complete → STAGED
```

**Data flow (playback):**
```
Browser SSE ← /api/notifications/subscribe (JWT via fetch-event-source)
User clicks Play → hls.js loads master.m3u8 (JWT on manifest xhrSetup)
hls.js → child manifests (JWT) → presigned segment URLs → MinIO (no JWT)
```

---

### Phase 7 — K8s Manifests ✅

| Planned | Implemented |
|---------|-------------|
| Deployments/Services for all microservices | `k8s/20-apps.yaml` (auth, upload, streaming×2, notification×2, gateway) + `k8s/30-transcoder-rbac.yaml` (transcoder) |
| `livenessProbe`/`readinessProbe` → actuator | `startupProbe` (`/actuator/health`) + liveness (`/actuator/health/liveness`) + readiness (`/actuator/health/readiness`) on every service |
| Transcoder RBAC (SA, Role, RoleBinding) | `k8s/30-transcoder-rbac.yaml` — least-privilege `create/get/list/watch/delete` on `batch/jobs` + core `pods` (+ `pods/log`) |
| FFmpeg Job Dockerfile | `docker/ffmpeg/Dockerfile` (from Phase 4) |
| — | **Extra:** In-cluster infra (`k8s/10-infra.yaml`) — Postgres, Redis, Kafka (KRaft, advertised as `kafka:9092`), MinIO + bucket-init Job |
| — | **Extra:** Namespace + shared `ConfigMap`/`Secret` (`k8s/00-namespace-config.yaml`) |
| — | **Extra:** Frontend nginx image + NodePort (`k8s/40-frontend.yaml`) |
| — | **Extra:** Parameterized service image (`Dockerfile`, `--build-arg MODULE=...`, builder stage cached across all 6 services) |
| — | **Extra:** `run.ps1` single-run launcher (auto-detect k8s / local fallback, `-Build`, `-Down`) |
| — | **Extra:** `k8s/README.md` with access ports + MinIO browser caveat |

**Probe endpoints:** Spring Boot health groups (enabled via `application-base.yml` `management.endpoint.health.probes.enabled=true`).

**Targets supported by `run.ps1`:**
- `local` (default fallback) — Docker infra + host JVMs + Vite dev server; **full browser E2E** because presigned MinIO URLs resolve on `localhost:9000` for both services and browser.
- `k8s` — builds images, applies `k8s/`, waits for rollouts; in-cluster transcoding works (Fabric8 → FFmpeg Jobs).

**Known k8s limitation:** browser-facing presigned MinIO URLs contain the in-cluster host `minio:9000`; needs port-forward or an Ingress hostname for browser E2E (documented in `k8s/README.md`). Local mode avoids this.

---

## Architectural Refinements (`arch_update.md`) — Adoption Status

| Refinement | Status |
|------------|--------|
| **1. Direct-to-Storage uploads** | ✅ Implemented in upload-service |
| **2. FFmpeg in K8s Jobs** | ✅ Implemented in transcoder-service |
| **3. Java 21 Virtual Threads** | ⚠️ Partial — enabled on servlet services; **gateway remains reactive WebFlux** (idiomatic for Spring Cloud Gateway + Redis rate limiter) |
| **4. Redis Pub/Sub notification backplane** | ✅ Implemented in notification-service (Kafka→Redis bridge + SSE fan-out) |

---

## Deviations & Design Decisions (from original `plan.md`)

### Intentional changes (improvements)

1. **Postgres host port `5433`** — Docker maps `5433:5432` because local PostgreSQL often occupies `:5432` on the host. App default `DB_PORT=5433` in `application-base.yml`.
2. **Flyway on multiple services** — Enabled on `auth-service`, `upload-service`, and `transcoder-service` (not auth-only). Safe via Flyway locking; avoids fragile boot ordering.
3. **`upload_sessions.video_id`** — Added in `V2` migration to link session → video created at initiate.
4. **`OutboxRelay` in transcoder-service** — Plan assumed Kafka events exist; upload only writes outbox. Relay publishes `video.uploaded` to Kafka until a dedicated relay/Debezium is added.
5. **Ephemeral RSA keys in auth-service** — Dev-friendly; production must mount stable keys (Vault/sealed-secrets) so JWKS survives restarts.
6. **Auth `/refresh` endpoint** — Added beyond phase spec for usable token rotation.
7. **Upload creates `Video` at initiate** — Enables slug/title upfront and links session via `video_id`.
8. **FFmpeg result contract** — Job writes `hls/{videoId}/result.json`; orchestrator reads it instead of probing HLS manually.
9. **Child manifest endpoint** — Streaming service exposes `/{height}p/index.m3u8` in addition to `master.m3u8` so segment URLs can be rewritten to presigned MinIO GET URLs at serve time.
10. **Kafka→Redis bridge in notification-service** — Instead of a separate relay microservice, `VideoTranscodedConsumer` consumes Kafka and publishes directly to Redis Pub/Sub channels.
11. **Notification service has no DB** — Stateless fan-out only; does not import `application-base.yml` (avoids unnecessary JPA/Flyway).
12. **Vite dev proxy for API** — Frontend proxies `/api` to gateway in dev to avoid CORS and keep SSE same-origin; production relies on gateway `globalcors`.
13. **No video catalog API** — Frontend plays videos by `videoId` from upload/SSE events or manual paste; no browse/list endpoint yet.
14. **hls.js auth scoping** — JWT injected only for URLs containing `/api/stream/`; presigned MinIO segment URLs remain header-free.

### Behavioral deviations from `plan.md` (verified during 2026-06-19 full review)

These are places where the running code intentionally or incidentally differs from the blueprint. None block the happy path; they are flagged for production hardening.

| # | Area | Plan (`plan.md`) | Implemented | Impact |
|---|------|------------------|-------------|--------|
| D1 | **Token storage / delivery** | Access JWT in **memory**; refresh token in **HttpOnly, Secure, SameSite cookie** (§1.1, §3.1) | Both tokens returned in JSON body; frontend stores them in `localStorage` (`sf.tokens`) | XSS-exposure hardening not yet applied; functional for dev |
| D2 | **HLS segment format** | **CMAF/fMP4** preferred over classic `.ts` (cross-cutting decisions) | FFmpeg emits classic `.ts` (`-hls_time 6`, `seg_%03d.ts`), `EXT-X-VERSION:3` | Works with hls.js; LL-HLS/DASH reuse deferred |
| D3 | **Thumbnails** | Poster **and** scrubbing sprite (§2b, JSONB `playback.spriteKey`) | Poster (`poster.jpg`) only; no sprite | Cosmetic |
| D4 | **Streaming cache keys** | `stream:meta:{videoId}`, `stream:manifest:{videoId}:{quality}` (§2c) | `stream:master:{id}`, `stream:child:{id}:{height}` | Equivalent; names differ |
| D5 | **Cache stampede / invalidation** | `SET NX` mutex on cold rebuild + cache-evict on `video.transcoded` (§2c) | Short TTL only (master 10m / child 2m); no lock, no explicit evict | Possible brief duplicate rebuilds; stale window ≤ TTL |
| D6 | **Role-based authorization** | `@PreAuthorize`, roles `USER`/`CREATOR`/`ADMIN` (§3.1) | `user_role` enum + column exist, but **no method-level authz**; everyone is `USER` | No privileged endpoints yet |
| D7 | **JWT revocation** | Redis `jti` **denylist** for logout/compromise (§3.1) | Revocation via DB `revoked` flag + refresh-token rotation only; no Redis denylist; no logout endpoint | Access tokens valid until natural expiry (15m) |
| D8 | **Analytics events** | Streaming emits `video.viewed`/heartbeat to Kafka; `video_views` table (§1.6, §2c) | `video_views` table created but **unused**; streaming-service produces no view events | No view counts/QoE yet |
| D9 | **Service-to-service auth** | mTLS or client-credentials JWTs between services (§3.1) | None; internal calls are plain HTTP within the cluster/network | Trust boundary is the network |
| D10 | **Upload event payload** | `rawObjectKey`, `bucket`, `sizeBytes`, `checksumSha256` (§2a) | Outbox `video.uploaded` carries the staging key + size; SHA-256 checksum not captured/verified | Integrity check is size/existence via `statObject`, not content hash |

### Not yet implemented from `plan.md` (production-grade items)

- Resilience4j circuit breakers / retries / bulkheads / time limiters (no `resilience4j` dependency in any module)
- Centralized JSON logging (Loki/ELK), OpenTelemetry tracing, correlation IDs in MDC
- Transactional outbox via Debezium CDC (using polling relay instead)
- Kafka DLT / dead-letter topics + `DefaultErrorHandler` backoff
- `video.failed` outbox event (orchestrator sets `FAILED` status only)
- Role-based `@PreAuthorize` authz (D6) and Redis `jti` revocation denylist + logout (D7)
- `video.viewed` analytics pipeline (D8) — `video_views` table is unused
- Service-to-service auth: mTLS / client-credentials JWTs (D9)
- Upload content checksum (SHA-256) capture + verification (D10)
- CMAF/fMP4 segments + scrubbing sprite (D2, D3); cache stampede lock + evict-on-transcode (D5)
- HttpOnly-cookie refresh-token flow / in-memory access token (D1)
- Stable JWT keypair externalization (Vault/sealed-secrets)
- CDN / Ingress front for MinIO segment delivery (also fixes browser presign in-cluster)
- PersistentVolumeClaims for k8s infra (currently `emptyDir`)
- Image registry push + pinned tags (currently local `:latest` images)

### Known local-dev gaps

- Transcoder requires a **reachable Kubernetes cluster** (`~/.kube/config`) to spawn Jobs.
- FFmpeg image must be **built and loaded** into cluster: `docker build -t streamflix/ffmpeg:latest docker/ffmpeg`
- **No E2E outbox → Kafka → transcode → notify → stream** verified without K8s + all services running.
- MinIO must expose `ETag` in CORS response headers for browser multipart complete (Docker Compose sets `MINIO_API_CORS_ALLOW_ORIGIN=*`; gateway exposes `ETag` for production).

---

## Repository Layout (current)

```
video-streaming-platform/
├── common/                 # Shared entities, repos, Flyway migrations, application-base.yml
├── gateway/                # Spring Cloud Gateway (:8080)
├── auth-service/           # JWT issuer (:8081)
├── upload-service/         # Pre-signed upload control plane (:8082)
├── transcoder-service/     # K8s Job orchestrator (:8084)
├── streaming-service/      # HLS manifest assembly, Redis cache, presigned URLs (:8083)
├── notification-service/   # Kafka→Redis backplane, SSE fan-out (:8085)
├── frontend/               # React SPA — Vite dev :5173, upload + player + SSE
│   └── src/
│       ├── api.ts          # Auth + upload client, token store, refresh retry
│       ├── auth.tsx        # AuthProvider / useAuth
│       ├── components/     # Login, UploadPanel, Player, NotificationsFeed
│       └── hooks/          # useNotifications (fetch-event-source SSE)
├── docker/
│   ├── ffmpeg/             # FFmpeg K8s Job image + entrypoint
│   └── minio/              # cors.json, cors.xml (legacy)
├── k8s/                    # Phase 7 manifests (namespace, infra, apps, RBAC, frontend) + README
├── Dockerfile              # Parameterized service image (--build-arg MODULE=...)
├── .dockerignore
├── run.ps1                 # Single-run launcher (auto k8s / local fallback)
├── docker-compose.yml      # Postgres, Redis, Kafka, MinIO
├── plan.md
├── phase.md
├── arch_update.md
└── progress.md             # this file
```

---

## Service Ports (defaults)

| Service | Port | Env override |
|---------|------|--------------|
| API Gateway | 8080 | `GATEWAY_PORT` |
| Auth Service | 8081 | `AUTH_PORT` |
| Upload Service | 8082 | `UPLOAD_PORT` |
| Streaming Service | 8083 | `STREAM_PORT` |
| Transcoder Service | 8084 | `TRANSCODER_PORT` |
| Notification Service | 8085 | `NOTIFICATION_PORT` |
| React Frontend (Vite dev) | 5173 | — |
| Frontend (k8s NodePort) | 30080 | — |
| Gateway (k8s NodePort) | 30088 | — |
| MinIO API / console (k8s NodePort) | 30900 / 30901 | — |
| PostgreSQL (Docker) | **5433** (host) | `DB_PORT` |
| Redis | 6379 | `REDIS_PORT` |
| Kafka | 9092 | `KAFKA_BOOTSTRAP` |
| MinIO API | 9000 | `MINIO_ENDPOINT` |
| MinIO Console | 9001 | — |

---

## External Configuration Reference

### PostgreSQL

| Key | Default | Used by |
|-----|---------|---------|
| `DB_HOST` | `localhost` | auth, upload, transcoder, streaming |
| `DB_PORT` | `5433` | auth, upload, transcoder, streaming |
| `DB_NAME` | `streamflix` | auth, upload, transcoder, streaming |
| `DB_USER` | `streamflix` | auth, upload, transcoder, streaming |
| `DB_PASSWORD` | `anurag` | auth, upload, transcoder, streaming |
| `DB_POOL_MAX` | `20` | auth, upload, transcoder, streaming |

Docker Compose: `POSTGRES_DB=streamflix`, `POSTGRES_USER=streamflix`, `POSTGRES_PASSWORD=anurag`

---

### Redis

| Key | Default | Used by |
|-----|---------|---------|
| `REDIS_HOST` | `localhost` | gateway (rate limiter), streaming (manifest cache), notification (Pub/Sub) |
| `REDIS_PORT` | `6379` | gateway, streaming, notification |

---

### Kafka

| Key | Default | Used by |
|-----|---------|---------|
| `KAFKA_BOOTSTRAP` | `localhost:9092` | transcoder (consumer + OutboxRelay producer), notification (consumer) |

Topics (implicit / code-defined):
- `video.uploaded` — consumed by transcoder; produced by OutboxRelay (upload-service outbox)
- `video.transcoded` — consumed by notification-service; produced by OutboxRelay (transcoder-service outbox)

Consumer groups:
- `transcoder-grp` — transcoder-service
- `notification-grp` — notification-service

Redis Pub/Sub channels:
- `notify:user:{userId}` — published by notification-service; pattern-subscribed by all instances

---

### MinIO

| Key | Default | Used by |
|-----|---------|---------|
| `MINIO_ENDPOINT` | `http://localhost:9000` | upload, transcoder, streaming, FFmpeg Job |
| `MINIO_ACCESS_KEY` | `minioadmin` | upload, transcoder, streaming, FFmpeg Job |
| `MINIO_SECRET_KEY` | `minioadmin` | upload, transcoder, streaming, FFmpeg Job |
| `MINIO_STAGING_BUCKET` | `video-staging` | upload, transcoder |
| `MINIO_HLS_BUCKET` | `video-hls` | transcoder, streaming, FFmpeg Job |
| `MINIO_PRESIGN_TTL` | `1h` | upload-service (multipart PUT URLs) |
| `MINIO_SEGMENT_TTL` | `15m` | streaming-service (segment GET URLs) |

Docker Compose MinIO root: `MINIO_ROOT_USER=minioadmin`, `MINIO_ROOT_PASSWORD=minioadmin`  
CORS: `MINIO_API_CORS_ALLOW_ORIGIN=*` (for direct browser uploads)

Buckets (created by `minio-init`): `video-staging`, `video-hls`

---

### Auth / JWT

| Key | Default | Used by |
|-----|---------|---------|
| `AUTH_JWKS_URI` | `http://localhost:8081/.well-known/jwks.json` | gateway, upload, streaming, notification |
| `JWT_ISSUER` | `auth-service` | auth-service |
| `JWT_ACCESS_TTL` | `PT15M` (15 min) | auth-service |
| `JWT_REFRESH_TTL` | `P30D` (30 days) | auth-service |

Auth endpoints:
- `POST /api/auth/register` — body: `{ email, username, password }`
- `POST /api/auth/login` — body: `{ usernameOrEmail, password }`
- `POST /api/auth/refresh` — body: `{ refreshToken }`
- `GET /.well-known/jwks.json`

Response: `{ accessToken, refreshToken, expiresInSeconds }`

---

### API Gateway routing

| Key | Default | Purpose |
|-----|---------|---------|
| `AUTH_URI` | `http://localhost:8081` | Upstream auth |
| `UPLOAD_URI` | `http://localhost:8082` | Upstream upload |
| `STREAM_URI` | `http://localhost:8083` | Upstream streaming |
| `NOTIFICATION_URI` | `http://localhost:8085` | Upstream notification |
| `AUTH_JWKS_URI` | see above | JWT validation |
| `REDIS_HOST` / `REDIS_PORT` | see above | Rate limiting |
| `CORS_ALLOWED_ORIGINS` | `http://localhost:5173` | Browser CORS for frontend (also exposes `ETag`) |

---

### Transcoder / Kubernetes

| Key | Default | Used by |
|-----|---------|---------|
| `K8S_NAMESPACE` | `default` | Job spawn namespace |
| `FFMPEG_IMAGE` | `streamflix/ffmpeg:latest` | K8s Job container image |
| `ABR_HEIGHTS` | `240,480,720,1080` | Passed to FFmpeg Job |

K8s Job env (set by orchestrator, not user-configured):
- `MINIO_ENDPOINT`, `MINIO_ACCESS_KEY`, `MINIO_SECRET_KEY`
- `STAGING_BUCKET`, `STAGING_KEY`
- `HLS_BUCKET`, `OUTPUT_PREFIX` (`hls/{videoId}`)
- `VIDEO_ID`, `ABR_HEIGHTS`

Requires: valid `~/.kube/config` with permissions to create/watch Jobs in `K8S_NAMESPACE`.

---

### Streaming Service

| Key | Default | Used by |
|-----|---------|---------|
| `STREAM_PORT` | `8083` | streaming-service |
| `MINIO_HLS_BUCKET` | `video-hls` | manifest source bucket |
| `MINIO_SEGMENT_TTL` | `15m` | presigned segment URL expiry |

Endpoints:
- `GET /api/stream/{videoId}/master.m3u8` — master HLS manifest (Redis cache → Postgres renditions)
- `GET /api/stream/{videoId}/{height}p/index.m3u8` — child manifest with presigned segment URLs

---

### Notification Service

| Key | Default | Used by |
|-----|---------|---------|
| `NOTIFICATION_PORT` | `8085` | notification-service |
| `notification.kafka.topic` | `video.transcoded` | Kafka consumer topic |
| `notification.kafka.group` | `notification-grp` | Kafka consumer group |

Endpoints:
- `GET /api/notifications/subscribe` — SSE stream (`text/event-stream`); JWT subject = userId

SSE event name: `video` (payload = raw `video.transcoded` JSON from Kafka)

---

### Frontend (React SPA)

| Key | Default | Purpose |
|-----|---------|---------|
| `VITE_GATEWAY` | `http://localhost:8080` | Vite dev proxy target for `/api` |
| Dev server port | `5173` | `npm run dev` in `frontend/` |

Dependencies: `react`, `hls.js`, `@microsoft/fetch-event-source`

Local storage key: `sf.tokens` — `{ accessToken, refreshToken, expiresInSeconds }`

Build: `cd frontend && npm install && npm run build` → `frontend/dist/`

---

### Kubernetes / Docker images

| Key | Default | Used by |
|-----|---------|---------|
| `MODULE` (build arg) | — | Root `Dockerfile` — selects which service jar to package |
| `GATEWAY_URL` | `http://gateway:8080` | Frontend nginx reverse-proxy target (`/api`) |
| `CORS_ALLOWED_ORIGINS` | `http://localhost:30080` | Gateway CORS (k8s ConfigMap) |
| `K8S_NAMESPACE` | `streamflix` | Transcoder Job namespace (k8s ConfigMap) |

In-cluster service DNS (namespace `streamflix`): `postgres:5432`, `redis:6379`, `kafka:9092`,
`minio:9000`, `auth-service:8081`, `upload-service:8082`, `streaming-service:8083`,
`notification-service:8085`, `transcoder-service:8084`, `gateway:8080`, `frontend:80`.

Image names: `streamflix/<service>:latest`, `streamflix/frontend:latest`, `streamflix/ffmpeg:latest`.

RBAC: ServiceAccount `transcoder` → Role `transcoder-job-manager` (`batch/jobs` + core `pods` + `pods/log`).

---

### Spring (shared via `application-base.yml`)

| Key | Default | Notes |
|-----|---------|-------|
| `spring.threads.virtual.enabled` | `true` | Servlet services only |
| `spring.jpa.hibernate.ddl-auto` | `validate` | Schema owned by Flyway |
| `server.shutdown` | `graceful` | All servlet services |

Actuator (all services): `/actuator/health`, `/actuator/info`, `/actuator/prometheus`

---

## Quick Start

### Single command (recommended)

```powershell
.\run.ps1                 # auto: Kubernetes if a cluster is reachable, else local
.\run.ps1 -Target local   # Docker infra + host JVM services + Vite dev (full browser E2E)
.\run.ps1 -Target k8s      # build images + apply k8s/ manifests + wait for rollouts
.\run.ps1 -Down            # tear down the active target
```

Access (local): Frontend `http://localhost:5173` · Gateway `:8080` · MinIO console `:9001`.
Access (k8s): Frontend `:30080` · Gateway `:30088` · MinIO console `:30901`.

### Manual (current stack)

```powershell
# 1. Infrastructure
docker compose up -d

# 2. Build all modules
.\mvnw.cmd -DskipTests install

# 3. Run services (separate terminals)
.\mvnw.cmd -pl auth-service spring-boot:run          # :8081
.\mvnw.cmd -pl upload-service spring-boot:run        # :8082
.\mvnw.cmd -pl streaming-service spring-boot:run     # :8083
.\mvnw.cmd -pl notification-service spring-boot:run  # :8085
.\mvnw.cmd -pl gateway spring-boot:run               # :8080
.\mvnw.cmd -pl transcoder-service spring-boot:run    # :8084 (+ K8s required for transcode)

# 4. FFmpeg image (for K8s Jobs)
docker build -t streamflix/ffmpeg:latest docker/ffmpeg

# 5. Frontend (separate terminal)
cd frontend
npm install
npm run dev    # http://localhost:5173 — proxies /api → gateway :8080
```

---

## Recommended Next Steps

All 7 phases are implemented. Remaining work is hardening / productionization:

1. E2E verification — run `.\run.ps1 -Target k8s` on a real cluster and exercise upload → transcode → notify → stream.
2. MinIO Ingress hostname (resolvable in-cluster + browser) to fix presigned-URL playback in k8s.
3. Hardening — stable JWT keypair, Debezium outbox relay, Resilience4j, observability (logs/traces/metrics), Kafka DLT, `video.failed` events.
4. K8s durability — PersistentVolumeClaims for infra; image registry with pinned tags.
5. Optional — video catalog/list API for frontend browse.
