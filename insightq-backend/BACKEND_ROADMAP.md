# InsightQ Backend — Production Implementation Roadmap

> A complete, step-by-step build plan for the Spring Boot backend.
> This document tells you **what to build, in what order, and why** — with reference
> code for the hard parts. It is the single source of truth for backend engineering.
>
> Companion to `InsightQ Documentation.md` (the product/architecture blueprint).

---

## Table of Contents

1. [How to Use This Roadmap](#1-how-to-use-this-roadmap)
2. [The Big Question: Features First or Security/Structure First?](#2-the-big-question-features-first-or-securitystructure-first)
3. [Target System Architecture](#3-target-system-architecture)
4. [Component / Package Structure](#4-component--package-structure)
5. [Data Flow](#5-data-flow)
6. [Tech Stack & Dependencies](#6-tech-stack--dependencies)
7. [Configuration & Environments](#7-configuration--environments)
8. [Database Schema & Migrations](#8-database-schema--migrations)
9. [API Design Contract](#9-api-design-contract)
10. [Caching Strategy](#10-caching-strategy)
11. [The Phased Build Plan](#11-the-phased-build-plan) ← the core roadmap
12. [Reference Implementation Code](#12-reference-implementation-code)
13. [Scalability, Maintainability & Production Hardening](#13-scalability-maintainability--production-hardening)
14. [Master Checklist](#14-master-checklist)

---

## 1. How to Use This Roadmap

- Work through [Section 11 (The Phased Build Plan)](#11-the-phased-build-plan) **top to bottom**. Each phase has: a goal, why it matters, the files you create, the steps, and an "acceptance criteria" so you know when you're done.
- Each phase is a **vertical slice** that compiles and runs. Never leave the codebase in a broken state between phases.
- Reference code in [Section 12](#12-reference-implementation-code) is production-shaped (not toy snippets), but **you** type/adapt it. Treat it as a pattern, not copy-paste.
- Check items off the [Master Checklist](#14-master-checklist) as you go.

### ⚠️ Critical compatibility note before you start

Your `build.gradle` currently targets **Spring Boot 4.1.0**. The product doc says "Spring Boot 3.x". This matters because **Spring AI** (the LLM orchestration library) and several other libs historically tracked Boot 3.x first.

**Action item (do this first):** Verify that the Spring AI version you intend to use officially supports Spring Boot 4.x. If it does not yet, pin the project to the latest **Spring Boot 3.5.x** instead. A mismatch here will cost you days of dependency hell. Pick **one** stable, mutually-compatible matrix of: Spring Boot ↔ Spring AI ↔ Spring Cloud (if used) and freeze it. Everything else in this roadmap is version-agnostic.

---

## 2. The Big Question: Features First or Security/Structure First?

**Short answer: Structure first → Auth/Security as the first real feature → then the core product features.** Do **not** build all the APIs first and "add auth later."

### Why security/structure must come early

1. **Security cannot be bolted on.** Every analysis endpoint depends on "who is the user" and "how many scans do they have left." If you build `/analysis/scan` before authentication exists, you'll write it against a fake/hardcoded user, then rewrite it (controllers, services, quota logic, DB ownership checks) once auth lands. That's rework + a security-hole-shaped window.
2. **The data model is owned by the user.** `RESUMES`, `ANALYSIS_JOBS`, and the scan quota all hang off `USERS`. The user entity is the root of your domain. You can't model the rest correctly without it.
3. **Cross-cutting concerns shape every controller.** Error format, request validation, rate limiting, and the JWT filter touch every endpoint. Establishing them once, up front, means every feature you add inherits them for free.

### Why "everything-security-first" is also wrong

If you spend three weeks on a perfect auth/security framework before shipping a single product feature, you'll over-engineer auth and learn nothing about whether the core AI flow even works. The AI integration (Spring AI + structured JSON output) is the **highest-risk, highest-uncertainty** part of this product — you want to de-risk it early too.

### The recommended order (pragmatic "walking skeleton")

```
Phase 0  Foundation & scaffolding          (structure)
Phase 1  Database + domain model           (structure)
Phase 2  Auth + Security                   (security — the FIRST feature)
Phase 3  Cross-cutting concerns            (security/maintainability)
   ── you now have a secure, empty-but-real app ──
Phase 4  File handling (S3 + Tika)         (feature plumbing)
Phase 5  AI engine (Spring AI)             (de-risk the hard part EARLY)
Phase 6  Core analysis feature            (the product)
Phase 7  Response evaluation feature       (the product)
Phase 8  Caching                           (scalability)
Phase 9  Observability & resilience        (production)
Phase 10 Testing                           (continuous, not last — see note)
Phase 11 Deployment & hardening            (production)
```

> **Rule of thumb:** Build the *skeleton* (auth + one trivial protected endpoint that returns the current user) before any product feature. Then build product features as full vertical slices, each one secured by default. Write tests **alongside** each phase, not in a big batch at the end.

---

## 3. Target System Architecture

### 3.1 High-level (from the product blueprint)

```
            ┌──────────────────────────────────────────────┐
            │                  FRONTEND                      │
            │            Next.js (App Router)                │
            └───────────────────────┬──────────────────────┘
                                     │ HTTPS / JSON / multipart
                                     │ Authorization: Bearer <JWT>
            ┌───────────────────────▼──────────────────────┐
            │                  BACKEND                        │
            │              Spring Boot (this repo)            │
            │                                                 │
            │  Web Layer ─► Security Filter ─► Controllers    │
            │       │                                         │
            │  Service Layer (business logic, transactions)   │
            │       │                                         │
            │  Integration Layer:                             │
            │   • Spring AI (LLM)   • S3 (storage)            │
            │   • Tika (parsing)    • Redis (cache)           │
            │       │                                         │
            │  Persistence Layer (Spring Data JPA)            │
            └───┬───────────────┬───────────────┬────────────┘
                │               │               │
         ┌──────▼─────┐  ┌──────▼─────┐  ┌──────▼──────────┐
         │ PostgreSQL │  │   AWS S3   │  │  OpenAI/Claude  │
         │ (system of │  │ (raw files)│  │   (LLM engine)  │
         │  record)   │  │            │  │                 │
         └────────────┘  └────────────┘  └─────────────────┘
                │
         ┌──────▼─────┐
         │   Redis    │  (cache + rate-limit buckets + refresh-token store)
         └────────────┘
```

### 3.2 Layered architecture (inside the backend)

Strict, one-directional dependency flow. Upper layers depend on lower; never the reverse.

```
┌─────────────────────────────────────────────────────────┐
│ web/        Controllers, DTOs, request validation,       │  ← HTTP only
│             exception handlers. NO business logic.        │
├─────────────────────────────────────────────────────────┤
│ service/    Business logic, orchestration, @Transactional│  ← the brain
│             Talks to repos + integration clients.         │
├─────────────────────────────────────────────────────────┤
│ integration/  S3Client, TikaParser, AiClient, etc.       │  ← external I/O
│ (or client/)  Wrap external systems behind interfaces.    │
├─────────────────────────────────────────────────────────┤
│ repository/ Spring Data JPA interfaces.                  │  ← DB access
├─────────────────────────────────────────────────────────┤
│ domain/     JPA entities, enums. The persistent model.   │  ← data
└─────────────────────────────────────────────────────────┘
   config/   Cross-cutting beans (Security, AI, S3, Cache, OpenAPI)
   security/ JWT provider, filters, UserDetails, OAuth verifier
   common/   Error model, base classes, utilities, constants
```

**Golden rules:**
- Entities (`domain/`) **never** leave the service layer. Controllers speak **DTOs** only.
- Map entity ↔ DTO explicitly (MapStruct or hand-written mappers). No leaking JPA lazy proxies to JSON.
- Integration clients are **interfaces** with concrete impls so you can mock them in tests and swap providers.

---

## 4. Component / Package Structure

Create this package tree under `src/main/java/com/anurag/insightq/insightq_backend/`:

```
insightq_backend/
├── InsightqBackendApplication.java
│
├── config/
│   ├── SecurityConfig.java            # SecurityFilterChain, password encoder, CORS
│   ├── AiConfig.java                  # ChatClient / model beans
│   ├── S3Config.java                  # S3 client bean
│   ├── CacheConfig.java               # Redis cache manager
│   ├── AsyncConfig.java               # thread pools for async scan processing
│   ├── OpenApiConfig.java             # Swagger/OpenAPI docs
│   └── WebConfig.java                 # multipart limits, interceptors
│
├── common/
│   ├── error/
│   │   ├── ApiError.java              # standard error response body
│   │   ├── GlobalExceptionHandler.java  # @RestControllerAdvice
│   │   └── exceptions/               # QuotaExceededException, NotFoundException...
│   ├── constants/
│   └── util/
│
├── security/
│   ├── jwt/
│   │   ├── JwtService.java            # generate/validate access + refresh tokens
│   │   ├── JwtAuthenticationFilter.java
│   │   └── JwtProperties.java         # @ConfigurationProperties
│   ├── oauth/
│   │   └── GoogleTokenVerifier.java   # verify Google ID token via JWKS
│   ├── CustomUserDetails.java
│   └── CustomUserDetailsService.java
│
├── user/                              # feature-sliced (recommended)
│   ├── domain/User.java
│   ├── domain/AuthProvider.java       # enum LOCAL, GOOGLE
│   ├── repository/UserRepository.java
│   ├── service/UserService.java
│   ├── web/UserController.java        # /auth/me
│   └── web/dto/...
│
├── auth/
│   ├── service/AuthService.java       # register/login/oauth/refresh
│   ├── service/RefreshTokenService.java
│   ├── domain/RefreshToken.java       # if DB-backed refresh tokens
│   ├── web/AuthController.java
│   └── web/dto/{RegisterRequest, LoginRequest, AuthResponse, ...}
│
├── resume/
│   ├── domain/Resume.java
│   ├── repository/ResumeRepository.java
│   └── service/ResumeService.java
│
├── analysis/
│   ├── domain/{AnalysisJob, GeneratedQuestion, QuestionType, Difficulty, Seniority}
│   ├── repository/{AnalysisJobRepository, GeneratedQuestionRepository}
│   ├── service/AnalysisService.java   # orchestrates the whole scan pipeline
│   ├── service/QuotaService.java      # atomic scan-quota enforcement
│   ├── web/AnalysisController.java
│   └── web/dto/{ScanResponse, EvaluateRequest, EvaluateResponse, ...}
│
├── ai/
│   ├── AiQuestionGenerator.java       # interface
│   ├── SpringAiQuestionGenerator.java # impl using Spring AI
│   ├── PromptFactory.java             # builds prompts from context
│   └── model/{QuestionSet, InterviewQuestion}  # records for structured output
│
└── storage/
    ├── FileStorageService.java        # interface
    ├── S3FileStorageService.java      # impl
    ├── FileValidator.java             # size, MIME, magic-byte, sanitization
    └── TextExtractionService.java     # Apache Tika wrapper
```

> **Feature-sliced vs layer-sliced:** This tree is *feature-sliced* (group by `user/`, `analysis/`, …, each with its own `domain/service/web`). For a product this size, feature slicing scales better than one giant `controller/` + `service/` folder. Pick one convention and stay consistent.

---

## 5. Data Flow

### 5.1 The core "scan" pipeline (the heart of the product)

```
1. Client → POST /api/v1/analysis/scan  (multipart: resume[, jd], company, role, seniority)
                                          Header: Authorization: Bearer <access JWT>
   │
2. JwtAuthenticationFilter validates token → sets SecurityContext (current user)
   │
3. AnalysisController validates inputs (DTO + file constraints) → calls AnalysisService
   │
4. QuotaService.checkAndReserve(userId)
   │   → atomic: UPDATE users SET scans_used = scans_used + 1
   │            WHERE id = ? AND scans_used < max_scans
   │   → 0 rows updated ⇒ throw QuotaExceededException ⇒ 403
   │
5. FileValidator.validate(resume[, jd])  (size ≤ 5MB, MIME, magic bytes, sanitize)
   │
6. FileStorageService.store(...) → S3 (AES-256), returns s3 keys/URLs
   │   (skip if "Ghost Mode" enabled)
   │
7. TextExtractionService.extract(...) → Apache Tika → raw UTF-8 text
   │   → optional PII redaction before AI
   │
8. Persist Resume + AnalysisJob (status = PROCESSING)
   │
9. AiQuestionGenerator.generate(context) → Spring AI → strict JSON → QuestionSet record
   │   (this is the slow call: 5–30s — see async note)
   │
10. Persist GeneratedQuestion rows; AnalysisJob status = COMPLETED
   │
11. Map → ScanResponse DTO → return 200 (sync) or 202 + poll (async)
```

### 5.2 Sync vs async decision

The LLM call dominates latency (seconds to tens of seconds). Two valid designs:

| Mode | How | When to choose |
|---|---|---|
| **Synchronous** | Client waits for the full response. | Simplest. Fine for MVP if you raise request timeouts and the LLM is fast enough. |
| **Asynchronous** | Return `202 Accepted` + `analysisId` immediately; process on a worker thread/queue; client polls `GET /analysis/{id}` or uses SSE/WebSocket. | Production-grade. Survives slow LLMs, avoids HTTP timeouts, enables retries. |

**Recommendation:** Build **sync first** (Phase 6) to validate the pipeline end-to-end, then **refactor to async** (Phase 9) using `@Async` + a status field, or a proper queue (SQS/RabbitMQ) when scale demands. The DB already has an `AnalysisJob.status` concept to support this.

> Note: the doc's quota rule says increment "when status transitions to PROCESSING." That means you **reserve the quota slot at step 4** (before the AI call). Decide your refund policy: if the AI call fails, do you refund the scan? Recommended: **yes, refund on hard failure** so a user isn't penalized for a server error. Wrap step 4's increment so it can be compensated in the catch block.

---

## 6. Tech Stack & Dependencies

### 6.1 Dependencies to add to `build.gradle`

Your current `build.gradle` only has `spring-boot-starter`. Here's the target dependency set (verify exact versions against your chosen Boot/Spring AI matrix):

```gradle
dependencies {
    // --- Web / Validation ---
    implementation 'org.springframework.boot:spring-boot-starter-web'
    implementation 'org.springframework.boot:spring-boot-starter-validation'

    // --- Persistence ---
    implementation 'org.springframework.boot:spring-boot-starter-data-jpa'
    runtimeOnly   'org.postgresql:postgresql'
    implementation 'org.flywaydb:flyway-core'
    implementation 'org.flywaydb:flyway-database-postgresql'

    // --- Security / Auth ---
    implementation 'org.springframework.boot:spring-boot-starter-security'
    implementation 'org.springframework.boot:spring-boot-starter-oauth2-resource-server' // JWT validation (or use jjwt)
    implementation 'io.jsonwebtoken:jjwt-api:0.12.x'          // if signing your own JWTs
    runtimeOnly   'io.jsonwebtoken:jjwt-impl:0.12.x'
    runtimeOnly   'io.jsonwebtoken:jjwt-jackson:0.12.x'
    implementation 'com.google.api-client:google-api-client:2.x' // Google ID token verify

    // --- Caching / Rate limiting ---
    implementation 'org.springframework.boot:spring-boot-starter-data-redis'
    implementation 'org.springframework.boot:spring-boot-starter-cache'
    implementation 'com.bucket4j:bucket4j-redis:8.x'         // distributed rate limiting

    // --- AI (verify Boot-compat version!) ---
    implementation 'org.springframework.ai:spring-ai-starter-model-openai'   // or -anthropic
    // (managed by the Spring AI BOM — add the BOM to dependencyManagement)

    // --- File parsing / storage ---
    implementation 'org.apache.tika:tika-core:2.9.x'
    implementation 'org.apache.tika:tika-parsers-standard-package:2.9.x'
    implementation platform('software.amazon.awssdk:bom:2.x')
    implementation 'software.amazon.awssdk:s3'

    // --- Mapping / boilerplate reduction ---
    implementation 'org.mapstruct:mapstruct:1.6.x'
    annotationProcessor 'org.mapstruct:mapstruct-processor:1.6.x'
    compileOnly 'org.projectlombok:lombok'
    annotationProcessor 'org.projectlombok:lombok'

    // --- Observability ---
    implementation 'org.springframework.boot:spring-boot-starter-actuator'
    implementation 'io.micrometer:micrometer-registry-prometheus'

    // --- API docs ---
    implementation 'org.springdoc:springdoc-openapi-starter-webmvc-ui:2.x'

    // --- Testing ---
    testImplementation 'org.springframework.boot:spring-boot-starter-test'
    testImplementation 'org.springframework.security:spring-security-test'
    testImplementation 'org.testcontainers:junit-jupiter'
    testImplementation 'org.testcontainers:postgresql'
    testRuntimeOnly 'org.junit.platform:junit-platform-launcher'
}
```

> **Add the Spring AI BOM** to `dependencyManagement {}` so AI artifact versions are managed centrally. Do the same pattern (BOM) for AWS SDK and Testcontainers.

### 6.2 Why each major choice

- **PostgreSQL + JPA/Hibernate** — system of record; relational model fits the schema cleanly.
- **Flyway** — versioned, repeatable DB migrations. **Never** rely on `ddl-auto=update` in production.
- **Redis** — caching layer, distributed rate-limit buckets, and (optionally) refresh-token/blacklist store.
- **Spring AI** — abstracts the LLM, gives you `BeanOutputConverter` for strict JSON→record mapping.
- **Apache Tika** — robust text extraction from PDF/DOCX with one API.
- **AWS SDK v2** — modern, non-blocking-capable S3 client.
- **Bucket4j** — token-bucket rate limiting, Redis-backed so it works across instances.
- **MapStruct + Lombok** — eliminate mapping/boilerplate; keep DTO mapping explicit and fast.
- **Testcontainers** — integration tests against real Postgres/Redis, not H2 fakes.

---

## 7. Configuration & Environments

### 7.1 Use profiles + externalized secrets

- `application.yml` — shared defaults (convert from the current `.properties` to `.yml` for readability with nested config).
- `application-local.yml`, `application-prod.yml` — per-environment overrides.
- **Never commit secrets.** Inject via environment variables (`${OPENAI_API_KEY}`, `${DB_PASSWORD}`, `${JWT_SECRET}`, `${AWS_*}`, `${GOOGLE_CLIENT_ID}`). In production use a secrets manager (AWS Secrets Manager / SSM Parameter Store / Vault).

### 7.2 Example `application.yml` skeleton

```yaml
spring:
  application:
    name: insightq-backend
  datasource:
    url: ${DB_URL:jdbc:postgresql://localhost:5432/insightq}
    username: ${DB_USER:insightq}
    password: ${DB_PASSWORD}
  jpa:
    hibernate:
      ddl-auto: validate        # Flyway owns the schema; Hibernate only validates
    open-in-view: false         # IMPORTANT: disable OSIV to avoid lazy-load leaks
    properties:
      hibernate.jdbc.batch_size: 25
  flyway:
    enabled: true
    locations: classpath:db/migration
  data:
    redis:
      host: ${REDIS_HOST:localhost}
      port: ${REDIS_PORT:6379}
  servlet:
    multipart:
      max-file-size: 5MB
      max-request-size: 12MB    # resume + jd + fields
  ai:
    openai:
      api-key: ${OPENAI_API_KEY}
      chat:
        options:
          model: ${AI_MODEL:gpt-4o-mini}
          temperature: 0.4

app:
  jwt:
    secret: ${JWT_SECRET}
    access-token-ttl: 15m
    refresh-token-ttl: 7d
  oauth:
    google:
      client-id: ${GOOGLE_CLIENT_ID}
  storage:
    s3:
      bucket: ${S3_BUCKET}
      region: ${AWS_REGION:us-east-1}
  quota:
    max-scans-per-account: 2
  ai:
    questions-limit: 5

management:
  endpoints.web.exposure.include: health,info,prometheus,metrics
  endpoint.health.probes.enabled: true
```

> Bind your custom `app.*` config to typed `@ConfigurationProperties` classes (e.g. `JwtProperties`, `StorageProperties`) instead of scattering `@Value` annotations.

---

## 8. Database Schema & Migrations

### 8.1 Use Flyway from day one

Create `src/main/resources/db/migration/V1__init.sql`. Translate the logical schema from the product doc into DDL. Key production refinements over the raw blueprint:

- Use `uuid` PKs with `gen_random_uuid()` (enable `pgcrypto` or use `uuid-ossp`), or generate UUIDs in the app.
- Add `NOT NULL`, `UNIQUE`, and `CHECK` constraints.
- Add **indexes** on every foreign key and on common query predicates.
- Add `created_at`/`updated_at` with DB defaults; consider a JPA `@EntityListeners(AuditingEntityListener.class)`.
- Store enums as `VARCHAR` (with `CHECK` constraints) — easier to evolve than native PG enums.

### 8.2 Reference `V1__init.sql`

```sql
CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE users (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email             VARCHAR(320) NOT NULL UNIQUE,
    password_hash     VARCHAR(100),                       -- NULL for OAuth-only
    auth_provider     VARCHAR(20)  NOT NULL DEFAULT 'LOCAL'
                          CHECK (auth_provider IN ('LOCAL','GOOGLE')),
    oauth_provider_id VARCHAR(255),                       -- Google subject id
    role              VARCHAR(20)  NOT NULL DEFAULT 'USER',
    scans_used        INT          NOT NULL DEFAULT 0 CHECK (scans_used >= 0),
    max_scans         INT          NOT NULL DEFAULT 2,
    created_at        TIMESTAMPTZ  NOT NULL DEFAULT now(),
    last_login_at     TIMESTAMPTZ,
    CONSTRAINT scans_within_limit CHECK (scans_used <= max_scans)
);
CREATE UNIQUE INDEX idx_users_oauth ON users(oauth_provider_id)
    WHERE oauth_provider_id IS NOT NULL;

CREATE TABLE resumes (
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id        UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    file_name      VARCHAR(255) NOT NULL,
    s3_url         VARCHAR(1024),
    extracted_text TEXT,
    uploaded_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_resumes_user ON resumes(user_id);

CREATE TABLE analysis_jobs (
    id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    resume_id          UUID NOT NULL REFERENCES resumes(id) ON DELETE CASCADE,
    user_id            UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE, -- denormalized for ownership checks
    target_company     VARCHAR(255) NOT NULL,
    target_role        VARCHAR(255) NOT NULL,
    experience_level   VARCHAR(20)  NOT NULL
                           CHECK (experience_level IN ('JUNIOR','MID','SENIOR','LEAD')),
    status             VARCHAR(20)  NOT NULL DEFAULT 'PENDING'
                           CHECK (status IN ('PENDING','PROCESSING','COMPLETED','FAILED')),
    resume_summary     TEXT,
    jd_file_name       VARCHAR(255),
    jd_s3_url          VARCHAR(1024),
    jd_extracted_text  TEXT,
    created_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
    completed_at       TIMESTAMPTZ
);
CREATE INDEX idx_jobs_resume ON analysis_jobs(resume_id);
CREATE INDEX idx_jobs_user   ON analysis_jobs(user_id);

CREATE TABLE generated_questions (
    id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    job_id             UUID NOT NULL REFERENCES analysis_jobs(id) ON DELETE CASCADE,
    question_text      TEXT NOT NULL,
    target_skill       VARCHAR(255),
    question_type      VARCHAR(20) NOT NULL
                           CHECK (question_type IN ('BEHAVIORAL','TECHNICAL','ARCHITECTURAL')),
    expected_direction TEXT,
    difficulty         VARCHAR(20) NOT NULL
                           CHECK (difficulty IN ('EASY','MEDIUM','HARD'))
);
CREATE INDEX idx_questions_job ON generated_questions(job_id);

-- Optional: persisted response evaluations (for the feedback endpoint)
CREATE TABLE question_evaluations (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    question_id         UUID NOT NULL REFERENCES generated_questions(id) ON DELETE CASCADE,
    user_response_text  TEXT,
    audio_duration_sec  INT,
    feedback_score      NUMERIC(5,2),
    strengths           JSONB,
    gaps                JSONB,
    better_phrasing     TEXT,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_eval_question ON question_evaluations(question_id);
```

> **Refresh tokens:** if you store them in the DB (recommended for revocation), add a `refresh_tokens` table (`id, user_id, token_hash, expires_at, revoked`). Or store them in Redis with a TTL. Decide in Phase 2.

### 8.3 Migration discipline

- One change = one new `V{n}__description.sql` file. **Never edit an applied migration.**
- `ddl-auto: validate` in all environments — Hibernate validates the entities match the Flyway-built schema and fails fast on drift.

---

## 9. API Design Contract

The product doc (Section 6) defines the external contract — follow it exactly. Backend-specific design rules:

### 9.1 Conventions

- Base path: `/api/v1`. Version in the path so you can evolve without breaking clients.
- **DTOs in, DTOs out.** Use Java `record`s for request/response bodies. Validate with `jakarta.validation` annotations (`@Email`, `@NotBlank`, `@Size`).
- Consistent error envelope (see [12.6](#126-global-error-handling)).
- Pagination for any list endpoint (dashboard history): `?page=&size=` returning a `Page`-shaped response.
- Idempotency: consider an `Idempotency-Key` header on `POST /scan` so retries don't double-charge a scan.

### 9.2 Endpoint inventory & build phase mapping

| Method | Path | Auth | Phase |
|---|---|---|---|
| `POST` | `/api/v1/auth/register` | Public | 2 |
| `POST` | `/api/v1/auth/login` | Public | 2 |
| `POST` | `/api/v1/auth/oauth/google` | Public | 2 |
| `POST` | `/api/v1/auth/refresh` | Public (refresh token) | 2 |
| `GET`  | `/api/v1/auth/me` | Bearer | 2 |
| `POST` | `/api/v1/analysis/scan` | Bearer | 6 |
| `GET`  | `/api/v1/analysis/{id}` | Bearer (owner) | 6 |
| `GET`  | `/api/v1/analysis` (history, paged) | Bearer | 6 |
| `POST` | `/api/v1/analysis/{id}/responses/evaluate` | Bearer (owner) | 7 |

> **Ownership authorization:** every `{id}` lookup must verify the resource belongs to the authenticated user (or return 404, not 403, to avoid leaking existence). Centralize this check.

---

## 10. Caching Strategy

Caching is for **scalability and cost control** (LLM calls are slow + expensive). Apply it in [Phase 8](#phase-8-caching), backed by Redis (so it's shared across instances).

### 10.1 What to cache (and why)

| Data | Store | TTL | Key | Rationale |
|---|---|---|---|---|
| **Current user / auth lookups** | Redis (`@Cacheable`) | 5–15 min | `user::{id}` | `/auth/me` and the JWT filter hit the user row on every request. |
| **Company context** (scale, tech stack, values used in prompts) | Redis | hours/days | `company::{name}` | Static-ish reference data injected into prompts. |
| **AI question results** | Redis or DB | until invalidated | hash of `(resumeTextHash, company, role, seniority, jdTextHash)` | Identical inputs → identical expensive LLM output. Huge cost saver. |
| **Rate-limit buckets** | Redis (Bucket4j) | rolling window | `rl::{userId}::{endpoint}` | Distributed throttling. |
| **Refresh-token validity / blacklist** | Redis | token TTL | `rt::{jti}` | Fast revocation checks. |
| **Public SEO content** (question repositories) | CDN + app cache | hours | route-based | Serve programmatic pages cheaply. |

### 10.2 Patterns & rules

- Use Spring Cache abstraction (`@Cacheable`, `@CacheEvict`) over a `RedisCacheManager` configured per-cache TTLs in `CacheConfig`.
- **Cache-aside** for reads; **evict on write** (e.g., evict `user::{id}` when `scans_used` changes).
- **Never cache** quota *enforcement* — the increment must hit the DB atomically. You may cache the user's *display* quota, but the gate at step 4 is always a DB conditional update.
- Set a `null`-value policy / short negative-cache TTL to avoid cache stampedes on misses.
- Serialize cache values as JSON (configure `GenericJackson2JsonRedisSerializer`) — don't use Java serialization.

---

## 11. The Phased Build Plan

Each phase below is a self-contained, shippable increment. Format:
**Goal · Why · Build · Steps · Done-when.**

---

### Phase 0 — Foundation & Scaffolding

**Goal:** A clean, runnable skeleton with the right dependencies, config, and package structure.

**Why:** Everything else sits on this. Getting the dependency matrix and config right now prevents pain later.

**Build / Steps:**
1. Resolve the **Spring Boot ↔ Spring AI** compatibility decision (Section 1). Pin versions in `build.gradle`.
2. Add dependencies from [6.1](#61-dependencies-to-add-to-buildgradle) — but **only the ones you need per phase** is also fine; at minimum add web, validation, JPA, Postgres, Flyway, Lombok, actuator, springdoc now.
3. Convert `application.properties` → `application.yml`; add profiles (`local`, `prod`).
4. Create the full package tree from [Section 4](#4-component--package-structure) (empty packages with a `package-info.java` or a placeholder is fine).
5. Add `docker-compose.yml` for local Postgres + Redis (and optionally LocalStack for S3).
6. Wire `springdoc-openapi` so `/swagger-ui.html` works.
7. Add a `.env.example` documenting every required env var.

**Done when:** `./gradlew bootRun` starts, connects to a local Postgres (via compose), Flyway runs an empty/baseline migration, and `/actuator/health` returns `UP`.

---

### Phase 1 — Database & Domain Model

**Goal:** Persistent model + migrations for all core tables.

**Why:** The domain is the foundation of every feature; the `User` entity is the root everything hangs off.

**Build:**
- `V1__init.sql` (from [8.2](#82-reference-v1__initsql)).
- JPA entities: `User`, `Resume`, `AnalysisJob`, `GeneratedQuestion`, (`QuestionEvaluation`), enums (`AuthProvider`, `Seniority`, `QuestionType`, `Difficulty`, `JobStatus`, `Role`).
- Repositories: `UserRepository`, `ResumeRepository`, `AnalysisJobRepository`, `GeneratedQuestionRepository`.
- Enable JPA auditing (`@CreatedDate`, `@LastModifiedDate`).

**Steps:**
1. Write the migration; run it; inspect the schema.
2. Model entities to **match** the schema; set `ddl-auto: validate`.
3. Add finder methods you'll need (`findByEmail`, `existsByEmail`, `findByOauthProviderId`).
4. Write a repository slice test (`@DataJpaTest` + Testcontainers Postgres) proving CRUD works.

**Done when:** App boots with `validate` (entities ⇄ schema match) and repository tests pass against real Postgres.

---

### Phase 2 — Authentication & Security (the FIRST real feature)

**Goal:** Working register/login/Google-OAuth/refresh + JWT-protected endpoints + `/auth/me`.

**Why:** Per [Section 2](#2-the-big-question-features-first-or-securitystructure-first), this must exist before any product feature so everything is secure by default.

**Build:**
- `SecurityConfig` — stateless `SecurityFilterChain`, `BCryptPasswordEncoder`, CORS, public vs protected route matchers, `JwtAuthenticationFilter` registration.
- `JwtService` (sign/validate access + refresh), `JwtProperties`.
- `JwtAuthenticationFilter`, `CustomUserDetails(Service)`.
- `GoogleTokenVerifier` (verify ID token against Google JWKS, extract email + subject).
- `AuthService` (register, login, oauthGoogle, refresh), `RefreshTokenService`.
- `AuthController`, `UserController` (`/auth/me`), DTOs + bean validation.

**Steps:**
1. Configure stateless security; deny-by-default, allow only `/auth/**`, `/actuator/health`, swagger.
2. Implement password hashing (BCrypt) + password-strength validation on register.
3. Implement JWT issue/verify; short access TTL, rotating refresh tokens (store hashes in DB or Redis for revocation).
4. Implement the JWT filter → populate `SecurityContext`.
5. Implement Google OAuth exchange (verify ID token, link-or-create user).
6. Implement `/auth/me` returning `scansUsed`/`scansRemaining`.
7. Add rate limiting on `/auth/login` (brute-force protection) — can be a stub now, real in Phase 9.
8. Tests: register→login→access-protected happy path; expired/invalid token; OAuth new-vs-existing user.

**Done when:** You can register, log in, call a protected `/auth/me` with the returned token, refresh the token, and sign in with a (mocked) Google token — all covered by tests.

---

### Phase 3 — Cross-Cutting Concerns

**Goal:** Uniform error handling, validation, request/response logging, and API docs across all endpoints.

**Why:** Establish these once so every future controller inherits consistent behavior.

**Build:**
- `ApiError` + `GlobalExceptionHandler` (`@RestControllerAdvice`) mapping exceptions → consistent JSON + correct status codes.
- Custom exceptions: `QuotaExceededException`, `ResourceNotFoundException`, `FileValidationException`, `AiGenerationException`, `AuthException`.
- Bean Validation wired with friendly field-error responses.
- Request correlation ID (MDC filter) for traceable logs.
- `OpenApiConfig` with security scheme so Swagger sends the Bearer token.

**Steps:**
1. Define the error envelope ([12.6](#126-global-error-handling)).
2. Map each exception type to a status + code.
3. Add a `OncePerRequestFilter` that sets a `traceId` into MDC and the response header.
4. Verify validation errors and 401/403/404/409/422 all return the same shape.

**Done when:** Hitting any endpoint with bad input/auth returns a consistent, documented error body, and Swagger UI can authorize with a JWT.

---

### Phase 4 — File Handling (Storage, Extraction, Validation)

**Goal:** Safely accept, validate, store, and extract text from resume/JD files.

**Why:** This is the input plumbing the scan pipeline depends on. Also a major security surface (uploads).

**Build:**
- `FileValidator` — size ≤ 5MB, allow-list MIME (`application/pdf`, DOCX), **magic-byte** check (don't trust the client's Content-Type), reject macros/embedded executables (PDF sanitization).
- `S3Config` + `S3FileStorageService` — upload with **AES-256 SSE**, return key; generate **pre-signed GET URLs** with short TTL. Support a "skip-store" path for Ghost Mode.
- `TextExtractionService` — Apache Tika wrapper extracting UTF-8 text from a stream.
- (Optional) `PiiRedactionService` — regex/NLP redaction of emails/phones/addresses before AI.

**Steps:**
1. Implement and unit-test the validator with good + malicious sample files.
2. Implement S3 service; test against LocalStack/MinIO via Testcontainers.
3. Implement Tika extraction; test on sample PDF + DOCX.
4. Add the Ghost Mode flag plumbed through the request → storage decision.

**Done when:** You can upload a sample resume in a test, it's validated, stored encrypted in (mock) S3, and its text is extracted correctly.

---

### Phase 5 — AI Engine (de-risk the hardest part early)

**Goal:** Given context (resume text, company, role, seniority, optional JD), get a strictly-typed `QuestionSet` back from the LLM.

**Why:** This is the **highest-uncertainty** component (prompt quality, JSON conformance, provider quirks, cost/latency). Prove it works in isolation before wiring the full feature.

**Build:**
- `ai/model/QuestionSet`, `InterviewQuestion` records (structured output target).
- `PromptFactory` — builds system+user prompts from the template in product doc Section 7 (with/without JD branch).
- `AiQuestionGenerator` interface + `SpringAiQuestionGenerator` impl using `ChatClient` + `BeanOutputConverter<QuestionSet>` for strict JSON.
- `AiConfig` — model/client beans, timeouts, retry/backoff.

**Steps:**
1. Wire the Spring AI client with your provider key.
2. Implement structured output; force JSON; map to records.
3. Build a tiny throwaway test/CLI to call it with a real sample resume and eyeball quality.
4. Add resilience: timeout, retry with backoff, and a clear `AiGenerationException` on failure/malformed JSON.
5. Add a `questionsLimit` config and seniority-aware difficulty.

**Done when:** A test (can be `@Disabled` in CI, run manually with a key, or use a recorded/mock response in CI) produces a valid `QuestionSet` for a sample input.

> Cost/CI tip: in automated tests, mock the `ChatClient`/`AiQuestionGenerator` so CI doesn't call (and pay for) the real LLM. Keep one manual/integration test for real-call sanity checks.

---

### Phase 6 — Core Analysis Feature (the product)

**Goal:** `POST /analysis/scan` end-to-end (synchronous), plus `GET /analysis/{id}` and history.

**Why:** This composes Phases 2,4,5 into the actual product value.

**Build:**
- `QuotaService` — atomic check-and-reserve (conditional UPDATE), with refund-on-failure.
- `AnalysisService` — orchestrates the [5.1 pipeline](#51-the-core-scan-pipeline-the-heart-of-the-product): quota → validate → store → extract → persist job → AI → persist questions → map response.
- `AnalysisController` — `scan`, `getById` (ownership-checked), `list` (paged history).
- DTOs: `ScanResponse`, `AnalysisSummaryDto`, `QuestionDto`, etc. + MapStruct mappers.

**Steps:**
1. Implement `QuotaService` with the atomic conditional update; unit-test the race (two concurrent scans → only allowed count succeeds).
2. Implement the orchestration as a clear, transactional flow; persist the job before the AI call (status `PROCESSING`), update to `COMPLETED`/`FAILED` after.
3. Implement ownership check on `getById`.
4. Implement paged history for the dashboard.
5. Integration test the full happy path (mock AI + mock S3, real DB).

**Done when:** An authenticated user can scan a resume and receive the contract-shaped `ScanResponse`; quota decrements; a 3rd scan returns 403; results are retrievable and owner-scoped.

---

### Phase 7 — Response Evaluation Feature

**Goal:** `POST /analysis/{id}/responses/evaluate` — score a user's answer to a generated question.

**Why:** Completes the feedback loop (Scorecard UI).

**Build:**
- Prompt + structured output records for evaluation (`feedbackScore`, `strengths[]`, `gaps[]`, `betterPhrasingAlternative`).
- `EvaluationService` (reuses the AI engine pattern), persist to `question_evaluations`.
- Controller endpoint + DTOs + ownership check.

**Steps:**
1. Define the evaluation prompt and output schema.
2. Implement service + persistence.
3. Test happy path + invalid `questionId` (must belong to the job/user).

**Done when:** Submitting a response returns the contract-shaped feedback and it's persisted.

---

### Phase 8 — Caching

**Goal:** Add Redis-backed caching per [Section 10](#10-caching-strategy).

**Why:** Cut LLM cost/latency and DB load; required for scale.

**Build:** `CacheConfig` (per-cache TTLs, JSON serializer), `@Cacheable`/`@CacheEvict` on user lookups, company context, and (keyed by input hash) AI results.

**Steps:**
1. Configure `RedisCacheManager` with named caches + TTLs.
2. Cache user lookups; evict on quota change.
3. Cache AI results by a deterministic hash of inputs; verify identical inputs skip the LLM.
4. Load-test to confirm hit rates.

**Done when:** Repeated identical scans/auth lookups are served from cache (verify via metrics/logs), and writes correctly evict.

---

### Phase 9 — Observability, Resilience & Async

**Goal:** Production behavior under load and failure; convert the scan to async if needed.

**Build:**
- **Rate limiting** (Bucket4j + Redis) on `/auth/login`, `/analysis/scan`, evaluate.
- **Resilience**: timeouts, retries w/ backoff, and circuit breaker around S3 + LLM calls.
- **Observability**: Micrometer metrics (scan latency, AI latency, quota rejections, cache hit ratio), structured JSON logging with `traceId`, actuator health/readiness probes (DB, Redis, S3, AI provider).
- **Async scan** (optional but recommended): `@Async` worker or queue; `POST /scan` → `202` + poll `GET /analysis/{id}` using `status`.

**Steps:**
1. Add rate-limit filter/interceptor.
2. Wrap external calls with resilience + sensible timeouts.
3. Expose Prometheus metrics; add custom counters/timers.
4. (If async) move AI processing off the request thread; ensure quota refund on async failure.

**Done when:** Metrics are visible, external failures degrade gracefully (no thread exhaustion), and rate limits return `429`.

---

### Phase 10 — Testing (do this continuously, summarized here)

**Goal:** Confidence to ship and refactor.

**Layers:**
- **Unit** — services, validators, JWT, quota logic, mappers (mock collaborators).
- **Slice** — `@DataJpaTest` (repos), `@WebMvcTest` (controllers + security).
- **Integration** — `@SpringBootTest` + **Testcontainers** (Postgres + Redis), mocked AI/S3.
- **Security** — unauthorized/forbidden/ownership-leak tests; expired tokens.
- **Contract** — assert responses match the API contract shapes.

**Done when:** Critical paths (auth, scan, quota, evaluate) are covered; CI runs the suite without real LLM/S3 cost.

> Write tests **in each phase**, not here. This phase is just the consolidated standard.

---

### Phase 11 — Deployment & Production Hardening

**Goal:** Ship it safely and repeatably.

**Build / Steps:**
1. **Containerize** — multi-stage `Dockerfile` (build with Gradle, run on a slim JRE/distroless). Non-root user.
2. **Config** — all secrets via env/secrets manager; `prod` profile; connection pool (HikariCP) sizing.
3. **DB** — managed Postgres (RDS), automated backups, Flyway runs on deploy.
4. **CI/CD** — build → test → image → deploy pipeline; run migrations as a gated step.
5. **Networking/Security** — HTTPS/TLS termination, strict CORS allow-list (your frontend origin), security headers, request size limits, hide stack traces in prod errors.
6. **Scaling** — stateless app (sessions in JWT/Redis) → run N replicas behind a load balancer; autoscale on CPU/latency.
7. **Ops** — centralized logs, alerting on error rate/latency/quota-abuse, dashboards for AI cost.
8. **Data lifecycle** — S3 lifecycle rules, PII retention policy, Ghost Mode honored end-to-end, GDPR delete-my-data path.

**Done when:** A tagged commit deploys via CI to a reproducible, monitored, autoscaling environment with zero secrets in the repo.

---

## 12. Reference Implementation Code

> Patterns for the trickiest pieces. Adapt names/versions to your stack. **You implement; these are blueprints.**

### 12.1 Atomic quota enforcement (race-safe)

The quota gate must be a single atomic DB operation — not read-then-write (which races under concurrency).

```java
// UserRepository.java
@Modifying
@Query("""
    UPDATE User u
       SET u.scansUsed = u.scansUsed + 1
     WHERE u.id = :userId
       AND u.scansUsed < u.maxScans
""")
int reserveScan(@Param("userId") UUID userId);

@Modifying
@Query("UPDATE User u SET u.scansUsed = u.scansUsed - 1 " +
       "WHERE u.id = :userId AND u.scansUsed > 0")
int refundScan(@Param("userId") UUID userId);
```

```java
// QuotaService.java
@Service
@RequiredArgsConstructor
public class QuotaService {
    private final UserRepository userRepository;

    @Transactional
    public void reserveScanOrThrow(UUID userId) {
        int updated = userRepository.reserveScan(userId);
        if (updated == 0) {
            throw new QuotaExceededException(
                "Analysis limit reached. Each account is limited to 2 scans.");
        }
    }

    @Transactional
    public void refund(UUID userId) {
        userRepository.refundScan(userId);
    }
}
```

### 12.2 Scan orchestration (with quota refund on failure)

```java
// AnalysisService.java
@Service
@RequiredArgsConstructor
public class AnalysisService {
    private final QuotaService quota;
    private final FileValidator validator;
    private final FileStorageService storage;
    private final TextExtractionService extractor;
    private final AiQuestionGenerator ai;
    private final ResumeRepository resumes;
    private final AnalysisJobRepository jobs;
    private final GeneratedQuestionRepository questions;
    private final AnalysisMapper mapper;

    public ScanResponse scan(UUID userId, ScanCommand cmd) {
        quota.reserveScanOrThrow(userId);          // 1. reserve slot (atomic)
        try {
            validator.validate(cmd.resume());      // 2. validate
            cmd.jd().ifPresent(validator::validate);

            String resumeText = extractor.extract(cmd.resume());
            var stored = cmd.ghostMode()           // 3. store (unless ghost mode)
                ? StoredFile.none()
                : storage.store(userId, cmd.resume());

            Resume resume = resumes.save(/* build from cmd + stored + text */);
            AnalysisJob job = jobs.save(/* status = PROCESSING */);

            QuestionSet result = ai.generate(/* context from texts + cmd */); // 4. AI

            // 5. persist questions, mark COMPLETED
            questions.saveAll(mapper.toEntities(result.questions(), job));
            job.complete(result.resumeAnalysisSummary());
            return mapper.toScanResponse(job, result);
        } catch (RuntimeException ex) {
            quota.refund(userId);                  // compensate on hard failure
            throw ex;
        }
    }
}
```

### 12.3 Stateless security filter chain (shape)

```java
@Configuration
@EnableMethodSecurity
@RequiredArgsConstructor
public class SecurityConfig {
    private final JwtAuthenticationFilter jwtFilter;

    @Bean
    SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        http
          .csrf(csrf -> csrf.disable())                    // stateless API, JWT not cookies
          .cors(Customizer.withDefaults())
          .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
          .authorizeHttpRequests(reg -> reg
              .requestMatchers("/api/v1/auth/**", "/actuator/health",
                               "/v3/api-docs/**", "/swagger-ui/**").permitAll()
              .anyRequest().authenticated())
          .exceptionHandling(e -> e
              .authenticationEntryPoint(/* 401 JSON */)
              .accessDeniedHandler(/* 403 JSON */))
          .addFilterBefore(jwtFilter, UsernamePasswordAuthenticationFilter.class);
        return http.build();
    }

    @Bean PasswordEncoder passwordEncoder() { return new BCryptPasswordEncoder(); }
}
```

### 12.4 JWT service (sign/validate)

```java
@Service
@RequiredArgsConstructor
public class JwtService {
    private final JwtProperties props;     // secret + TTLs from config

    public String issueAccessToken(User user) {
        Instant now = Instant.now();
        return Jwts.builder()
            .subject(user.getId().toString())
            .claim("email", user.getEmail())
            .claim("role", user.getRole().name())
            .issuedAt(Date.from(now))
            .expiration(Date.from(now.plus(props.accessTokenTtl())))
            .signWith(signingKey())
            .compact();
    }

    public Jws<Claims> parse(String token) {           // throws on invalid/expired
        return Jwts.parser().verifyWith(signingKey()).build().parseSignedClaims(token);
    }

    private SecretKey signingKey() {
        return Keys.hmacShaKeyFor(props.secret().getBytes(StandardCharsets.UTF_8));
    }
}
```

### 12.5 Spring AI structured output

```java
@Service
@RequiredArgsConstructor
public class SpringAiQuestionGenerator implements AiQuestionGenerator {
    private final ChatClient chatClient;          // configured in AiConfig
    private final PromptFactory promptFactory;

    @Override
    public QuestionSet generate(AnalysisContext ctx) {
        var converter = new BeanOutputConverter<>(QuestionSet.class);
        String prompt = promptFactory.build(ctx, converter.getFormat());
        try {
            String json = chatClient.prompt()
                .user(prompt)
                .call()
                .content();
            return converter.convert(json);
        } catch (Exception e) {
            throw new AiGenerationException("LLM failed or returned malformed JSON", e);
        }
    }
}
```

### 12.6 Global error handling

```java
public record ApiError(
    String code, String message, int status,
    String traceId, Instant timestamp,
    List<FieldErr> fieldErrors) {
    public record FieldErr(String field, String message) {}
}

@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(QuotaExceededException.class)
    ResponseEntity<ApiError> quota(QuotaExceededException ex) {
        return build(HttpStatus.FORBIDDEN, "QUOTA_EXCEEDED", ex.getMessage());
    }

    @ExceptionHandler(ResourceNotFoundException.class)
    ResponseEntity<ApiError> notFound(ResourceNotFoundException ex) {
        return build(HttpStatus.NOT_FOUND, "NOT_FOUND", ex.getMessage());
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    ResponseEntity<ApiError> validation(MethodArgumentNotValidException ex) {
        // map field errors → ApiError.fieldErrors, status 422
        ...
    }

    @ExceptionHandler(Exception.class)              // last resort — never leak stack traces
    ResponseEntity<ApiError> generic(Exception ex) {
        // log full error with traceId; return generic 500 body
        return build(HttpStatus.INTERNAL_SERVER_ERROR, "INTERNAL", "Something went wrong");
    }
}
```

### 12.7 File validation (defense in depth)

```java
@Component
public class FileValidator {
    private static final Set<String> ALLOWED = Set.of(
        "application/pdf",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document");
    private static final long MAX = 5 * 1024 * 1024;
    private final Tika tika = new Tika();

    public void validate(MultipartFile file) {
        if (file.isEmpty() || file.getSize() > MAX)
            throw new FileValidationException("File missing or exceeds 5MB");
        try {
            String detected = tika.detect(file.getInputStream()); // magic bytes, not header
            if (!ALLOWED.contains(detected))
                throw new FileValidationException("Unsupported file type: " + detected);
            // additional: reject PDFs with embedded JS/launch actions (PDFBox inspection)
        } catch (IOException e) {
            throw new FileValidationException("Unable to read file", e);
        }
    }
}
```

---

## 13. Scalability, Maintainability & Production Hardening

**Scalability**
- **Stateless app** → horizontal scale behind a load balancer; keep all session state in JWT/Redis.
- **Async + queue** for the LLM step so request threads aren't blocked; back-pressure via the queue.
- **Connection pooling** (HikariCP) tuned to DB capacity; don't open a thread-per-LLM-call without bounds.
- **Cache aggressively** (Section 10) to cut LLM cost and DB load.
- **DB**: indexes on all FKs/predicates; read replicas later if read-heavy; paginate everything.

**Maintainability**
- Strict layering + feature slicing; entities never cross the service boundary.
- Typed `@ConfigurationProperties` over scattered `@Value`.
- Interfaces for all external integrations (AI, storage) → swappable + testable.
- One consistent error envelope; one consistent DTO mapping approach (MapStruct).
- Flyway-only schema changes; `ddl-auto: validate`.
- High-value tests with Testcontainers; mock paid externals in CI.

**Security (production)**
- Short-TTL access tokens + rotating refresh tokens with server-side revocation.
- Verify Google ID tokens against JWKS; never trust client claims.
- BCrypt passwords; login rate limiting; password complexity.
- Strict CORS allow-list; security headers; HTTPS only.
- Upload defense in depth: size, MIME-by-magic-bytes, PDF sanitization, optional PII redaction.
- S3 SSE (AES-256) + short-lived pre-signed URLs; never public buckets.
- Ghost Mode and data-deletion paths honored end-to-end.
- Quota enforced **only** server-side, atomically.

**Cost control (AI-specific)**
- Cache identical generations; cap `questionsLimit`; pick cost-appropriate models; set max-tokens; monitor spend with metrics + alerts.

---

## 14. Master Checklist

**Foundation**
- [ ] Spring Boot ↔ Spring AI version compatibility resolved and pinned
- [ ] Dependencies added; `application.yml` + profiles; `.env.example`
- [ ] Package structure created; `docker-compose` (Postgres + Redis) up
- [ ] Actuator health green; Swagger UI reachable

**Database & Domain**
- [ ] Flyway `V1__init.sql` applied; `ddl-auto: validate`
- [ ] Entities + enums + repositories; JPA auditing
- [ ] Repository tests (Testcontainers) green

**Auth & Security**
- [ ] Stateless `SecurityConfig`; deny-by-default
- [ ] Register / login (BCrypt) / refresh (rotating) / `/auth/me`
- [ ] Google OAuth ID-token verification + link-or-create
- [ ] JWT filter + `UserDetails`; auth tests green

**Cross-cutting**
- [ ] Global error handler + error envelope; custom exceptions
- [ ] Validation; correlation/trace IDs; OpenAPI security scheme

**File handling**
- [ ] Validator (size/MIME-magic/sanitization)
- [ ] S3 storage (SSE + pre-signed URLs) + Ghost Mode
- [ ] Tika extraction; optional PII redaction

**AI engine**
- [ ] Structured `QuestionSet` output; `PromptFactory`
- [ ] Timeouts/retries; `AiGenerationException`; CI mocks the LLM

**Core features**
- [ ] Atomic quota reserve/refund + concurrency test
- [ ] `POST /analysis/scan` end-to-end; ownership-checked `GET`; paged history
- [ ] `POST /analysis/{id}/responses/evaluate`

**Scale & prod**
- [ ] Redis caching (user, company, AI-by-input-hash) + eviction
- [ ] Rate limiting; resilience (timeouts/retry/circuit breaker)
- [ ] Metrics/logging/probes; (optional) async scan
- [ ] Dockerized; CI/CD; secrets externalized; HTTPS + strict CORS
- [ ] Backups; data lifecycle/retention; alerting

---

### Suggested first three days

1. **Day 1:** Phase 0 + Phase 1 (skeleton boots, DB migrated, repos tested).
2. **Day 2:** Phase 2 (auth working end-to-end) + Phase 3 (error/validation).
3. **Day 3:** Phase 5 spike (prove the LLM returns valid structured JSON) — de-risk early — then start Phase 4.

After that you have a secure skeleton + a proven AI core, and Phase 6 simply composes them into the product.
