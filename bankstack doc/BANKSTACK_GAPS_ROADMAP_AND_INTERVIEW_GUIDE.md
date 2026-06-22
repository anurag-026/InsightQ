# BankStack Gaps, Roadmap, and Interview Guide

> **Companion to** [`BANKSTACK_COMPLETE_GUIDE.md`](BANKSTACK_COMPLETE_GUIDE.md)
>
> This document covers what the Complete Guide only briefly mentions: missing production-critical components, how to implement them, architectural drawbacks, difficulties, trade-offs, future evolution, and a structured SWE interview question bank.

---

## Table of Contents

0. [How to Use This Document](#0-how-to-use-this-document)
1. [Gap Inventory — What Should Definitely Be There](#1-gap-inventory--what-should-definitely-be-there)
2. [P0 Gaps — Implementation Blueprints](#2-p0-gaps--implementation-blueprints)
3. [P1/P2 Gaps — Implementation Notes](#3-p1p2-gaps--implementation-notes)
4. [Drawbacks of the Current Architecture](#4-drawbacks-of-the-current-architecture)
5. [Implementation Difficulties](#5-implementation-difficulties)
6. [Trade-Offs — Decision Matrix](#6-trade-offs--decision-matrix)
7. [Future Prospects and Evolution Paths](#7-future-prospects-and-evolution-paths)
8. [SWE Interview Question Bank](#8-swe-interview-question-bank)

---

## 0. How to Use This Document

| Document | Purpose |
|----------|---------|
| **BANKSTACK_COMPLETE_GUIDE.md** | What exists today — architecture, services, APIs, data models |
| **This document** | What is missing, why it matters, how to build it, risks, trade-offs, interview prep |

### Priority legend

| Priority | Meaning |
|----------|---------|
| **P0** | Production blocker or serious regulatory/security risk |
| **P1** | Important for reliability, operability, or product completeness |
| **P2** | Nice-to-have; improves scale, DX, or long-term maintainability |

---

## 1. Gap Inventory — What Should Definitely Be There

The Complete Guide lists known gaps in Section 11.8. This section expands each category with **why it should exist**, **risk if omitted**, and **priority**.

### 1.1 User-facing layer

| Gap | Why it should exist | Risk if omitted | Priority |
|-----|---------------------|-----------------|----------|
| SPA frontend (Auth0 PKCE) | Customers cannot self-serve; use cases in `UseCases/SecurityUseCase.txt` assume a digital channel | No demoable product; cannot validate end-to-end UX | P0 |
| Mobile client | Modern banks expect mobile-first access | Market gap only for learning project | P2 |
| BFF (Backend-for-Frontend) | SPA should not know 4+ service URLs and token scopes | Tight coupling, CORS pain, poor DX | P1 |
| API Gateway | Single entry point, routing, rate limiting, TLS termination | Clients must manage multiple origins | P1 |

### 1.2 Platform and DevOps

| Gap | Why it should exist | Risk if omitted | Priority |
|-----|---------------------|-----------------|----------|
| `docker-compose.yml` | One-command local stack (Postgres, Kafka, all services) | High onboarding friction; "works on my machine" | P0 |
| CI/CD (GitHub Actions) | Automated build, test, deploy per polyrepo | Manual errors, no regression gate | P0 |
| Kubernetes / Terraform | Production deployment, scaling, secrets | Cannot run at scale in cloud | P1 |
| Secrets manager (Vault, AWS SM) | M2M client secrets in `PaymentOrchestrator/application.yml` are placeholders | Credential leakage, rotation failure | P0 |
| Unified bootstrap script | 14 repos + `mvn install` on commons | New developers lose hours on setup | P1 |
| Parent BOM / version alignment | Spring Boot 3.2.5–3.4.10 drift across services | Dependency conflicts, security patch gaps | P1 |

### 1.3 Data and persistence

| Gap | Why it should exist | Risk if omitted | Priority |
|-----|---------------------|-----------------|----------|
| Flyway / Liquibase migrations | Hibernate `ddl-auto: update` is unsafe in production | Schema drift, failed deploys, data loss | P0 |
| Migration coordination across 9 DBs | Each service owns schema independently | Breaking changes across service boundaries | P1 |
| Backup / restore runbooks | Financial data requires RPO/RTO | Data loss in incident | P1 |
| Read replicas | Hot read paths (balance, transaction list) | DB bottleneck at scale | P2 |

### 1.4 Payments and settlement

| Gap | Why it should exist | Risk if omitted | Priority |
|-----|---------------------|-----------------|----------|
| Real PAIN.001 generation | `Pain001Builder` only returns a filename stub | Settlement is fake; no rail integration | P0 |
| Real Central1 upload | `Central1Client.upload()` returns `CENTRAL1-{timestamp}` | Cannot process real bill payments | P0 |
| PAIN.002 XML parsing | Mock controller exists; production parser needed | Cannot reconcile payment status | P0 |
| Time-based batch cutoff | Use case says 4 PM cutoff; code uses `batch.threshold: 1` | Wrong batching behavior in production | P1 |
| Reconciliation service | Compare ledger vs. settlement files | Financial discrepancies undetected | P1 |

### 1.5 EFT (Electronic Funds Transfer)

| Gap | Why it should exist | Risk if omitted | Priority |
|-----|---------------------|-----------------|----------|
| EFTService CRUD | `ExternalAccountController` is empty | External account linking impossible | P1 |
| EFTWorkerService | Skeleton only; topics `eft.transfer.*` undefined | No outbound transfer flow | P1 |
| External account verification | README TODO: PENDING → VERIFIED | Paying unverified accounts | P1 |

### 1.6 Testing and quality

| Gap | Why it should exist | Risk if omitted | Priority |
|-----|---------------------|-----------------|----------|
| Integration tests (Testcontainers) | Only `contextLoads()` smoke tests exist | Bill-pay saga regressions undetected | P0 |
| Saga / E2E tests | Multi-service payment flow untested | Money bugs in production | P0 |
| Contract tests (Pact / OpenAPI) | Services evolve independently | Breaking Feign/Kafka contracts | P1 |
| Load / chaos testing | Payment peak (cutoff hour) untested | Outages under load | P2 |
| JaCoCo coverage gates | No coverage tooling | Unknown test gaps | P2 |

### 1.7 Observability

| Gap | Why it should exist | Risk if omitted | Priority |
|-----|---------------------|-----------------|----------|
| Metrics (Prometheus/Micrometer) | Only correlation ID logging in `commons-observability` | No SLOs, no alerting | P1 |
| Distributed tracing (OpenTelemetry) | Cannot trace request across 5+ services | Slow incident resolution | P1 |
| Centralized logging (ELK/Loki) | Logs per container only | Cannot correlate production incidents | P1 |
| Alerting on DLQ / outbox FAILED | `OutboxPublisher` marks FAILED with no alert | Silent message loss | P0 |
| Dashboards (Grafana) | No operational visibility | Reactive-only ops | P2 |

### 1.8 Security hardening

| Gap | Why it should exist | Risk if omitted | Priority |
|-----|---------------------|-----------------|----------|
| `@PreAuthorize` on `PaymentController` | Bill pay only requires `authenticated()` | Any logged-in user can pay any bill | P0 |
| KYC enforcement at account create | `AccountService.create` does not verify KYC | Unverified customers open accounts | P0 |
| Rate limiting | No throttling on public `POST /customers` | Abuse, DoS | P1 |
| CORS policy (all services) | Only AuthUser prod mentions CORS | SPA blocked or overly permissive | P1 |
| Audit log (immutable) | No who-did-what trail | Compliance failure (FINTRAC, PCI) | P1 |
| mTLS between services | HTTP only on Feign | Insider threat on network | P2 |
| Default password in KYC flow | `CustomerService` uses `"default-password"` | Weak credentials at provisioning | P0 |

### 1.9 Domain completeness

| Gap | Why it should exist | Risk if omitted | Priority |
|-----|---------------------|-----------------|----------|
| Consent service | `ConsentNotFoundException` in commons-dto but no service | Open-banking / FDX flows impossible | P2 |
| Notification service | No email/SMS on payment status | Poor customer experience | P2 |
| Fraud / AML screening | No transaction monitoring | Regulatory risk in real bank | P1 |
| Admin / ops API | No internal tools for DLQ, holds, KYC override | Manual DB intervention only | P1 |
| Account status state machine | `InvalidTransitionException` exists; transitions not fully enforced | Illegal account states | P1 |

### 1.10 API and contract maturity

| Gap | Why it should exist | Risk if omitted | Priority |
|-----|---------------------|-----------------|----------|
| OpenAPI for all services | Only `APISpecs/accounts-api.yaml` exists | Client codegen impossible for other APIs | P1 |
| Consistent path prefix | `TransactionController` uses `api/v1` without leading `/` | Routing bugs behind gateway | P1 |
| API versioning strategy | Only `/api/v1`; no deprecation policy | Breaking changes hurt clients | P2 |
| Pagination on all lists | Biller list paginated; account admin list is not | Performance issues at scale | P2 |
| Kafka schema registry | JSON strings with duplicate event types (`BillBatchReady` vs `BillBatchReadyEvent`) | Contract breakage silent | P1 |

### 1.11 Operational resilience

| Gap | Why it should exist | Risk if omitted | Priority |
|-----|---------------------|-----------------|----------|
| Outbox retry / DLQ | `OutboxPublisher` sets FAILED with no recovery | Lost payment events | P0 |
| BillPayWorker consumer DLQ | `BillPayRequestedListener` rethrows on failure | Poison messages block partition | P0 |
| Idempotent Kafka consumers (all workers) | Only PaymentOrchestrator has `processed_events` | Duplicate processing | P1 |
| Health/readiness on all services | Actuator only on some services | K8s sends traffic to unhealthy pods | P1 |
| Graceful shutdown | Kafka consumers may not finish in-flight work | Duplicate or lost messages | P1 |

---

## 2. P0 Gaps — Implementation Blueprints

Concrete guidance for the highest-priority missing pieces, tied to BankStack source files.

### 2.1 Database migrations (Flyway)

**Problem:** All services use `spring.jpa.hibernate.ddl-auto: update` in dev. Production needs versioned, reviewable schema changes.

**Implementation steps:**

1. Add to each service `pom.xml`:
   ```xml
   <dependency>
     <groupId>org.flywaydb</groupId>
     <artifactId>flyway-core</artifactId>
   </dependency>
   <dependency>
     <groupId>org.flywaydb</groupId>
     <artifactId>flyway-database-postgresql</artifactId>
   </dependency>
   ```

2. Update `application.yml`:
   ```yaml
   spring:
     jpa:
       hibernate:
         ddl-auto: validate   # prod
     flyway:
       enabled: true
       locations: classpath:db/migration
   ```

3. Create initial migration per service from existing entities, e.g.:
   - `AccountService/src/main/resources/db/migration/V1__init_account_schema.sql` — tables `account`, `account_hold`, `account_transaction` matching `Account.java`, `AccountHold.java`, `Transaction.java`
   - `PaymentOrchestrator/.../V1__init_payment_schema.sql` — `payments`, `outbox`, `processed_events`, `retries` from domain package

4. **Dev profile exception:** Keep `ddl-auto: update` only under `application-dev.yml` until migrations are verified.

**Coordination rule:** Never share tables across services. Cross-service data flows via APIs or events only.

**Trade-off:** 9 migration histories to maintain vs. production safety.

---

### 2.2 docker-compose local stack

**Problem:** Developers must manually start Postgres, Kafka, and 9 JVM processes.

**Implementation steps:**

1. Create `d:\Projects\BankStack\docker-compose.yml` at workspace root (new file, not in any single repo):

   ```yaml
   services:
     postgres:
       image: postgres:16
       environment:
         POSTGRES_PASSWORD: postgres
       volumes:
         - ./infra/init-databases.sql:/docker-entrypoint-initdb.d/init.sql
       ports: ["5432:5432"]

     kafka:
       image: bitnami/kafka:3.7
       ports: ["9092:9092"]
       environment:
         KAFKA_CFG_NODE_ID: 0
         KAFKA_CFG_PROCESS_ROLES: controller,broker
         KAFKA_CFG_LISTENERS: PLAINTEXT://:9092,CONTROLLER://:9093
         KAFKA_CFG_ADVERTISED_LISTENERS: PLAINTEXT://localhost:9092

     customer-service:
       build: ./CustomerService
       environment:
         SPRING_DATASOURCE_URL: jdbc:postgresql://postgres:5432/customerdb
         KAFKA_BOOTSTRAP_SERVERS: kafka:9092
       depends_on: [postgres]
       ports: ["8083:8083"]
   # ... repeat for each service with correct SERVER_PORT
   ```

2. `infra/init-databases.sql` — `CREATE DATABASE customerdb;` etc. for all 8 databases.

3. Fix Dockerfiles: use multi-stage build, `EXPOSE` matching `SERVER_PORT`, pass `ENV SERVER_PORT=8084`.

4. Add `Makefile` or `scripts/start-all.ps1` that runs `mvn install` on commons first.

**Trade-off:** Large compose file vs. one-command onboarding.

---

### 2.3 Integration test suite (Testcontainers)

**Problem:** Cannot safely refactor `BillPayOrchestrator` or Kafka consumers.

**Priority test targets:**

| Test | Services | Assert |
|------|----------|--------|
| Bill pay happy path | PaymentOrch + Account + Kafka | Payment state FUNDS_HELD → POSTED |
| Idempotent bill pay | PaymentOrch | Same `Idempotency-Key` returns same paymentId |
| Hold insufficient funds | AccountService | 422 INSUFFICIENT_FUNDS |
| KYC → AuthUser | CustomerService + AuthUser (WireMock) | Feign called on VERIFIED |
| Outbox publish | PaymentOrch | Outbox row moves PENDING → PUBLISHED |

**Pattern:**

```java
@SpringBootTest
@Testcontainers
class BillPayIntegrationTest {
  @Container static PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>("postgres:16");
  @Container static KafkaContainer kafka = new KafkaContainer(DockerImageName.parse("confluentinc/cp-kafka:7.5.0"));

  @Test
  void billPay_placesHoldAndPersistsPayment() { /* ... */ }
}
```

Add `testcontainers` BOM to parent or each service `pom.xml`. Use `@MockBean` for Auth0 and Central1 in unit scope; real containers for saga tests.

**Trade-off:** Slow CI vs. confidence in money paths.

---

### 2.4 API Gateway or BFF

**Problem:** Future SPA needs one origin and simplified auth.

**Recommended approach for BankStack:**

| Layer | Technology | Responsibility |
|-------|------------|----------------|
| BFF | Spring Boot app `mockbank-bff` | Aggregate customer dashboard; hide internal URLs |
| Gateway (optional) | Spring Cloud Gateway | Route `/api/v1/accounts/**` → 8084, `/payments/**` → 8086 |

**BFF routes example:**
- `GET /me` — aggregate customer + accounts (calls CustomerService + AccountService with user JWT)
- `POST /billpay` — proxy to PaymentOrchestrator with `Idempotency-Key`

**JWT strategy:** Keep zero-trust — BFF forwards Bearer token; each downstream service still validates. Gateway may optionally validate JWT once for performance (trade security depth for latency).

**CORS:** Configure allowed origins on BFF only.

---

### 2.5 Real settlement (PAIN.001 / Central1)

**Problem:** `Pain001Builder.buildFileForBatch()` logs and returns `pain001{batchId}.xml` without writing XML. `Central1Client.upload()` returns a fake reference.

**Implementation steps:**

1. **Enrich `bill.batch.ready` event** — include payment line details (amount, biller ref, debtor account) OR have SettlementService call BillPayWorker via internal API / shared read model.

2. **Pain001Builder** — use ISO 20022 library (e.g. custom JAXB templates or `iso20022-java`) to build:
   - `GrpHdr` (message ID, creation datetime, number of transactions)
   - `PmtInf` per payment line from `BatchLine` records
   - Write file to shared volume or S3 bucket

3. **Central1Client** — implement SFTP upload or REST per Central1 spec; store `centralReference` in `BillBatchSettlement`.

4. **PAIN.002 ingestion** — replace mock `Central1MockController` path with file watcher or webhook; parse XML → `Pain002Message` list → existing `SettlementProcessor.handlePain002()`.

5. **Idempotency** — already guarded in `SettlementProcessor.doProcess()` when status is UPLOADED/SUBMITTED.

**Difficulty:** ISO 20022 field mapping and Canadian CPA005 specifics require domain expert review.

---

### 2.6 EFT services

**EFTService** (`EFTService/README.md` TODOs):

| Endpoint | Implementation |
|----------|----------------|
| `POST /api/v1/external-accounts` | Entity with masked account number (last 4), institution, nickname, status PENDING |
| `GET /api/v1/external-accounts` | Paginated, scoped to `CurrentUser.customerId()` |
| `PATCH /{id}` | Optimistic lock via `If-Match` |
| `POST /{id}/verify` | Mock: flip PENDING → VERIFIED |

**EFTWorkerService** — mirror bill-pay pattern:

```
Client → EFTService (validate) → Kafka eft.transfer.requested
  → EFTWorker: verify external account, M2M debit AccountService
  → Kafka eft.transfer.status (PROCESSING | POSTED | FAILED)
```

Reuse `AccountM2MClient` pattern from PaymentOrchestrator. Add `processed_events` table for dedup.

---

### 2.7 CI/CD per polyrepo

**GitHub Actions template** (`.github/workflows/ci.yml` in each repo):

```yaml
on: [push, pull_request]
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-java@v4
        with: { java-version: '17', distribution: 'temurin' }
      - run: mvn -B verify
      - if: github.ref == 'refs/heads/main'
        run: docker build -t ghcr.io/bankstack09/${{ github.event.repository.name }}:${{ github.sha }} .
```

**Commons libs:** Publish to GitHub Packages on tag; services consume via Maven dependency instead of local `mvn install`.

**Trade-off:** 14 workflows to maintain vs. independent team velocity.

---

### 2.8 Security hardening

| Fix | File | Change |
|-----|------|--------|
| Scope bill pay | `PaymentController.java` | `@PreAuthorize("hasAuthority('SCOPE_fdx:bill.write')")` on POST |
| KYC gate | `AccountService.create()` | Feign call to `GET /customers/{id}/exists` + verify KYC VERIFIED |
| Remove dev secrets | All `application.yml` | `${AUTH0_M2M_CLIENT_SECRET}` env vars only |
| Secure KYC provisioning | `CustomerService.updateKycStatus()` | Generate random temp password; trigger Auth0 password-reset email |
| Settlement network | `SettlementService` | Kafka-only network segment; no public HTTP |

---

### 2.9 Outbox reliability improvements

**Current behavior** (`OutboxPublisher.java`): polls PENDING rows, on failure sets `FAILED`, no retry.

**Recommended enhancements:**

1. Add columns: `retry_count`, `next_attempt_at`, `last_error`
2. Retry with exponential backoff (max 5 attempts)
3. After max retries → move to `outbox_dlq` table + alert
4. Use Kafka transactional producer or idempotent producer (`enable.idempotence=true`)
5. Scheduled job to reprocess FAILED rows where `retry_count < max`

```mermaid
stateDiagram-v2
  [*] --> PENDING
  PENDING --> PUBLISHED: kafka_send_ok
  PENDING --> RETRY: kafka_send_fail
  RETRY --> PUBLISHED: retry_ok
  RETRY --> DLQ: max_retries_exceeded
```

---

### 2.10 Frontend SPA (Auth0 PKCE)

Per `UseCases/SecurityUseCase.txt`:

1. Create `mockbank-spa` repo (React + TypeScript recommended)
2. `@auth0/auth0-react` with PKCE, audience `https://mockbank/api`
3. Pages: Sign up → CustomerService POST (public), Login → Auth0, Dashboard, My Accounts, Pay Bill
4. API client with axios/fetch + automatic token attach + refresh on 401
5. Call BFF if available; otherwise env-based service URLs

**Scopes needed in Auth0:** `fdx:accounts.read`, `fdx:accounts.write`, `fdx:bill.read`, `fdx:bill.write`, `fdx:customers.read`

---

### Implementation roadmap (phased)

```mermaid
flowchart LR
  subgraph phase1 [Phase1_Foundation]
    Flyway[DB_Migrations]
    Compose[docker_compose]
    CI[GitHub_Actions]
  end
  subgraph phase2 [Phase2_Quality]
    Tests[Testcontainers]
    OpenAPI[All_Service_Specs]
    Security[Scope_Hardening]
  end
  subgraph phase3 [Phase3_Product]
    SPA[Auth0_SPA]
    BFF[API_Gateway_or_BFF]
    EFT[EFT_Services]
  end
  subgraph phase4 [Phase4_Production]
    Pain001[Real_Settlement]
    Observability[Metrics_Tracing]
    Reconciliation[Recon_Service]
  end
  phase1 --> phase2 --> phase3 --> phase4
```

---

## 3. P1/P2 Gaps — Implementation Notes

### P1 — Important

| Gap | How to implement |
|-----|------------------|
| **Consent service** | New microservice; table `consents(customer_id, scope, resource, granted_at, expires_at)`; throw `ConsentNotFoundException` from commons-dto when missing |
| **Distributed tracing** | Add OpenTelemetry Java agent + OTLP exporter; extend `commons-observability` with trace propagation on Feign (`CidFeignInterceptor` pattern for `traceparent`) |
| **Kafka Schema Registry** | Confluent Schema Registry; register Avro/JSON schemas for `BillPayRequested` etc.; deprecate duplicate `BillBatchReady` / `BillBatchReadyEvent` classes |
| **Time-based batch cutoff** | `@Scheduled(cron = "0 0 16 * * *")` in BillPayWorker closes OPEN batches regardless of threshold; emit `bill.batch.ready` |
| **Reconciliation service** | Nightly job: sum `payments` POSTED vs. PAIN.002 accepted vs. `account_transaction` debits; alert on mismatch |
| **Audit log** | Append-only table or Kafka topic `audit.events` with actor, action, resource, timestamp; never update/delete |
| **Rate limiting** | Bucket4j in gateway or `@RateLimiter` Resilience4j on `POST /customers` |
| **Parent BOM** | `bankstack-bom` repo pinning Spring Boot 3.4.x, commons lib versions |
| **Full OpenAPI** | Generate from controllers or write specs; publish to `APISpecs` repo |
| **Fraud screening** | Stub rules engine before `BillPayOrchestrator.acceptBillPay()` — velocity limits, amount thresholds |

### P2 — Nice-to-have

| Gap | How to implement |
|-----|------------------|
| **Read replicas** | Route `@Transactional(readOnly=true)` queries to replica datasource |
| **Caching** | Redis cache for `GET /accounts/{id}/balance` with short TTL; invalidate on debit/credit |
| **Event sourcing for ledger** | Optional `account_event_store` table; projections for balance |
| **Multi-currency** | FX service; extend `AmountDTO` validation beyond CAD-only in `BillPayValidator` |
| **Notification service** | Consume `billpay.status`; send email via SendGrid on POSTED/FAILED |
| **Admin UI** | Internal React app for DLQ replay, KYC override, hold manual release |
| **mTLS** | Service mesh (Istio) or Spring Cloud Gateway mutual TLS between pods |

---

## 4. Drawbacks of the Current Architecture

Honest critique with evidence from the codebase.

| Drawback | Evidence | Impact |
|----------|----------|--------|
| **Polyrepo friction** | 14 separate `.git` repos; commons require local `mvn install` | Slow onboarding; version skew (observability 1.0.0 vs 1.0.3) |
| **Operational complexity** | 9 JVMs + 9 PostgreSQL DBs + Kafka | High local resource use; hard to debug |
| **Distributed saga fragility** | Hold → batch → settlement → debit spans 4+ services | Partial failure leaves holds stuck or double debits without careful idempotency |
| **No single client entry point** | SPA must call 8083, 8084, 8086, 8088 directly | CORS, auth, and URL management burden |
| **Schema drift risk** | `ddl-auto: update` everywhere in dev | Production deploy surprises |
| **Inconsistent security** | Settlement has no JWT; PaymentOrch missing `@PreAuthorize`; public customer POST | Attack surface |
| **Demo shortcuts** | `batch.threshold: 1`; stub settlement; `"default-password"` in KYC | Misleading behavior vs. production |
| **Minimal tests** | 8 smoke tests only | Refactoring bill-pay is dangerous |
| **Event contract fragility** | JSON strings; two classes for same event (`BillBatchReady` vs `BillBatchReadyEvent`) | Silent deserialization bugs |
| **Sync coupling in saga start** | `BillPayOrchestrator` sync Feign hold before async Kafka | AccountService outage blocks all bill pay |
| **No compensation beyond hold release** | Failed payments release hold but no customer notification or audit | Poor ops visibility |
| **Password in provisioning API** | `CustomerRegistrationRequest` sends plaintext password to AuthUser | Security anti-pattern |

### When this architecture is still a good learning choice

- Teaches microservices, Kafka, outbox, JWT, and fintech domain in one workspace
- Each service is small enough to read in an afternoon
- Patterns mirror real Canadian digital banks at a simplified scale

### When you would NOT copy this to production as-is

- Regulated production bank without migrations, tests, audit, and real settlement
- High-volume payment processor without observability and reconciliation
- Small team without DevOps capacity to run 9+ moving parts

---

## 5. Implementation Difficulties

Why each area is genuinely hard — not just "missing code."

### 5.1 Exactly-once semantics

Kafka provides at-least-once delivery. BankStack uses three layers:
1. **Outbox** — DB + Kafka consistency on publish
2. **Idempotency-Key** — duplicate HTTP requests
3. **processed_events** — duplicate Kafka consumption

Getting all three right across services is difficult because each layer has different key spaces (HTTP key vs. eventId vs. paymentId). A bug in any layer causes duplicate debits or lost payments.

### 5.2 Money correctness

- Use `BigDecimal` never `double` (BankStack does this correctly)
- **Available balance** = balance minus active holds — race if hold and debit concurrent
- `@Version` optimistic locking causes 409 under contention — clients must retry with fresh ETag
- `StatusConsumer` does release-then-debit — if debit fails after release, funds are unlocked but payment marked POSTED (potential bug to fix)

### 5.3 Saga ordering and partial failure

Bill pay state machine spans async steps. Failure scenarios:
- Outbox published but worker crashes before BATCHED → payment stuck FUNDS_HELD
- Settlement uploads but PAIN.002 never arrives → SUBMITTED forever
- Debit fails after hold released → inconsistent ledger

Compensation is hold release only — no automatic customer refund flow or ops escalation.

### 5.4 JWT claim propagation

`CurrentUser.customerId()` reads top-level `customer_id` claim. Auth0 sets it in `app_metadata` — requires Auth0 Action to copy to access token. If misconfigured, owner checks fail silently or return empty.

M2M tokens have no `customer_id` — correct for system debit, but audit must record service principal.

### 5.5 M2M vs user JWT relay

| Client | Used for | Why |
|--------|----------|-----|
| `AccountClient` + `FeignTokenRelayConfig` | User-initiated hold | Audit trail ties to customer |
| `AccountM2MClient` + `FeignM2MOAuth2Config` | System debit/release | No user session at Kafka consumer time |

Mixing them incorrectly creates authorization bugs (user token expired during async step).

### 5.6 ISO 20022 / Canadian rails

PAIN.001 has hundreds of optional fields. Central1/CPA005 mapping requires business analysts. Test environments need sandbox credentials. Stub is appropriate for learning; production integration is months of work.

### 5.7 Auth0 RBAC timing

User is created in Auth0 only after KYC VERIFIED. Role assignment (`rol_c7PHGjx2QtuPyVBE`) is hardcoded in `Auth0UserService`. Permissions appear in token only after login — race if customer tries to open account before first login refreshes token.

### 5.8 Kafka consumer error handling

`BillPayRequestedListener` catches exception and rethrows — triggers Kafka retry, potentially blocks partition, no DLQ. Production needs `DefaultErrorHandler` + DLQ topic + alerting.

### 5.9 Cross-service transactions

No two-phase commit between `paymentdb` and `accountsdb`. Design choice: accept eventual consistency and implement compensation. Developers from monolith backgrounds often underestimate this shift.

### 5.10 Polyrepo dependency management

CustomerService depends on commons-dto 1.0.0 but observability 1.0.3. Breaking change in commons-dto requires coordinated releases across 9 consumers — easy to break without BOM or monorepo.

---

## 6. Trade-Offs — Decision Matrix

### 6.1 Core architecture decisions

| Decision | Chosen in BankStack | Alternative | Trade-off |
|----------|---------------------|-------------|-----------|
| Microservices vs monolith | 9 services | Modular monolith | **Ops cost** vs. **team autonomy** and independent deploy |
| DB per service | 9 PostgreSQL DBs | Shared database | **Isolation** vs. **join queries** and distributed transaction simplicity |
| Kafka for bill pay | Async event pipeline | Sync REST choreography | **Resilience/decoupling** vs. **debugging simplicity** |
| Transactional outbox | `Outbox` table + scheduler | Direct `kafka.send()` in transaction | **Consistency** vs. **latency** (~5s publish delay) |
| Zero-trust JWT per service | Each service validates JWT | Gateway validates once | **Security depth** vs. **CPU per request** |
| Hibernate ddl-auto | `update` in dev | Flyway from day one | **Dev speed** vs. **prod safety** |
| Polyrepo | 14 git repos | Monorepo + BOM | **Independent teams** vs. **atomic cross-service changes** |
| Feign sync hold | HTTP hold before Kafka | Fully async reserve | **Simpler failure model** vs. **temporal coupling** to AccountService |
| JSON Kafka events | String JSON payloads | Avro + Schema Registry | **Flexibility** vs. **contract enforcement** |
| Auth0 managed IdP | SaaS tenant | Self-hosted Keycloak | **Speed** vs. **control/cost/compliance** |

### 6.2 When to choose differently

| Context | Recommendation |
|---------|----------------|
| **Startup MVP** | Modular monolith, single DB, skip Kafka until volume requires it |
| **Regulated bank** | Flyway, audit log, reconciliation, mTLS, formal change management from day one |
| **Learning project** | BankStack's choices are appropriate — exposes real patterns |
| **High payment volume** | Event sourcing for ledger, read replicas, dedicated payment rail team |
| **Small team (1-3 devs)** | Monorepo + 2-3 services max; avoid 9-service ops burden |

### 6.3 Bill pay specific trade-offs

| Choice | BankStack | Alternative | Consequence |
|--------|-----------|-------------|-------------|
| Batch threshold = 1 | Immediate batch ready | 4 PM cutoff | Fast demo vs. realistic settlement windows |
| PaymentId = HoldId | Reuses hold UUID | Separate IDs | Simpler correlation vs. confusing domain model |
| 202 Accepted | Async response | Sync wait for POSTED | Better UX latency vs. client polling needed |
| Stub Central1 | Mock reference | Real SFTP | Unblocks dev vs. no production value |

---

## 7. Future Prospects and Evolution Paths

### 7.1 Near-term (3–6 months) — Foundation

- Flyway migrations on all services
- `docker-compose` + bootstrap script
- GitHub Actions CI on all repos
- Testcontainers for bill-pay saga and account holds
- Security hardening (scopes, KYC gate, secrets via env)
- OpenAPI specs for Customer, Payment, Biller services
- Outbox retry + DLQ

**Outcome:** Reproducible local dev, safe deploys, regression protection.

### 7.2 Mid-term (6–12 months) — Product

- Auth0 SPA + BFF
- Real PAIN.001 / Central1 sandbox integration
- EFTService + EFTWorkerService complete
- OpenTelemetry + Prometheus + Grafana
- Reconciliation service
- Time-based batch cutoff
- Admin ops UI for DLQ and KYC

**Outcome:** Demoable product resembling a digital bank MVP.

### 7.3 Long-term (12+ months) — Scale and compliance

- Open banking / FDX consent APIs
- Fraud and AML rule engine
- Multi-currency and FX
- Event sourcing for account ledger (optional)
- Kubernetes + GitOps (ArgoCD)
- FINTRAC regulatory reporting (Canadian AML)
- Partner API marketplace with developer portal
- PCI DSS scope reduction (tokenization, HSM)

### 7.4 Career and learning value

Working through BankStack gaps builds skills in:

| Skill area | BankStack touchpoints |
|------------|----------------------|
| Microservices | 9 services, Feign, database-per-service |
| Event-driven architecture | Kafka, outbox, saga, DLQ |
| Fintech domain | Holds, settlement, ISO 20022, KYC |
| Security | OAuth2, JWT, M2M, zero-trust |
| Cloud-native Java | Spring Boot 3, containers, observability |
| System design interviews | Bill pay saga, idempotency, trade-offs |

---

## 8. SWE Interview Question Bank

80+ questions organized by topic. **Answer hooks** point to BankStack files and flows.

---

### 8.1 System design (12 questions)

1. **Design a bill payment system for a digital bank.**  
   *Hook: PaymentOrchestrator saga, Kafka topics, hold → batch → settlement → debit.*

2. **How would you handle duplicate payment requests from a mobile client?**  
   *Hook: `Idempotency-Key` on `PaymentController`, unique `idempotency_key` on `Payment` entity.*

3. **Design idempotent APIs for money movement.**  
   *Hook: `requestFingerprint` on Account/Customer create, hold fingerprint, `processed_events`.*

4. **API gateway vs service mesh for microservices — which for this bank?**  
   *Hook: 9 services, zero-trust per-service JWT today; gateway for routing + rate limit.*

5. **How do you design for 4 PM settlement cutoff with intraday batching?**  
   *Hook: BillPayWorker `batch.threshold` vs scheduled cutoff in use case.*

6. **Design a customer onboarding flow with KYC and login.**  
   *Hook: CustomerService → AuthUser → Auth0; `SecurityUseCase.txt`.*

7. **How would you add EFT (external bank transfers) to this platform?**  
   *Hook: EFTService/EFTWorker README TODOs, mirror bill-pay Kafka pattern.*

8. **Design a reconciliation system between internal ledger and payment rail.**  
   *Hook: `account_transaction` vs `payments` POSTED vs PAIN.002.*

9. **How do you scale read-heavy account balance queries?**  
   *Hook: `AccountService.getBalance()`, holds calculation, caching/replica trade-off.*

10. **Design multi-region deployment for a bank.**  
    *Hook: Kafka replication, DB per region, idempotency across regions challenge.*

11. **How would you migrate from monolith to the BankStack microservices?**  
    *Hook: Strangler fig, extract Account then Payment, dual-write period.*

12. **Design an audit trail for financial compliance.**  
    *Hook: Missing today; `Transaction` ledger as partial audit; immutable `audit.events` proposal.*

---

### 8.2 Microservices (10 questions)

1. **Why database-per-service in this architecture?**  
   *Hook: 9 separate PostgreSQL DBs; no cross-service joins.*

2. **When should services use REST vs Kafka?**  
   *Hook: Sync Feign for hold validation; Kafka for async batch/settlement.*

3. **How do you handle partial failures in a payment saga?**  
   *Hook: `StatusConsumer` release/debit; settlement retry/DLQ; stuck FUNDS_HELD.*

4. **Polyrepo vs monorepo for 9 services?**  
   *Hook: BankStack09 GitHub org, commons `mvn install` pain.*

5. **What are the boundaries between PaymentOrchestrator, BillPayWorker, and Settlement?**  
   *Hook: Orchestration vs batching vs rail integration.*

6. **How do you version shared libraries (commons-dto) without breaking consumers?**  
   *Hook: Semantic versioning, BOM, backward-compatible DTO changes.*

7. **What is the danger of synchronous Feign calls in a saga?**  
   *Hook: `BillPayOrchestrator` → AccountService hold blocks on Account outage.*

8. **How would you implement a strangler pattern to extract AccountService from a monolith?**  
   *Hook: Account entity, API compatibility with `accounts-api.yaml`.*

9. **How do you handle data consistency without distributed transactions?**  
   *Hook: Outbox, idempotency, eventual consistency, compensation.*

10. **What services should NOT be microservices?**  
    *Hook: AuthUser could be module; Settlement justifies separation due to rail integration.*

---

### 8.3 Event-driven architecture and Kafka (10 questions)

1. **Explain the transactional outbox pattern.**  
   *Hook: `Outbox` entity + `OutboxPublisher` scheduled job.*

2. **How does at-least-once delivery affect payment processing?**  
   *Hook: `processed_events` dedup in EnqueuedConsumer, StatusConsumer.*

3. **Design Kafka topics for the bill pay pipeline.**  
   *Hook: `billpay.requested` through `billpay.status` table in Complete Guide Section 8.*

4. **What is a DLQ and when do you use it?**  
   *Hook: `bill.batch.dlq` in Settlement; missing in BillPayWorker.*

5. **How do you handle poison messages?**  
   *Hook: `BillPayRequestedListener` rethrows — discuss DefaultErrorHandler.*

6. **Kafka vs RabbitMQ for this use case?**  
   *Hook: High throughput batching, replay, log retention for audit.*

7. **How do you ensure ordering of payment events?**  
   *Hook: Partition key = paymentId/batchId in `kafka.send()`.*

8. **What are the risks of JSON events without schema registry?**  
   *Hook: `BillBatchReady` vs `BillBatchReadyEvent` duplication.*

9. **How would you test Kafka consumers?**  
   *Hook: Testcontainers Kafka, embed consumer in `@SpringBootTest`.*

10. **Explain choreography vs orchestration in this bill pay flow.**  
    *Hook: Orchestrator coordinates; workers choreograph via events.*

---

### 8.4 Security (10 questions)

1. **What is zero-trust in the context of this API mesh?**  
   *Hook: `DefaultSecurityConfig` — each service validates JWT.*

2. **Explain M2M client_credentials vs user JWT relay.**  
   *Hook: `AccountM2MClient` vs `AccountClient` + `FeignTokenRelayConfig`.*

3. **How does Auth0 RBAC map to Spring `@PreAuthorize`?**  
   *Hook: `JwtToAuthConverter` → `SCOPE_fdx:accounts.read`.*

4. **What are the risks of a public `POST /customers` endpoint?**  
   *Hook: `CustomerController.createCustomer` — spam, fake registrations.*

5. **Where is `customer_id` stored in the JWT and how is it read?**  
   *Hook: `app_metadata` in Auth0; `CurrentUser.customerId()`.*

6. **Why should PaymentOrchestrator have `fdx:bill.write` scope?**  
   *Hook: Missing `@PreAuthorize` today — any authenticated user can pay.*

7. **How do you rotate M2M client secrets without downtime?**  
   *Hook: `account-m2m` registration in PaymentOrchestrator YAML.*

8. **What is PKCE and why for SPA?**  
   *Hook: `SecurityUseCase.txt` — no public client secret.*

9. **How would you implement rate limiting for registration?**  
   *Hook: Gateway or Bucket4j on CustomerService.*

10. **SettlementService has no JWT — is that OK?**  
    *Hook: Kafka-only worker; network policy must restrict HTTP exposure.*

---

### 8.5 Data consistency and money (10 questions)

1. **Explain optimistic locking with ETag and `@Version`.**  
   *Hook: `Account.version`, `If-Match` on credit/debit, `VersionMismatchException`.*

2. **What is the difference between balance and available balance?**  
   *Hook: `AccountService.getBalance()` — subtracts active holds.*

3. **How do holds prevent double-spend in bill pay?**  
   *Hook: `placeHold` before `FUNDS_HELD`; release on fail, debit on POSTED.*

4. **Why not use 2PC across Account and Payment databases?**  
   *Hook: Performance, availability, microservice isolation — use saga instead.*

5. **What happens if debit fails after hold is released?**  
   *Hook: `StatusConsumer` order — release then debit; discuss bug risk.*

6. **How do you prevent duplicate account creation on retry?**  
   *Hook: `requestFingerprint`, `Idempotency-Key` in `AccountService.create`.*

7. **Explain idempotency key design for payments.**  
   *Hook: 80-char `idempotency_key` unique constraint on `payments` table.*

8. **How does JPA `@Transactional` work in `BillPayOrchestrator.acceptBillPay`?**  
   *Hook: Payment + Outbox in same transaction; hold is separate service call outside TX.*

9. **What isolation level do you need for debit operations?**  
   *Hook: Read committed + optimistic version check sufficient for most cases.*

10. **How would you model payment state machine in the database?**  
    *Hook: `PaymentState` enum; illegal transitions should throw `InvalidTransitionException`.*

---

### 8.6 Fintech domain (8 questions)

1. **What is PAIN.001 and PAIN.002?**  
   *Hook: ISO 20022; `Pain001Builder`, `Pain002Message`, `handlePain002`.*

2. **What is Central1 in the Canadian context?**  
   *Hook: Payment rail stub; `Central1Client`, mock controller.*

3. **When must KYC be verified before account opening?**  
   *Hook: `AccountsUseCase.txt` — not enforced in code today (gap).*

4. **What is FINTRAC and how might it affect this system?**  
   *Hook: AML reporting for Canadian FIs; large transaction reporting.*

5. **What PCI scope applies to a bill payment app?**  
   *Hook: No card data in BankStack; biller ref numbers only — reduced scope.*

6. **What is a funds hold vs a debit?**  
   *Hook: Hold reduces available; debit reduces balance after settlement confirmed.*

7. **Explain bill payment batching and why banks do it.**  
   *Hook: BillPayWorker batches; cost efficiency with payment rail.*

8. **What is FDX in the scope naming (`fdx:accounts.read`)?**  
   *Hook: Financial Data Exchange — open banking permission model.*

---

### 8.7 Java and Spring Boot (8 questions)

1. **How does `@Transactional` interact with Feign calls in the orchestrator?**  
   *Hook: Hold is outside local TX boundary — partial commit risk.*

2. **Explain `GlobalExceptionHandler` and consistent error responses.**  
   *Hook: `commons-dto` `ErrorResponse` envelope, HTTP status mapping.*

3. **How does Spring Security OAuth2 Resource Server validate JWT?**  
   *Hook: JWKS from issuer-uri, audience validator in `DefaultSecurityConfig`.*

4. **What is OpenFeign and how is token relay configured?**  
   *Hook: `FeignTokenRelayConfig` on `AccountClient`.*

5. **How would you add Resilience4j circuit breaker to Feign?**  
   *Hook: In pom.xml; configure for AccountService calls on outage.*

6. **Explain MapStruct usage in CustomerService.**  
   *Hook: `CustomerMapper` — entity ↔ DTO mapping.*

7. **What is the difference between `@Component` and `@Service` for Kafka listeners?**  
   *Hook: `EnqueuedConsumer` vs `SettlementKafkaListeners`.*

8. **How does scheduled `OutboxPublisher` avoid dual-publish on restart?**  
   *Hook: State machine PENDING → PUBLISHED; discuss idempotent producer.*

---

### 8.8 DevOps and production (8 questions)

1. **How would you deploy 9 services safely?**  
   *Hook: Rolling deploy, health checks, backward-compatible migrations.*

2. **What health checks should each service expose?**  
   *Hook: `/actuator/health` — DB, Kafka connectivity.*

3. **How do you manage secrets in production?**  
   *Hook: Replace YAML placeholders with Vault/env injection.*

4. **What is your testing strategy for distributed systems?**  
   *Hook: Unit → integration (Testcontainers) → contract → E2E in staging.*

5. **How do you debug a stuck payment in FUNDS_HELD?**  
   *Hook: Check outbox state, Kafka lag, BillPayWorker logs, batch table.*

6. **What metrics would you alert on?**  
   *Hook: outbox FAILED count, DLQ depth, payment stuck in state > N minutes.*

7. **How do Dockerfiles need to change for this project?**  
   *Hook: Port mismatch 8080 vs 8083-8094; multi-stage build.*

8. **How would you implement blue-green deployment with Kafka consumers?**  
   *Hook: Consumer group coordination, drain in-flight, compatible schema.*

---

### 8.9 Behavioral and project-specific (8 questions)

1. **Walk me through a bill payment from API call to account debit.**  
   *Hook: Full saga Section 6.3 in Complete Guide — 10 steps.*

2. **What would you improve first in this codebase?**  
   *Strong answer: P0 pick — tests, Flyway, security on PaymentController, docker-compose.*

3. **What are the biggest production risks today?**  
   *Hook: No tests, stub settlement, outbox FAILED silent, missing KYC gate.*

4. **How did you handle idempotency?**  
   *Hook: Three layers — HTTP key, DB constraints, processed_events.*

5. **Tell me about a trade-off you made between sync and async.**  
   *Hook: Sync hold for fund guarantee vs async batch for scale.*

6. **How would you onboard a new developer to this polyrepo?**  
   *Hook: Commons install order, compose stack, read Complete Guide first.*

7. **What would you do differently if building for a real bank?**  
   *Hook: Audit, reconciliation, Flyway, compliance review, no default password.*

8. **How do you ensure money is never lost or duplicated?**  
   *Hook: Holds, idempotency, ledger transactions, reconciliation — and honest gaps.*

---

### 8.10 Quick-fire technical (6 questions)

1. What port does PaymentOrchestrator run on? **8086**
2. What Kafka topic triggers settlement? **`bill.batch.ready`**
3. What state follows FUNDS_HELD? **BATCHED** (on `billpay.enqueued`)
4. Which client debits the account — AccountClient or AccountM2MClient? **AccountM2MClient**
5. What Auth0 claim provides customer identity? **`customer_id` (app_metadata)**
6. What HTTP status does bill pay return immediately? **202 Accepted**

---

## Cross-reference

| Topic | Complete Guide section | This document section |
|-------|------------------------|----------------------|
| What exists | Sections 1–13 | — |
| Known gaps (brief) | 11.8, 13.2 | Section 1 (expanded) |
| How to build missing pieces | — | Sections 2–3 |
| Risks and critique | — | Sections 4–6 |
| Roadmap | 13.2 (list) | Section 7 (phased) |
| Interview prep | — | Section 8 |

---

*End of BankStack Gaps, Roadmap, and Interview Guide*
