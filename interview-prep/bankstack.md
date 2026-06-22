# BankStack (MockBank) — Architecture & Interview Guide

> Canadian digital banking reference platform — 9 microservices, Kafka bill-pay saga, Auth0, ISO 20022.

## Architecture patterns

## 3. Architecture Patterns and Design Principles

### 3.1 Microservices with database-per-service

Every runnable service owns its PostgreSQL database and schema. There is **no shared database** and **no cross-service JPA joins**. Schema is managed via Hibernate `ddl-auto`:

- **Dev**: `update` (auto-create/alter tables)
- **Prod** (some services): `validate`
- **No Flyway or Liquibase** — production would need external schema management

### 3.2 Standard layering

```mermaid
flowchart TB
  Controller["@RestController"] --> Service["@Service"]
  Service --> Repository["JpaRepository"]
  Service --> FeignClient["@FeignClient"]
  Service --> KafkaProducer["KafkaTemplate"]
  KafkaConsumer["@KafkaListener"] --> Service
  Repository --> Entity["@Entity"]
```

Convention: all REST APIs are versioned under `/api/v1`.

### 3.3 Zero-trust security

Each HTTP-facing microservice independently validates JWT access tokens via `commons-security`. No API gateway performs auth on behalf of services. Every request is verified against Auth0 JWKS (RS256), issuer, and audience.

### 3.4 Transactional Outbox pattern

Used in **PaymentOrchestrator** to guarantee consistency between database writes and Kafka publishes:

1. Within a single `@Transactional` method, save business state (`Payment`) and an `Outbox` row with state `PENDING`
2. `OutboxPublisher` runs on a schedule (`fixedDelayMs: 5000`), reads pending rows, publishes to Kafka, marks `PUBLISHED` or `FAILED`

This prevents the "DB committed but Kafka message lost" failure mode.

### 3.5 Saga-style bill payment

Bill payment is an asynchronous state machine spanning multiple services:

```
FUNDS_HELD → BATCHED → SUBMITTED → POSTED | FAILED
```

Each transition is driven by Kafka events. Final account debit or hold release happens in `StatusConsumer` when `billpay.status` arrives.

### 3.6 Idempotency

Two mechanisms:

1. **HTTP `Idempotency-Key` header** — required for bill pay; optional for account create and holds
2. **DB unique constraints** — `idempotency_key` on payments, `requestFingerprint` on accounts/customers/holds

Retries with the same key return the original response without duplicate side effects.

### 3.7 Optimistic locking

JPA `@Version` on `Account`, `Customer`, and `Transaction`. HTTP clients send `If-Match` / receive `ETag` headers. Stale versions throw `VersionMismatchException` → HTTP 409.

### 3.8 Event deduplication

`PaymentOrchestrator` maintains a `processed_events` table. Each Kafka consumer checks `(handler, eventId)` before processing to handle at-least-once delivery.

### 3.9 Token propagation patterns

| Pattern | When | Implementation |
|---------|------|----------------|
| User JWT relay | Customer-initiated calls chain through services | `FeignTokenRelayConfig` forwards `Authorization: Bearer` |
| M2M client_credentials | System operations (debit, release hold) | `FeignM2MOAuth2Config` in PaymentOrchestrator |

---

## Bill payment saga (end-to-end)

### 6.3 Bill payment saga (primary flow)

```mermaid
sequenceDiagram
  participant Client
  participant PO as PaymentOrchestrator
  participant BS as BillerService
  participant AS as AccountService
  participant OB as OutboxPublisher
  participant KF as Kafka
  participant BPW as BillPayWorker
  participant SS as SettlementService
  participant C1 as Central1_Mock

  Client->>PO: POST /payments/billpay
  PO->>BS: GET /billers/{ref}/active
  PO->>AS: POST /accounts/{id}/holds
  PO->>PO: Save Payment FUNDS_HELD + Outbox PENDING
  PO-->>Client: 202 Accepted

  OB->>KF: billpay.requested
  KF->>BPW: consume
  BPW->>BPW: Add to Batch
  BPW->>KF: billpay.enqueued
  BPW->>KF: bill.batch.ready

  KF->>PO: billpay.enqueued
  Note over PO: state=BATCHED

  KF->>SS: bill.batch.ready
  SS->>SS: Build pain.001 stub
  SS->>C1: upload stub
  SS->>KF: bill.batch.submitted

  KF->>PO: bill.batch.submitted
  Note over PO: state=SUBMITTED

  C1->>KF: central1.pain002
  KF->>SS: consume pain002
  SS->>KF: billpay.status per payment

  KF->>PO: billpay.status
  alt POSTED
    PO->>AS: releaseHold + debit M2M
    Note over PO: state=POSTED
  else FAILED
    PO->>AS: releaseHold M2M
    Note over PO: state=FAILED
  end
```

**Business states:** `FUNDS_HELD` → `BATCHED` → `SUBMITTED` → `POSTED` | `FAILED`

**Error handling:** Settlement retries up to 3 times, then DLQ. PaymentOrchestrator deduplicates via `processed_events`.

---

---

## Interview questions

# System design (12 questions)

## Q1: Design a bill payment system for a digital bank.

### Answer

This is a system-design question about **Design a bill payment system for a digital bank.**. A strong answer names components, data flows, consistency boundaries, and failure handling — grounded in how BankStack (MockBank) actually models the problem.

**In BankStack:** PaymentOrchestrator saga, Kafka topics, hold → batch → settlement → debit. Use this as the anchor when whiteboarding — mention concrete service names, ports, or tables where you know them (e.g. PaymentOrchestrator on **8086**, AccountService **8084**, Kafka topics from Section 8 of the complete guide).

Extend the answer with: what happens on partial failure, how you'd test it, and what you'd improve first in the repo (tests, Flyway, PaymentController scopes, outbox DLQ).

---

## Q2: How would you handle duplicate payment requests from a mobile client?

### Answer

This is a system-design question about **How would you handle duplicate payment requests from a mobile client**. A strong answer names components, data flows, consistency boundaries, and failure handling — grounded in how BankStack (MockBank) actually models the problem.

**In BankStack:** `Idempotency-Key` on `PaymentController`, unique `idempotency_key` on `Payment` entity. Use this as the anchor when whiteboarding — mention concrete service names, ports, or tables where you know them (e.g. PaymentOrchestrator on **8086**, AccountService **8084**, Kafka topics from Section 8 of the complete guide).

Extend the answer with: what happens on partial failure, how you'd test it, and what you'd improve first in the repo (tests, Flyway, PaymentController scopes, outbox DLQ).

---

## Q3: Design idempotent APIs for money movement.

### Answer

This is a system-design question about **Design idempotent APIs for money movement.**. A strong answer names components, data flows, consistency boundaries, and failure handling — grounded in how BankStack (MockBank) actually models the problem.

**In BankStack:** `requestFingerprint` on Account/Customer create, hold fingerprint, `processed_events`. Use this as the anchor when whiteboarding — mention concrete service names, ports, or tables where you know them (e.g. PaymentOrchestrator on **8086**, AccountService **8084**, Kafka topics from Section 8 of the complete guide).

Extend the answer with: what happens on partial failure, how you'd test it, and what you'd improve first in the repo (tests, Flyway, PaymentController scopes, outbox DLQ).

---

## Q4: API gateway vs service mesh for microservices — which for this bank?

### Answer

**Question:** API gateway vs service mesh for microservices — which for this bank?

This comes up in system design (12 questions) interviews for Java/fintech backends. The answer below builds from first principles, then maps to BankStack's codebase.

**In BankStack:** 9 services, zero-trust per-service JWT today; gateway for routing + rate limit. Use this as the anchor when whiteboarding — mention concrete service names, ports, or tables where you know them (e.g. PaymentOrchestrator on **8086**, AccountService **8084**, Kafka topics from Section 8 of the complete guide).

Nine services, **database-per-service**, **polyrepo** (14 Git repos — commons via `mvn install`). Sync **OpenFeign** for hold placement; **Kafka** for async batch/settlement. No API gateway in repo today — SPA would call ports directly (gap). Trade-off: ops complexity vs team autonomy; appropriate for learning, heavy for a 2-person team in production.

---

## Q5: How do you design for 4 PM settlement cutoff with intraday batching?

### Answer

This is a system-design question about **How do you design for 4 PM settlement cutoff with intraday batching**. A strong answer names components, data flows, consistency boundaries, and failure handling — grounded in how BankStack (MockBank) actually models the problem.

**In BankStack:** BillPayWorker `batch.threshold` vs scheduled cutoff in use case. Use this as the anchor when whiteboarding — mention concrete service names, ports, or tables where you know them (e.g. PaymentOrchestrator on **8086**, AccountService **8084**, Kafka topics from Section 8 of the complete guide).

Extend the answer with: what happens on partial failure, how you'd test it, and what you'd improve first in the repo (tests, Flyway, PaymentController scopes, outbox DLQ).

---

## Q6: Design a customer onboarding flow with KYC and login.

### Answer

This is a system-design question about **Design a customer onboarding flow with KYC and login.**. A strong answer names components, data flows, consistency boundaries, and failure handling — grounded in how BankStack (MockBank) actually models the problem.

**In BankStack:** CustomerService → AuthUser → Auth0; `SecurityUseCase.txt`. Use this as the anchor when whiteboarding — mention concrete service names, ports, or tables where you know them (e.g. PaymentOrchestrator on **8086**, AccountService **8084**, Kafka topics from Section 8 of the complete guide).

Extend the answer with: what happens on partial failure, how you'd test it, and what you'd improve first in the repo (tests, Flyway, PaymentController scopes, outbox DLQ).

---

## Q7: How would you add EFT (external bank transfers) to this platform?

### Answer

This is a system-design question about **How would you add EFT (external bank transfers) to this platform**. A strong answer names components, data flows, consistency boundaries, and failure handling — grounded in how BankStack (MockBank) actually models the problem.

**In BankStack:** EFTService/EFTWorker README TODOs, mirror bill-pay Kafka pattern. Use this as the anchor when whiteboarding — mention concrete service names, ports, or tables where you know them (e.g. PaymentOrchestrator on **8086**, AccountService **8084**, Kafka topics from Section 8 of the complete guide).

Extend the answer with: what happens on partial failure, how you'd test it, and what you'd improve first in the repo (tests, Flyway, PaymentController scopes, outbox DLQ).

---

## Q8: Design a reconciliation system between internal ledger and payment rail.

### Answer

This is a system-design question about **Design a reconciliation system between internal ledger and payment rail.**. A strong answer names components, data flows, consistency boundaries, and failure handling — grounded in how BankStack (MockBank) actually models the problem.

**In BankStack:** `account_transaction` vs `payments` POSTED vs PAIN.002. Use this as the anchor when whiteboarding — mention concrete service names, ports, or tables where you know them (e.g. PaymentOrchestrator on **8086**, AccountService **8084**, Kafka topics from Section 8 of the complete guide).

Extend the answer with: what happens on partial failure, how you'd test it, and what you'd improve first in the repo (tests, Flyway, PaymentController scopes, outbox DLQ).

---

## Q9: How do you scale read-heavy account balance queries?

### Answer

**Question:** How do you scale read-heavy account balance queries?

This comes up in system design (12 questions) interviews for Java/fintech backends. The answer below builds from first principles, then maps to BankStack's codebase.

**In BankStack:** `AccountService.getBalance()`, holds calculation, caching/replica trade-off. Use this as the anchor when whiteboarding — mention concrete service names, ports, or tables where you know them (e.g. PaymentOrchestrator on **8086**, AccountService **8084**, Kafka topics from Section 8 of the complete guide).

Money correctness uses **BigDecimal**, never double. **Available balance** = ledger balance minus active holds. Bill pay places a **hold** synchronously via Feign before async saga steps; POSTED triggers M2M **debit** + hold release. Account updates use JPA **@Version** with HTTP **If-Match/ETag** — stale writes return 409. Honest gap: StatusConsumer may release hold before debit succeeds — a production bug to fix and worth mentioning in interviews.

---

## Q10: Design multi-region deployment for a bank.

### Answer

This is a system-design question about **Design multi-region deployment for a bank.**. A strong answer names components, data flows, consistency boundaries, and failure handling — grounded in how BankStack (MockBank) actually models the problem.

**In BankStack:** Kafka replication, DB per region, idempotency across regions challenge. Use this as the anchor when whiteboarding — mention concrete service names, ports, or tables where you know them (e.g. PaymentOrchestrator on **8086**, AccountService **8084**, Kafka topics from Section 8 of the complete guide).

Production readiness gaps (good interview honesty): no **Flyway** (Hibernate ddl-auto), minimal tests (~8 smoke), partial Docker coverage, secrets in YAML placeholders. P0 fix list: migrations, Testcontainers saga tests, docker-compose, CI on all repos.

---

## Q11: How would you migrate from monolith to the BankStack microservices?

### Answer

This is a system-design question about **How would you migrate from monolith to the BankStack microservices**. A strong answer names components, data flows, consistency boundaries, and failure handling — grounded in how BankStack (MockBank) actually models the problem.

**In BankStack:** Strangler fig, extract Account then Payment, dual-write period. Use this as the anchor when whiteboarding — mention concrete service names, ports, or tables where you know them (e.g. PaymentOrchestrator on **8086**, AccountService **8084**, Kafka topics from Section 8 of the complete guide).

Nine services, **database-per-service**, **polyrepo** (14 Git repos — commons via `mvn install`). Sync **OpenFeign** for hold placement; **Kafka** for async batch/settlement. No API gateway in repo today — SPA would call ports directly (gap). Trade-off: ops complexity vs team autonomy; appropriate for learning, heavy for a 2-person team in production.

---

## Q12: Design an audit trail for financial compliance.

### Answer

This is a system-design question about **Design an audit trail for financial compliance.**. A strong answer names components, data flows, consistency boundaries, and failure handling — grounded in how BankStack (MockBank) actually models the problem.

**In BankStack:** Missing today; `Transaction` ledger as partial audit; immutable `audit.events` proposal. Use this as the anchor when whiteboarding — mention concrete service names, ports, or tables where you know them (e.g. PaymentOrchestrator on **8086**, AccountService **8084**, Kafka topics from Section 8 of the complete guide).

Extend the answer with: what happens on partial failure, how you'd test it, and what you'd improve first in the repo (tests, Flyway, PaymentController scopes, outbox DLQ).

---

# Microservices (10 questions)

## Q13: Why database-per-service in this architecture?

### Answer

**Question:** Why database-per-service in this architecture?

This comes up in microservices (10 questions) interviews for Java/fintech backends. The answer below builds from first principles, then maps to BankStack's codebase.

**In BankStack:** 9 separate PostgreSQL DBs; no cross-service joins. Use this as the anchor when whiteboarding — mention concrete service names, ports, or tables where you know them (e.g. PaymentOrchestrator on **8086**, AccountService **8084**, Kafka topics from Section 8 of the complete guide).

Extend the answer with: what happens on partial failure, how you'd test it, and what you'd improve first in the repo (tests, Flyway, PaymentController scopes, outbox DLQ).

---

## Q14: When should services use REST vs Kafka?

### Answer

**Question:** When should services use REST vs Kafka?

This comes up in microservices (10 questions) interviews for Java/fintech backends. The answer below builds from first principles, then maps to BankStack's codebase.

**In BankStack:** Sync Feign for hold validation; Kafka for async batch/settlement. Use this as the anchor when whiteboarding — mention concrete service names, ports, or tables where you know them (e.g. PaymentOrchestrator on **8086**, AccountService **8084**, Kafka topics from Section 8 of the complete guide).

Kafka gives **at-least-once** delivery by default. BankStack combines: (1) **transactional outbox** in PaymentOrchestrator — payment row + outbox row in one DB transaction, then OutboxPublisher every 5s; (2) **Idempotency-Key** on HTTP; (3) **processed_events** table so consumers skip duplicate eventIds. True exactly-once across HTTP + two databases + Kafka is not attempted — idempotency at each layer is the pragmatic fix.

---

## Q15: How do you handle partial failures in a payment saga?

### Answer

**Question:** How do you handle partial failures in a payment saga?

This comes up in microservices (10 questions) interviews for Java/fintech backends. The answer below builds from first principles, then maps to BankStack's codebase.

**In BankStack:** `StatusConsumer` release/debit; settlement retry/DLQ; stuck FUNDS_HELD. Use this as the anchor when whiteboarding — mention concrete service names, ports, or tables where you know them (e.g. PaymentOrchestrator on **8086**, AccountService **8084**, Kafka topics from Section 8 of the complete guide).

Extend the answer with: what happens on partial failure, how you'd test it, and what you'd improve first in the repo (tests, Flyway, PaymentController scopes, outbox DLQ).

---

## Q16: Polyrepo vs monorepo for 9 services?

### Answer

**Question:** Polyrepo vs monorepo for 9 services?

This comes up in microservices (10 questions) interviews for Java/fintech backends. The answer below builds from first principles, then maps to BankStack's codebase.

**In BankStack:** BankStack09 GitHub org, commons `mvn install` pain. Use this as the anchor when whiteboarding — mention concrete service names, ports, or tables where you know them (e.g. PaymentOrchestrator on **8086**, AccountService **8084**, Kafka topics from Section 8 of the complete guide).

Nine services, **database-per-service**, **polyrepo** (14 Git repos — commons via `mvn install`). Sync **OpenFeign** for hold placement; **Kafka** for async batch/settlement. No API gateway in repo today — SPA would call ports directly (gap). Trade-off: ops complexity vs team autonomy; appropriate for learning, heavy for a 2-person team in production.

---

## Q17: What are the boundaries between PaymentOrchestrator, BillPayWorker, and Settlement?

### Answer

**Question:** What are the boundaries between PaymentOrchestrator, BillPayWorker, and Settlement?

This comes up in microservices (10 questions) interviews for Java/fintech backends. The answer below builds from first principles, then maps to BankStack's codebase.

**In BankStack:** Orchestration vs batching vs rail integration. Use this as the anchor when whiteboarding — mention concrete service names, ports, or tables where you know them (e.g. PaymentOrchestrator on **8086**, AccountService **8084**, Kafka topics from Section 8 of the complete guide).

Extend the answer with: what happens on partial failure, how you'd test it, and what you'd improve first in the repo (tests, Flyway, PaymentController scopes, outbox DLQ).

---

## Q18: How do you version shared libraries (commons-dto) without breaking consumers?

### Answer

**Question:** How do you version shared libraries (commons-dto) without breaking consumers?

This comes up in microservices (10 questions) interviews for Java/fintech backends. The answer below builds from first principles, then maps to BankStack's codebase.

**In BankStack:** Semantic versioning, BOM, backward-compatible DTO changes. Use this as the anchor when whiteboarding — mention concrete service names, ports, or tables where you know them (e.g. PaymentOrchestrator on **8086**, AccountService **8084**, Kafka topics from Section 8 of the complete guide).

Extend the answer with: what happens on partial failure, how you'd test it, and what you'd improve first in the repo (tests, Flyway, PaymentController scopes, outbox DLQ).

---

## Q19: What is the danger of synchronous Feign calls in a saga?

### Answer

**Question:** What is the danger of synchronous Feign calls in a saga?

This comes up in microservices (10 questions) interviews for Java/fintech backends. The answer below builds from first principles, then maps to BankStack's codebase.

**In BankStack:** `BillPayOrchestrator` → AccountService hold blocks on Account outage. Use this as the anchor when whiteboarding — mention concrete service names, ports, or tables where you know them (e.g. PaymentOrchestrator on **8086**, AccountService **8084**, Kafka topics from Section 8 of the complete guide).

Nine services, **database-per-service**, **polyrepo** (14 Git repos — commons via `mvn install`). Sync **OpenFeign** for hold placement; **Kafka** for async batch/settlement. No API gateway in repo today — SPA would call ports directly (gap). Trade-off: ops complexity vs team autonomy; appropriate for learning, heavy for a 2-person team in production.

---

## Q20: How would you implement a strangler pattern to extract AccountService from a monolith?

### Answer

This is a system-design question about **How would you implement a strangler pattern to extract AccountService from a monolith**. A strong answer names components, data flows, consistency boundaries, and failure handling — grounded in how BankStack (MockBank) actually models the problem.

**In BankStack:** Account entity, API compatibility with `accounts-api.yaml`. Use this as the anchor when whiteboarding — mention concrete service names, ports, or tables where you know them (e.g. PaymentOrchestrator on **8086**, AccountService **8084**, Kafka topics from Section 8 of the complete guide).

Extend the answer with: what happens on partial failure, how you'd test it, and what you'd improve first in the repo (tests, Flyway, PaymentController scopes, outbox DLQ).

---

## Q21: How do you handle data consistency without distributed transactions?

### Answer

**Question:** How do you handle data consistency without distributed transactions?

This comes up in microservices (10 questions) interviews for Java/fintech backends. The answer below builds from first principles, then maps to BankStack's codebase.

**In BankStack:** Outbox, idempotency, eventual consistency, compensation. Use this as the anchor when whiteboarding — mention concrete service names, ports, or tables where you know them (e.g. PaymentOrchestrator on **8086**, AccountService **8084**, Kafka topics from Section 8 of the complete guide).

Extend the answer with: what happens on partial failure, how you'd test it, and what you'd improve first in the repo (tests, Flyway, PaymentController scopes, outbox DLQ).

---

## Q22: What services should NOT be microservices?

### Answer

**Question:** What services should NOT be microservices?

This comes up in microservices (10 questions) interviews for Java/fintech backends. The answer below builds from first principles, then maps to BankStack's codebase.

**In BankStack:** AuthUser could be module; Settlement justifies separation due to rail integration. Use this as the anchor when whiteboarding — mention concrete service names, ports, or tables where you know them (e.g. PaymentOrchestrator on **8086**, AccountService **8084**, Kafka topics from Section 8 of the complete guide).

Nine services, **database-per-service**, **polyrepo** (14 Git repos — commons via `mvn install`). Sync **OpenFeign** for hold placement; **Kafka** for async batch/settlement. No API gateway in repo today — SPA would call ports directly (gap). Trade-off: ops complexity vs team autonomy; appropriate for learning, heavy for a 2-person team in production.

---

# Event-driven architecture and Kafka (10 questions)

## Q23: Explain the transactional outbox pattern.

### Answer

**Question:** Explain the transactional outbox pattern.

This comes up in event-driven architecture and kafka (10 questions) interviews for Java/fintech backends. The answer below builds from first principles, then maps to BankStack's codebase.

**In BankStack:** `Outbox` entity + `OutboxPublisher` scheduled job. Use this as the anchor when whiteboarding — mention concrete service names, ports, or tables where you know them (e.g. PaymentOrchestrator on **8086**, AccountService **8084**, Kafka topics from Section 8 of the complete guide).

Kafka gives **at-least-once** delivery by default. BankStack combines: (1) **transactional outbox** in PaymentOrchestrator — payment row + outbox row in one DB transaction, then OutboxPublisher every 5s; (2) **Idempotency-Key** on HTTP; (3) **processed_events** table so consumers skip duplicate eventIds. True exactly-once across HTTP + two databases + Kafka is not attempted — idempotency at each layer is the pragmatic fix.

---

## Q24: How does at-least-once delivery affect payment processing?

### Answer

**Question:** How does at-least-once delivery affect payment processing?

This comes up in event-driven architecture and kafka (10 questions) interviews for Java/fintech backends. The answer below builds from first principles, then maps to BankStack's codebase.

**In BankStack:** `processed_events` dedup in EnqueuedConsumer, StatusConsumer. Use this as the anchor when whiteboarding — mention concrete service names, ports, or tables where you know them (e.g. PaymentOrchestrator on **8086**, AccountService **8084**, Kafka topics from Section 8 of the complete guide).

Kafka gives **at-least-once** delivery by default. BankStack combines: (1) **transactional outbox** in PaymentOrchestrator — payment row + outbox row in one DB transaction, then OutboxPublisher every 5s; (2) **Idempotency-Key** on HTTP; (3) **processed_events** table so consumers skip duplicate eventIds. True exactly-once across HTTP + two databases + Kafka is not attempted — idempotency at each layer is the pragmatic fix.

---

## Q25: Design Kafka topics for the bill pay pipeline.

### Answer

This is a system-design question about **Design Kafka topics for the bill pay pipeline.**. A strong answer names components, data flows, consistency boundaries, and failure handling — grounded in how BankStack (MockBank) actually models the problem.

**In BankStack:** `billpay.requested` through `billpay.status` table in Complete Guide Section 8. Use this as the anchor when whiteboarding — mention concrete service names, ports, or tables where you know them (e.g. PaymentOrchestrator on **8086**, AccountService **8084**, Kafka topics from Section 8 of the complete guide).

Kafka gives **at-least-once** delivery by default. BankStack combines: (1) **transactional outbox** in PaymentOrchestrator — payment row + outbox row in one DB transaction, then OutboxPublisher every 5s; (2) **Idempotency-Key** on HTTP; (3) **processed_events** table so consumers skip duplicate eventIds. True exactly-once across HTTP + two databases + Kafka is not attempted — idempotency at each layer is the pragmatic fix.

---

## Q26: What is a DLQ and when do you use it?

### Answer

**Question:** What is a DLQ and when do you use it?

This comes up in event-driven architecture and kafka (10 questions) interviews for Java/fintech backends. The answer below builds from first principles, then maps to BankStack's codebase.

**In BankStack:** `bill.batch.dlq` in Settlement; missing in BillPayWorker. Use this as the anchor when whiteboarding — mention concrete service names, ports, or tables where you know them (e.g. PaymentOrchestrator on **8086**, AccountService **8084**, Kafka topics from Section 8 of the complete guide).

Extend the answer with: what happens on partial failure, how you'd test it, and what you'd improve first in the repo (tests, Flyway, PaymentController scopes, outbox DLQ).

---

## Q27: How do you handle poison messages?

### Answer

**Question:** How do you handle poison messages?

This comes up in event-driven architecture and kafka (10 questions) interviews for Java/fintech backends. The answer below builds from first principles, then maps to BankStack's codebase.

**In BankStack:** `BillPayRequestedListener` rethrows — discuss DefaultErrorHandler. Use this as the anchor when whiteboarding — mention concrete service names, ports, or tables where you know them (e.g. PaymentOrchestrator on **8086**, AccountService **8084**, Kafka topics from Section 8 of the complete guide).

Extend the answer with: what happens on partial failure, how you'd test it, and what you'd improve first in the repo (tests, Flyway, PaymentController scopes, outbox DLQ).

---

## Q28: Kafka vs RabbitMQ for this use case?

### Answer

**Question:** Kafka vs RabbitMQ for this use case?

This comes up in event-driven architecture and kafka (10 questions) interviews for Java/fintech backends. The answer below builds from first principles, then maps to BankStack's codebase.

**In BankStack:** High throughput batching, replay, log retention for audit. Use this as the anchor when whiteboarding — mention concrete service names, ports, or tables where you know them (e.g. PaymentOrchestrator on **8086**, AccountService **8084**, Kafka topics from Section 8 of the complete guide).

Kafka gives **at-least-once** delivery by default. BankStack combines: (1) **transactional outbox** in PaymentOrchestrator — payment row + outbox row in one DB transaction, then OutboxPublisher every 5s; (2) **Idempotency-Key** on HTTP; (3) **processed_events** table so consumers skip duplicate eventIds. True exactly-once across HTTP + two databases + Kafka is not attempted — idempotency at each layer is the pragmatic fix.

---

## Q29: How do you ensure ordering of payment events?

### Answer

**Question:** How do you ensure ordering of payment events?

This comes up in event-driven architecture and kafka (10 questions) interviews for Java/fintech backends. The answer below builds from first principles, then maps to BankStack's codebase.

**In BankStack:** Partition key = paymentId/batchId in `kafka.send()`. Use this as the anchor when whiteboarding — mention concrete service names, ports, or tables where you know them (e.g. PaymentOrchestrator on **8086**, AccountService **8084**, Kafka topics from Section 8 of the complete guide).

Extend the answer with: what happens on partial failure, how you'd test it, and what you'd improve first in the repo (tests, Flyway, PaymentController scopes, outbox DLQ).

---

## Q30: What are the risks of JSON events without schema registry?

### Answer

**Question:** What are the risks of JSON events without schema registry?

This comes up in event-driven architecture and kafka (10 questions) interviews for Java/fintech backends. The answer below builds from first principles, then maps to BankStack's codebase.

**In BankStack:** `BillBatchReady` vs `BillBatchReadyEvent` duplication. Use this as the anchor when whiteboarding — mention concrete service names, ports, or tables where you know them (e.g. PaymentOrchestrator on **8086**, AccountService **8084**, Kafka topics from Section 8 of the complete guide).

Extend the answer with: what happens on partial failure, how you'd test it, and what you'd improve first in the repo (tests, Flyway, PaymentController scopes, outbox DLQ).

---

## Q31: How would you test Kafka consumers?

### Answer

This is a system-design question about **How would you test Kafka consumers**. A strong answer names components, data flows, consistency boundaries, and failure handling — grounded in how BankStack (MockBank) actually models the problem.

**In BankStack:** Testcontainers Kafka, embed consumer in `@SpringBootTest`. Use this as the anchor when whiteboarding — mention concrete service names, ports, or tables where you know them (e.g. PaymentOrchestrator on **8086**, AccountService **8084**, Kafka topics from Section 8 of the complete guide).

Kafka gives **at-least-once** delivery by default. BankStack combines: (1) **transactional outbox** in PaymentOrchestrator — payment row + outbox row in one DB transaction, then OutboxPublisher every 5s; (2) **Idempotency-Key** on HTTP; (3) **processed_events** table so consumers skip duplicate eventIds. True exactly-once across HTTP + two databases + Kafka is not attempted — idempotency at each layer is the pragmatic fix.

---

## Q32: Explain choreography vs orchestration in this bill pay flow.

### Answer

**Question:** Explain choreography vs orchestration in this bill pay flow.

This comes up in event-driven architecture and kafka (10 questions) interviews for Java/fintech backends. The answer below builds from first principles, then maps to BankStack's codebase.

**In BankStack:** Orchestrator coordinates; workers choreograph via events. Use this as the anchor when whiteboarding — mention concrete service names, ports, or tables where you know them (e.g. PaymentOrchestrator on **8086**, AccountService **8084**, Kafka topics from Section 8 of the complete guide).

Extend the answer with: what happens on partial failure, how you'd test it, and what you'd improve first in the repo (tests, Flyway, PaymentController scopes, outbox DLQ).

---

# Security (10 questions)

## Q33: What is zero-trust in the context of this API mesh?

### Answer

**Question:** What is zero-trust in the context of this API mesh?

This comes up in security (10 questions) interviews for Java/fintech backends. The answer below builds from first principles, then maps to BankStack's codebase.

**In BankStack:** `DefaultSecurityConfig` — each service validates JWT. Use this as the anchor when whiteboarding — mention concrete service names, ports, or tables where you know them (e.g. PaymentOrchestrator on **8086**, AccountService **8084**, Kafka topics from Section 8 of the complete guide).

Extend the answer with: what happens on partial failure, how you'd test it, and what you'd improve first in the repo (tests, Flyway, PaymentController scopes, outbox DLQ).

---

## Q34: Explain M2M client_credentials vs user JWT relay.

### Answer

**Question:** Explain M2M client_credentials vs user JWT relay.

This comes up in security (10 questions) interviews for Java/fintech backends. The answer below builds from first principles, then maps to BankStack's codebase.

**In BankStack:** `AccountM2MClient` vs `AccountClient` + `FeignTokenRelayConfig`. Use this as the anchor when whiteboarding — mention concrete service names, ports, or tables where you know them (e.g. PaymentOrchestrator on **8086**, AccountService **8084**, Kafka topics from Section 8 of the complete guide).

BankStack uses **zero-trust**: every service validates Auth0 JWT via JWKS (RS256). User-initiated chains use **JWT relay** on Feign; system steps (Kafka consumer debit) use **M2M client_credentials** via AccountM2MClient. Scopes follow FDX naming (`fdx:accounts.read`, etc.). Gap: PaymentController lacks `@PreAuthorize('SCOPE_fdx:bill.write')` today.

---

## Q35: How does Auth0 RBAC map to Spring `@PreAuthorize`?

### Answer

**Question:** How does Auth0 RBAC map to Spring `@PreAuthorize`?

This comes up in security (10 questions) interviews for Java/fintech backends. The answer below builds from first principles, then maps to BankStack's codebase.

**In BankStack:** `JwtToAuthConverter` → `SCOPE_fdx:accounts.read`. Use this as the anchor when whiteboarding — mention concrete service names, ports, or tables where you know them (e.g. PaymentOrchestrator on **8086**, AccountService **8084**, Kafka topics from Section 8 of the complete guide).

BankStack uses **zero-trust**: every service validates Auth0 JWT via JWKS (RS256). User-initiated chains use **JWT relay** on Feign; system steps (Kafka consumer debit) use **M2M client_credentials** via AccountM2MClient. Scopes follow FDX naming (`fdx:accounts.read`, etc.). Gap: PaymentController lacks `@PreAuthorize('SCOPE_fdx:bill.write')` today.

---

## Q36: What are the risks of a public `POST /customers` endpoint?

### Answer

**Question:** What are the risks of a public `POST /customers` endpoint?

This comes up in security (10 questions) interviews for Java/fintech backends. The answer below builds from first principles, then maps to BankStack's codebase.

**In BankStack:** `CustomerController.createCustomer` — spam, fake registrations. Use this as the anchor when whiteboarding — mention concrete service names, ports, or tables where you know them (e.g. PaymentOrchestrator on **8086**, AccountService **8084**, Kafka topics from Section 8 of the complete guide).

Extend the answer with: what happens on partial failure, how you'd test it, and what you'd improve first in the repo (tests, Flyway, PaymentController scopes, outbox DLQ).

---

## Q37: Where is `customer_id` stored in the JWT and how is it read?

### Answer

**Question:** Where is `customer_id` stored in the JWT and how is it read?

This comes up in security (10 questions) interviews for Java/fintech backends. The answer below builds from first principles, then maps to BankStack's codebase.

**In BankStack:** `app_metadata` in Auth0; `CurrentUser.customerId()`. Use this as the anchor when whiteboarding — mention concrete service names, ports, or tables where you know them (e.g. PaymentOrchestrator on **8086**, AccountService **8084**, Kafka topics from Section 8 of the complete guide).

BankStack uses **zero-trust**: every service validates Auth0 JWT via JWKS (RS256). User-initiated chains use **JWT relay** on Feign; system steps (Kafka consumer debit) use **M2M client_credentials** via AccountM2MClient. Scopes follow FDX naming (`fdx:accounts.read`, etc.). Gap: PaymentController lacks `@PreAuthorize('SCOPE_fdx:bill.write')` today.

---

## Q38: Why should PaymentOrchestrator have `fdx:bill.write` scope?

### Answer

**Question:** Why should PaymentOrchestrator have `fdx:bill.write` scope?

This comes up in security (10 questions) interviews for Java/fintech backends. The answer below builds from first principles, then maps to BankStack's codebase.

**In BankStack:** Missing `@PreAuthorize` today — any authenticated user can pay. Use this as the anchor when whiteboarding — mention concrete service names, ports, or tables where you know them (e.g. PaymentOrchestrator on **8086**, AccountService **8084**, Kafka topics from Section 8 of the complete guide).

BankStack uses **zero-trust**: every service validates Auth0 JWT via JWKS (RS256). User-initiated chains use **JWT relay** on Feign; system steps (Kafka consumer debit) use **M2M client_credentials** via AccountM2MClient. Scopes follow FDX naming (`fdx:accounts.read`, etc.). Gap: PaymentController lacks `@PreAuthorize('SCOPE_fdx:bill.write')` today.

---

## Q39: How do you rotate M2M client secrets without downtime?

### Answer

**Question:** How do you rotate M2M client secrets without downtime?

This comes up in security (10 questions) interviews for Java/fintech backends. The answer below builds from first principles, then maps to BankStack's codebase.

**In BankStack:** `account-m2m` registration in PaymentOrchestrator YAML. Use this as the anchor when whiteboarding — mention concrete service names, ports, or tables where you know them (e.g. PaymentOrchestrator on **8086**, AccountService **8084**, Kafka topics from Section 8 of the complete guide).

BankStack uses **zero-trust**: every service validates Auth0 JWT via JWKS (RS256). User-initiated chains use **JWT relay** on Feign; system steps (Kafka consumer debit) use **M2M client_credentials** via AccountM2MClient. Scopes follow FDX naming (`fdx:accounts.read`, etc.). Gap: PaymentController lacks `@PreAuthorize('SCOPE_fdx:bill.write')` today.

---

## Q40: What is PKCE and why for SPA?

### Answer

**Question:** What is PKCE and why for SPA?

This comes up in security (10 questions) interviews for Java/fintech backends. The answer below builds from first principles, then maps to BankStack's codebase.

**In BankStack:** `SecurityUseCase.txt` — no public client secret. Use this as the anchor when whiteboarding — mention concrete service names, ports, or tables where you know them (e.g. PaymentOrchestrator on **8086**, AccountService **8084**, Kafka topics from Section 8 of the complete guide).

BankStack uses **zero-trust**: every service validates Auth0 JWT via JWKS (RS256). User-initiated chains use **JWT relay** on Feign; system steps (Kafka consumer debit) use **M2M client_credentials** via AccountM2MClient. Scopes follow FDX naming (`fdx:accounts.read`, etc.). Gap: PaymentController lacks `@PreAuthorize('SCOPE_fdx:bill.write')` today.

---

## Q41: How would you implement rate limiting for registration?

### Answer

This is a system-design question about **How would you implement rate limiting for registration**. A strong answer names components, data flows, consistency boundaries, and failure handling — grounded in how BankStack (MockBank) actually models the problem.

**In BankStack:** Gateway or Bucket4j on CustomerService. Use this as the anchor when whiteboarding — mention concrete service names, ports, or tables where you know them (e.g. PaymentOrchestrator on **8086**, AccountService **8084**, Kafka topics from Section 8 of the complete guide).

Extend the answer with: what happens on partial failure, how you'd test it, and what you'd improve first in the repo (tests, Flyway, PaymentController scopes, outbox DLQ).

---

## Q42: SettlementService has no JWT — is that OK?

### Answer

**Question:** SettlementService has no JWT — is that OK?

This comes up in security (10 questions) interviews for Java/fintech backends. The answer below builds from first principles, then maps to BankStack's codebase.

**In BankStack:** Kafka-only worker; network policy must restrict HTTP exposure. Use this as the anchor when whiteboarding — mention concrete service names, ports, or tables where you know them (e.g. PaymentOrchestrator on **8086**, AccountService **8084**, Kafka topics from Section 8 of the complete guide).

BankStack uses **zero-trust**: every service validates Auth0 JWT via JWKS (RS256). User-initiated chains use **JWT relay** on Feign; system steps (Kafka consumer debit) use **M2M client_credentials** via AccountM2MClient. Scopes follow FDX naming (`fdx:accounts.read`, etc.). Gap: PaymentController lacks `@PreAuthorize('SCOPE_fdx:bill.write')` today.

---

# Data consistency and money (10 questions)

## Q43: Explain optimistic locking with ETag and `@Version`.

### Answer

**Question:** Explain optimistic locking with ETag and `@Version`.

This comes up in data consistency and money (10 questions) interviews for Java/fintech backends. The answer below builds from first principles, then maps to BankStack's codebase.

**In BankStack:** `Account.version`, `If-Match` on credit/debit, `VersionMismatchException`. Use this as the anchor when whiteboarding — mention concrete service names, ports, or tables where you know them (e.g. PaymentOrchestrator on **8086**, AccountService **8084**, Kafka topics from Section 8 of the complete guide).

Money correctness uses **BigDecimal**, never double. **Available balance** = ledger balance minus active holds. Bill pay places a **hold** synchronously via Feign before async saga steps; POSTED triggers M2M **debit** + hold release. Account updates use JPA **@Version** with HTTP **If-Match/ETag** — stale writes return 409. Honest gap: StatusConsumer may release hold before debit succeeds — a production bug to fix and worth mentioning in interviews.

---

## Q44: What is the difference between balance and available balance?

### Answer

**Question:** What is the difference between balance and available balance?

This comes up in data consistency and money (10 questions) interviews for Java/fintech backends. The answer below builds from first principles, then maps to BankStack's codebase.

**In BankStack:** `AccountService.getBalance()` — subtracts active holds. Use this as the anchor when whiteboarding — mention concrete service names, ports, or tables where you know them (e.g. PaymentOrchestrator on **8086**, AccountService **8084**, Kafka topics from Section 8 of the complete guide).

Money correctness uses **BigDecimal**, never double. **Available balance** = ledger balance minus active holds. Bill pay places a **hold** synchronously via Feign before async saga steps; POSTED triggers M2M **debit** + hold release. Account updates use JPA **@Version** with HTTP **If-Match/ETag** — stale writes return 409. Honest gap: StatusConsumer may release hold before debit succeeds — a production bug to fix and worth mentioning in interviews.

---

## Q45: How do holds prevent double-spend in bill pay?

### Answer

**Question:** How do holds prevent double-spend in bill pay?

This comes up in data consistency and money (10 questions) interviews for Java/fintech backends. The answer below builds from first principles, then maps to BankStack's codebase.

**In BankStack:** `placeHold` before `FUNDS_HELD`; release on fail, debit on POSTED. Use this as the anchor when whiteboarding — mention concrete service names, ports, or tables where you know them (e.g. PaymentOrchestrator on **8086**, AccountService **8084**, Kafka topics from Section 8 of the complete guide).

Money correctness uses **BigDecimal**, never double. **Available balance** = ledger balance minus active holds. Bill pay places a **hold** synchronously via Feign before async saga steps; POSTED triggers M2M **debit** + hold release. Account updates use JPA **@Version** with HTTP **If-Match/ETag** — stale writes return 409. Honest gap: StatusConsumer may release hold before debit succeeds — a production bug to fix and worth mentioning in interviews.

---

## Q46: Why not use 2PC across Account and Payment databases?

### Answer

**Question:** Why not use 2PC across Account and Payment databases?

This comes up in data consistency and money (10 questions) interviews for Java/fintech backends. The answer below builds from first principles, then maps to BankStack's codebase.

**In BankStack:** Performance, availability, microservice isolation — use saga instead. Use this as the anchor when whiteboarding — mention concrete service names, ports, or tables where you know them (e.g. PaymentOrchestrator on **8086**, AccountService **8084**, Kafka topics from Section 8 of the complete guide).

Extend the answer with: what happens on partial failure, how you'd test it, and what you'd improve first in the repo (tests, Flyway, PaymentController scopes, outbox DLQ).

---

## Q47: What happens if debit fails after hold is released?

### Answer

**Question:** What happens if debit fails after hold is released?

This comes up in data consistency and money (10 questions) interviews for Java/fintech backends. The answer below builds from first principles, then maps to BankStack's codebase.

**In BankStack:** `StatusConsumer` order — release then debit; discuss bug risk. Use this as the anchor when whiteboarding — mention concrete service names, ports, or tables where you know them (e.g. PaymentOrchestrator on **8086**, AccountService **8084**, Kafka topics from Section 8 of the complete guide).

Money correctness uses **BigDecimal**, never double. **Available balance** = ledger balance minus active holds. Bill pay places a **hold** synchronously via Feign before async saga steps; POSTED triggers M2M **debit** + hold release. Account updates use JPA **@Version** with HTTP **If-Match/ETag** — stale writes return 409. Honest gap: StatusConsumer may release hold before debit succeeds — a production bug to fix and worth mentioning in interviews.

---

## Q48: How do you prevent duplicate account creation on retry?

### Answer

**Question:** How do you prevent duplicate account creation on retry?

This comes up in data consistency and money (10 questions) interviews for Java/fintech backends. The answer below builds from first principles, then maps to BankStack's codebase.

**In BankStack:** `requestFingerprint`, `Idempotency-Key` in `AccountService.create`. Use this as the anchor when whiteboarding — mention concrete service names, ports, or tables where you know them (e.g. PaymentOrchestrator on **8086**, AccountService **8084**, Kafka topics from Section 8 of the complete guide).

Extend the answer with: what happens on partial failure, how you'd test it, and what you'd improve first in the repo (tests, Flyway, PaymentController scopes, outbox DLQ).

---

## Q49: Explain idempotency key design for payments.

### Answer

This is a system-design question about **Explain idempotency key design for payments.**. A strong answer names components, data flows, consistency boundaries, and failure handling — grounded in how BankStack (MockBank) actually models the problem.

**In BankStack:** 80-char `idempotency_key` unique constraint on `payments` table. Use this as the anchor when whiteboarding — mention concrete service names, ports, or tables where you know them (e.g. PaymentOrchestrator on **8086**, AccountService **8084**, Kafka topics from Section 8 of the complete guide).

Extend the answer with: what happens on partial failure, how you'd test it, and what you'd improve first in the repo (tests, Flyway, PaymentController scopes, outbox DLQ).

---

## Q50: How does JPA `@Transactional` work in `BillPayOrchestrator.acceptBillPay`?

### Answer

**Question:** How does JPA `@Transactional` work in `BillPayOrchestrator.acceptBillPay`?

This comes up in data consistency and money (10 questions) interviews for Java/fintech backends. The answer below builds from first principles, then maps to BankStack's codebase.

**In BankStack:** Payment + Outbox in same transaction; hold is separate service call outside TX. Use this as the anchor when whiteboarding — mention concrete service names, ports, or tables where you know them (e.g. PaymentOrchestrator on **8086**, AccountService **8084**, Kafka topics from Section 8 of the complete guide).

Extend the answer with: what happens on partial failure, how you'd test it, and what you'd improve first in the repo (tests, Flyway, PaymentController scopes, outbox DLQ).

---

## Q51: What isolation level do you need for debit operations?

### Answer

**Question:** What isolation level do you need for debit operations?

This comes up in data consistency and money (10 questions) interviews for Java/fintech backends. The answer below builds from first principles, then maps to BankStack's codebase.

**In BankStack:** Read committed + optimistic version check sufficient for most cases. Use this as the anchor when whiteboarding — mention concrete service names, ports, or tables where you know them (e.g. PaymentOrchestrator on **8086**, AccountService **8084**, Kafka topics from Section 8 of the complete guide).

Money correctness uses **BigDecimal**, never double. **Available balance** = ledger balance minus active holds. Bill pay places a **hold** synchronously via Feign before async saga steps; POSTED triggers M2M **debit** + hold release. Account updates use JPA **@Version** with HTTP **If-Match/ETag** — stale writes return 409. Honest gap: StatusConsumer may release hold before debit succeeds — a production bug to fix and worth mentioning in interviews.

---

## Q52: How would you model payment state machine in the database?

### Answer

This is a system-design question about **How would you model payment state machine in the database**. A strong answer names components, data flows, consistency boundaries, and failure handling — grounded in how BankStack (MockBank) actually models the problem.

**In BankStack:** `PaymentState` enum; illegal transitions should throw `InvalidTransitionException`. Use this as the anchor when whiteboarding — mention concrete service names, ports, or tables where you know them (e.g. PaymentOrchestrator on **8086**, AccountService **8084**, Kafka topics from Section 8 of the complete guide).

Extend the answer with: what happens on partial failure, how you'd test it, and what you'd improve first in the repo (tests, Flyway, PaymentController scopes, outbox DLQ).

---

# Fintech domain (8 questions)

## Q53: What is PAIN.001 and PAIN.002?

### Answer

**Question:** What is PAIN.001 and PAIN.002?

This comes up in fintech domain (8 questions) interviews for Java/fintech backends. The answer below builds from first principles, then maps to BankStack's codebase.

**In BankStack:** ISO 20022; `Pain001Builder`, `Pain002Message`, `handlePain002`. Use this as the anchor when whiteboarding — mention concrete service names, ports, or tables where you know them (e.g. PaymentOrchestrator on **8086**, AccountService **8084**, Kafka topics from Section 8 of the complete guide).

Canadian bill pay uses **ISO 20022** messages: **PAIN.001** (payment initiation batch) outbound, **PAIN.002** (status) inbound. **Central1** is the payment rail (stubbed in BankStack). SettlementService builds XML, uploads to mock Central1, parses PAIN.002. No card data → reduced PCI scope. FINTRAC/AML would require reporting large/transactions patterns — not implemented in the learning repo.

---

## Q54: What is Central1 in the Canadian context?

### Answer

**Question:** What is Central1 in the Canadian context?

This comes up in fintech domain (8 questions) interviews for Java/fintech backends. The answer below builds from first principles, then maps to BankStack's codebase.

**In BankStack:** Payment rail stub; `Central1Client`, mock controller. Use this as the anchor when whiteboarding — mention concrete service names, ports, or tables where you know them (e.g. PaymentOrchestrator on **8086**, AccountService **8084**, Kafka topics from Section 8 of the complete guide).

Canadian bill pay uses **ISO 20022** messages: **PAIN.001** (payment initiation batch) outbound, **PAIN.002** (status) inbound. **Central1** is the payment rail (stubbed in BankStack). SettlementService builds XML, uploads to mock Central1, parses PAIN.002. No card data → reduced PCI scope. FINTRAC/AML would require reporting large/transactions patterns — not implemented in the learning repo.

---

## Q55: When must KYC be verified before account opening?

### Answer

**Question:** When must KYC be verified before account opening?

This comes up in fintech domain (8 questions) interviews for Java/fintech backends. The answer below builds from first principles, then maps to BankStack's codebase.

**In BankStack:** `AccountsUseCase.txt` — not enforced in code today (gap). Use this as the anchor when whiteboarding — mention concrete service names, ports, or tables where you know them (e.g. PaymentOrchestrator on **8086**, AccountService **8084**, Kafka topics from Section 8 of the complete guide).

Extend the answer with: what happens on partial failure, how you'd test it, and what you'd improve first in the repo (tests, Flyway, PaymentController scopes, outbox DLQ).

---

## Q56: What is FINTRAC and how might it affect this system?

### Answer

**Question:** What is FINTRAC and how might it affect this system?

This comes up in fintech domain (8 questions) interviews for Java/fintech backends. The answer below builds from first principles, then maps to BankStack's codebase.

**In BankStack:** AML reporting for Canadian FIs; large transaction reporting. Use this as the anchor when whiteboarding — mention concrete service names, ports, or tables where you know them (e.g. PaymentOrchestrator on **8086**, AccountService **8084**, Kafka topics from Section 8 of the complete guide).

Canadian bill pay uses **ISO 20022** messages: **PAIN.001** (payment initiation batch) outbound, **PAIN.002** (status) inbound. **Central1** is the payment rail (stubbed in BankStack). SettlementService builds XML, uploads to mock Central1, parses PAIN.002. No card data → reduced PCI scope. FINTRAC/AML would require reporting large/transactions patterns — not implemented in the learning repo.

---

## Q57: What PCI scope applies to a bill payment app?

### Answer

**Question:** What PCI scope applies to a bill payment app?

This comes up in fintech domain (8 questions) interviews for Java/fintech backends. The answer below builds from first principles, then maps to BankStack's codebase.

**In BankStack:** No card data in BankStack; biller ref numbers only — reduced scope. Use this as the anchor when whiteboarding — mention concrete service names, ports, or tables where you know them (e.g. PaymentOrchestrator on **8086**, AccountService **8084**, Kafka topics from Section 8 of the complete guide).

BankStack uses **zero-trust**: every service validates Auth0 JWT via JWKS (RS256). User-initiated chains use **JWT relay** on Feign; system steps (Kafka consumer debit) use **M2M client_credentials** via AccountM2MClient. Scopes follow FDX naming (`fdx:accounts.read`, etc.). Gap: PaymentController lacks `@PreAuthorize('SCOPE_fdx:bill.write')` today.

---

## Q58: What is a funds hold vs a debit?

### Answer

**Question:** What is a funds hold vs a debit?

This comes up in fintech domain (8 questions) interviews for Java/fintech backends. The answer below builds from first principles, then maps to BankStack's codebase.

**In BankStack:** Hold reduces available; debit reduces balance after settlement confirmed. Use this as the anchor when whiteboarding — mention concrete service names, ports, or tables where you know them (e.g. PaymentOrchestrator on **8086**, AccountService **8084**, Kafka topics from Section 8 of the complete guide).

Money correctness uses **BigDecimal**, never double. **Available balance** = ledger balance minus active holds. Bill pay places a **hold** synchronously via Feign before async saga steps; POSTED triggers M2M **debit** + hold release. Account updates use JPA **@Version** with HTTP **If-Match/ETag** — stale writes return 409. Honest gap: StatusConsumer may release hold before debit succeeds — a production bug to fix and worth mentioning in interviews.

---

## Q59: Explain bill payment batching and why banks do it.

### Answer

**Question:** Explain bill payment batching and why banks do it.

This comes up in fintech domain (8 questions) interviews for Java/fintech backends. The answer below builds from first principles, then maps to BankStack's codebase.

**In BankStack:** BillPayWorker batches; cost efficiency with payment rail. Use this as the anchor when whiteboarding — mention concrete service names, ports, or tables where you know them (e.g. PaymentOrchestrator on **8086**, AccountService **8084**, Kafka topics from Section 8 of the complete guide).

Extend the answer with: what happens on partial failure, how you'd test it, and what you'd improve first in the repo (tests, Flyway, PaymentController scopes, outbox DLQ).

---

## Q60: What is FDX in the scope naming (`fdx:accounts.read`)?

### Answer

**Question:** What is FDX in the scope naming (`fdx:accounts.read`)?

This comes up in fintech domain (8 questions) interviews for Java/fintech backends. The answer below builds from first principles, then maps to BankStack's codebase.

**In BankStack:** Financial Data Exchange — open banking permission model. Use this as the anchor when whiteboarding — mention concrete service names, ports, or tables where you know them (e.g. PaymentOrchestrator on **8086**, AccountService **8084**, Kafka topics from Section 8 of the complete guide).

BankStack uses **zero-trust**: every service validates Auth0 JWT via JWKS (RS256). User-initiated chains use **JWT relay** on Feign; system steps (Kafka consumer debit) use **M2M client_credentials** via AccountM2MClient. Scopes follow FDX naming (`fdx:accounts.read`, etc.). Gap: PaymentController lacks `@PreAuthorize('SCOPE_fdx:bill.write')` today.

---

# Java and Spring Boot (8 questions)

## Q61: How does `@Transactional` interact with Feign calls in the orchestrator?

### Answer

**Question:** How does `@Transactional` interact with Feign calls in the orchestrator?

This comes up in java and spring boot (8 questions) interviews for Java/fintech backends. The answer below builds from first principles, then maps to BankStack's codebase.

**In BankStack:** Hold is outside local TX boundary — partial commit risk. Use this as the anchor when whiteboarding — mention concrete service names, ports, or tables where you know them (e.g. PaymentOrchestrator on **8086**, AccountService **8084**, Kafka topics from Section 8 of the complete guide).

Nine services, **database-per-service**, **polyrepo** (14 Git repos — commons via `mvn install`). Sync **OpenFeign** for hold placement; **Kafka** for async batch/settlement. No API gateway in repo today — SPA would call ports directly (gap). Trade-off: ops complexity vs team autonomy; appropriate for learning, heavy for a 2-person team in production.

---

## Q62: Explain `GlobalExceptionHandler` and consistent error responses.

### Answer

**Question:** Explain `GlobalExceptionHandler` and consistent error responses.

This comes up in java and spring boot (8 questions) interviews for Java/fintech backends. The answer below builds from first principles, then maps to BankStack's codebase.

**In BankStack:** `commons-dto` `ErrorResponse` envelope, HTTP status mapping. Use this as the anchor when whiteboarding — mention concrete service names, ports, or tables where you know them (e.g. PaymentOrchestrator on **8086**, AccountService **8084**, Kafka topics from Section 8 of the complete guide).

Extend the answer with: what happens on partial failure, how you'd test it, and what you'd improve first in the repo (tests, Flyway, PaymentController scopes, outbox DLQ).

---

## Q63: How does Spring Security OAuth2 Resource Server validate JWT?

### Answer

**Question:** How does Spring Security OAuth2 Resource Server validate JWT?

This comes up in java and spring boot (8 questions) interviews for Java/fintech backends. The answer below builds from first principles, then maps to BankStack's codebase.

**In BankStack:** JWKS from issuer-uri, audience validator in `DefaultSecurityConfig`. Use this as the anchor when whiteboarding — mention concrete service names, ports, or tables where you know them (e.g. PaymentOrchestrator on **8086**, AccountService **8084**, Kafka topics from Section 8 of the complete guide).

BankStack uses **zero-trust**: every service validates Auth0 JWT via JWKS (RS256). User-initiated chains use **JWT relay** on Feign; system steps (Kafka consumer debit) use **M2M client_credentials** via AccountM2MClient. Scopes follow FDX naming (`fdx:accounts.read`, etc.). Gap: PaymentController lacks `@PreAuthorize('SCOPE_fdx:bill.write')` today.

---

## Q64: What is OpenFeign and how is token relay configured?

### Answer

**Question:** What is OpenFeign and how is token relay configured?

This comes up in java and spring boot (8 questions) interviews for Java/fintech backends. The answer below builds from first principles, then maps to BankStack's codebase.

**In BankStack:** `FeignTokenRelayConfig` on `AccountClient`. Use this as the anchor when whiteboarding — mention concrete service names, ports, or tables where you know them (e.g. PaymentOrchestrator on **8086**, AccountService **8084**, Kafka topics from Section 8 of the complete guide).

Nine services, **database-per-service**, **polyrepo** (14 Git repos — commons via `mvn install`). Sync **OpenFeign** for hold placement; **Kafka** for async batch/settlement. No API gateway in repo today — SPA would call ports directly (gap). Trade-off: ops complexity vs team autonomy; appropriate for learning, heavy for a 2-person team in production.

---

## Q65: How would you add Resilience4j circuit breaker to Feign?

### Answer

This is a system-design question about **How would you add Resilience4j circuit breaker to Feign**. A strong answer names components, data flows, consistency boundaries, and failure handling — grounded in how BankStack (MockBank) actually models the problem.

**In BankStack:** In pom.xml; configure for AccountService calls on outage. Use this as the anchor when whiteboarding — mention concrete service names, ports, or tables where you know them (e.g. PaymentOrchestrator on **8086**, AccountService **8084**, Kafka topics from Section 8 of the complete guide).

Nine services, **database-per-service**, **polyrepo** (14 Git repos — commons via `mvn install`). Sync **OpenFeign** for hold placement; **Kafka** for async batch/settlement. No API gateway in repo today — SPA would call ports directly (gap). Trade-off: ops complexity vs team autonomy; appropriate for learning, heavy for a 2-person team in production.

---

## Q66: Explain MapStruct usage in CustomerService.

### Answer

**Question:** Explain MapStruct usage in CustomerService.

This comes up in java and spring boot (8 questions) interviews for Java/fintech backends. The answer below builds from first principles, then maps to BankStack's codebase.

**In BankStack:** `CustomerMapper` — entity ↔ DTO mapping. Use this as the anchor when whiteboarding — mention concrete service names, ports, or tables where you know them (e.g. PaymentOrchestrator on **8086**, AccountService **8084**, Kafka topics from Section 8 of the complete guide).

Extend the answer with: what happens on partial failure, how you'd test it, and what you'd improve first in the repo (tests, Flyway, PaymentController scopes, outbox DLQ).

---

## Q67: What is the difference between `@Component` and `@Service` for Kafka listeners?

### Answer

**Question:** What is the difference between `@Component` and `@Service` for Kafka listeners?

This comes up in java and spring boot (8 questions) interviews for Java/fintech backends. The answer below builds from first principles, then maps to BankStack's codebase.

**In BankStack:** `EnqueuedConsumer` vs `SettlementKafkaListeners`. Use this as the anchor when whiteboarding — mention concrete service names, ports, or tables where you know them (e.g. PaymentOrchestrator on **8086**, AccountService **8084**, Kafka topics from Section 8 of the complete guide).

Kafka gives **at-least-once** delivery by default. BankStack combines: (1) **transactional outbox** in PaymentOrchestrator — payment row + outbox row in one DB transaction, then OutboxPublisher every 5s; (2) **Idempotency-Key** on HTTP; (3) **processed_events** table so consumers skip duplicate eventIds. True exactly-once across HTTP + two databases + Kafka is not attempted — idempotency at each layer is the pragmatic fix.

---

## Q68: How does scheduled `OutboxPublisher` avoid dual-publish on restart?

### Answer

**Question:** How does scheduled `OutboxPublisher` avoid dual-publish on restart?

This comes up in java and spring boot (8 questions) interviews for Java/fintech backends. The answer below builds from first principles, then maps to BankStack's codebase.

**In BankStack:** State machine PENDING → PUBLISHED; discuss idempotent producer. Use this as the anchor when whiteboarding — mention concrete service names, ports, or tables where you know them (e.g. PaymentOrchestrator on **8086**, AccountService **8084**, Kafka topics from Section 8 of the complete guide).

Kafka gives **at-least-once** delivery by default. BankStack combines: (1) **transactional outbox** in PaymentOrchestrator — payment row + outbox row in one DB transaction, then OutboxPublisher every 5s; (2) **Idempotency-Key** on HTTP; (3) **processed_events** table so consumers skip duplicate eventIds. True exactly-once across HTTP + two databases + Kafka is not attempted — idempotency at each layer is the pragmatic fix.

---

# DevOps and production (8 questions)

## Q69: How would you deploy 9 services safely?

### Answer

This is a system-design question about **How would you deploy 9 services safely**. A strong answer names components, data flows, consistency boundaries, and failure handling — grounded in how BankStack (MockBank) actually models the problem.

**In BankStack:** Rolling deploy, health checks, backward-compatible migrations. Use this as the anchor when whiteboarding — mention concrete service names, ports, or tables where you know them (e.g. PaymentOrchestrator on **8086**, AccountService **8084**, Kafka topics from Section 8 of the complete guide).

Production readiness gaps (good interview honesty): no **Flyway** (Hibernate ddl-auto), minimal tests (~8 smoke), partial Docker coverage, secrets in YAML placeholders. P0 fix list: migrations, Testcontainers saga tests, docker-compose, CI on all repos.

---

## Q70: What health checks should each service expose?

### Answer

**Question:** What health checks should each service expose?

This comes up in devops and production (8 questions) interviews for Java/fintech backends. The answer below builds from first principles, then maps to BankStack's codebase.

**In BankStack:** `/actuator/health` — DB, Kafka connectivity. Use this as the anchor when whiteboarding — mention concrete service names, ports, or tables where you know them (e.g. PaymentOrchestrator on **8086**, AccountService **8084**, Kafka topics from Section 8 of the complete guide).

Extend the answer with: what happens on partial failure, how you'd test it, and what you'd improve first in the repo (tests, Flyway, PaymentController scopes, outbox DLQ).

---

## Q71: How do you manage secrets in production?

### Answer

**Question:** How do you manage secrets in production?

This comes up in devops and production (8 questions) interviews for Java/fintech backends. The answer below builds from first principles, then maps to BankStack's codebase.

**In BankStack:** Replace YAML placeholders with Vault/env injection. Use this as the anchor when whiteboarding — mention concrete service names, ports, or tables where you know them (e.g. PaymentOrchestrator on **8086**, AccountService **8084**, Kafka topics from Section 8 of the complete guide).

Extend the answer with: what happens on partial failure, how you'd test it, and what you'd improve first in the repo (tests, Flyway, PaymentController scopes, outbox DLQ).

---

## Q72: What is your testing strategy for distributed systems?

### Answer

**Question:** What is your testing strategy for distributed systems?

This comes up in devops and production (8 questions) interviews for Java/fintech backends. The answer below builds from first principles, then maps to BankStack's codebase.

**In BankStack:** Unit → integration (Testcontainers) → contract → E2E in staging. Use this as the anchor when whiteboarding — mention concrete service names, ports, or tables where you know them (e.g. PaymentOrchestrator on **8086**, AccountService **8084**, Kafka topics from Section 8 of the complete guide).

Production readiness gaps (good interview honesty): no **Flyway** (Hibernate ddl-auto), minimal tests (~8 smoke), partial Docker coverage, secrets in YAML placeholders. P0 fix list: migrations, Testcontainers saga tests, docker-compose, CI on all repos.

---

## Q73: How do you debug a stuck payment in FUNDS_HELD?

### Answer

**Question:** How do you debug a stuck payment in FUNDS_HELD?

This comes up in devops and production (8 questions) interviews for Java/fintech backends. The answer below builds from first principles, then maps to BankStack's codebase.

**In BankStack:** Check outbox state, Kafka lag, BillPayWorker logs, batch table. Use this as the anchor when whiteboarding — mention concrete service names, ports, or tables where you know them (e.g. PaymentOrchestrator on **8086**, AccountService **8084**, Kafka topics from Section 8 of the complete guide).

Extend the answer with: what happens on partial failure, how you'd test it, and what you'd improve first in the repo (tests, Flyway, PaymentController scopes, outbox DLQ).

---

## Q74: What metrics would you alert on?

### Answer

**Question:** What metrics would you alert on?

This comes up in devops and production (8 questions) interviews for Java/fintech backends. The answer below builds from first principles, then maps to BankStack's codebase.

**In BankStack:** outbox FAILED count, DLQ depth, payment stuck in state > N minutes. Use this as the anchor when whiteboarding — mention concrete service names, ports, or tables where you know them (e.g. PaymentOrchestrator on **8086**, AccountService **8084**, Kafka topics from Section 8 of the complete guide).

Extend the answer with: what happens on partial failure, how you'd test it, and what you'd improve first in the repo (tests, Flyway, PaymentController scopes, outbox DLQ).

---

## Q75: How do Dockerfiles need to change for this project?

### Answer

**Question:** How do Dockerfiles need to change for this project?

This comes up in devops and production (8 questions) interviews for Java/fintech backends. The answer below builds from first principles, then maps to BankStack's codebase.

**In BankStack:** Port mismatch 8080 vs 8083-8094; multi-stage build. Use this as the anchor when whiteboarding — mention concrete service names, ports, or tables where you know them (e.g. PaymentOrchestrator on **8086**, AccountService **8084**, Kafka topics from Section 8 of the complete guide).

Production readiness gaps (good interview honesty): no **Flyway** (Hibernate ddl-auto), minimal tests (~8 smoke), partial Docker coverage, secrets in YAML placeholders. P0 fix list: migrations, Testcontainers saga tests, docker-compose, CI on all repos.

---

## Q76: How would you implement blue-green deployment with Kafka consumers?

### Answer

This is a system-design question about **How would you implement blue-green deployment with Kafka consumers**. A strong answer names components, data flows, consistency boundaries, and failure handling — grounded in how BankStack (MockBank) actually models the problem.

**In BankStack:** Consumer group coordination, drain in-flight, compatible schema. Use this as the anchor when whiteboarding — mention concrete service names, ports, or tables where you know them (e.g. PaymentOrchestrator on **8086**, AccountService **8084**, Kafka topics from Section 8 of the complete guide).

Kafka gives **at-least-once** delivery by default. BankStack combines: (1) **transactional outbox** in PaymentOrchestrator — payment row + outbox row in one DB transaction, then OutboxPublisher every 5s; (2) **Idempotency-Key** on HTTP; (3) **processed_events** table so consumers skip duplicate eventIds. True exactly-once across HTTP + two databases + Kafka is not attempted — idempotency at each layer is the pragmatic fix.

---

# Behavioral and project-specific (8 questions)

## Q77: Walk me through a bill payment from API call to account debit.

### Answer

**Question:** Walk me through a bill payment from API call to account debit.

This comes up in behavioral and project-specific (8 questions) interviews for Java/fintech backends. The answer below builds from first principles, then maps to BankStack's codebase.

**In BankStack:** Full saga Section 6.3 in Complete Guide — 10 steps. Use this as the anchor when whiteboarding — mention concrete service names, ports, or tables where you know them (e.g. PaymentOrchestrator on **8086**, AccountService **8084**, Kafka topics from Section 8 of the complete guide).

Money correctness uses **BigDecimal**, never double. **Available balance** = ledger balance minus active holds. Bill pay places a **hold** synchronously via Feign before async saga steps; POSTED triggers M2M **debit** + hold release. Account updates use JPA **@Version** with HTTP **If-Match/ETag** — stale writes return 409. Honest gap: StatusConsumer may release hold before debit succeeds — a production bug to fix and worth mentioning in interviews.

---

## Q78: What would you improve first in this codebase?

### Answer

**Question:** What would you improve first in this codebase?

This comes up in behavioral and project-specific (8 questions) interviews for Java/fintech backends. The answer below builds from first principles, then maps to BankStack's codebase.

Extend the answer with: what happens on partial failure, how you'd test it, and what you'd improve first in the repo (tests, Flyway, PaymentController scopes, outbox DLQ).

---

## Q79: What are the biggest production risks today?

### Answer

**Question:** What are the biggest production risks today?

This comes up in behavioral and project-specific (8 questions) interviews for Java/fintech backends. The answer below builds from first principles, then maps to BankStack's codebase.

**In BankStack:** No tests, stub settlement, outbox FAILED silent, missing KYC gate. Use this as the anchor when whiteboarding — mention concrete service names, ports, or tables where you know them (e.g. PaymentOrchestrator on **8086**, AccountService **8084**, Kafka topics from Section 8 of the complete guide).

Extend the answer with: what happens on partial failure, how you'd test it, and what you'd improve first in the repo (tests, Flyway, PaymentController scopes, outbox DLQ).

---

## Q80: How did you handle idempotency?

### Answer

**Question:** How did you handle idempotency?

This comes up in behavioral and project-specific (8 questions) interviews for Java/fintech backends. The answer below builds from first principles, then maps to BankStack's codebase.

**In BankStack:** Three layers — HTTP key, DB constraints, processed_events. Use this as the anchor when whiteboarding — mention concrete service names, ports, or tables where you know them (e.g. PaymentOrchestrator on **8086**, AccountService **8084**, Kafka topics from Section 8 of the complete guide).

Extend the answer with: what happens on partial failure, how you'd test it, and what you'd improve first in the repo (tests, Flyway, PaymentController scopes, outbox DLQ).

---

## Q81: Tell me about a trade-off you made between sync and async.

### Answer

**Question:** Tell me about a trade-off you made between sync and async.

This comes up in behavioral and project-specific (8 questions) interviews for Java/fintech backends. The answer below builds from first principles, then maps to BankStack's codebase.

**In BankStack:** Sync hold for fund guarantee vs async batch for scale. Use this as the anchor when whiteboarding — mention concrete service names, ports, or tables where you know them (e.g. PaymentOrchestrator on **8086**, AccountService **8084**, Kafka topics from Section 8 of the complete guide).

Extend the answer with: what happens on partial failure, how you'd test it, and what you'd improve first in the repo (tests, Flyway, PaymentController scopes, outbox DLQ).

---

## Q82: How would you onboard a new developer to this polyrepo?

### Answer

This is a system-design question about **How would you onboard a new developer to this polyrepo**. A strong answer names components, data flows, consistency boundaries, and failure handling — grounded in how BankStack (MockBank) actually models the problem.

**In BankStack:** Commons install order, compose stack, read Complete Guide first. Use this as the anchor when whiteboarding — mention concrete service names, ports, or tables where you know them (e.g. PaymentOrchestrator on **8086**, AccountService **8084**, Kafka topics from Section 8 of the complete guide).

Nine services, **database-per-service**, **polyrepo** (14 Git repos — commons via `mvn install`). Sync **OpenFeign** for hold placement; **Kafka** for async batch/settlement. No API gateway in repo today — SPA would call ports directly (gap). Trade-off: ops complexity vs team autonomy; appropriate for learning, heavy for a 2-person team in production.

---

## Q83: What would you do differently if building for a real bank?

### Answer

**Question:** What would you do differently if building for a real bank?

This comes up in behavioral and project-specific (8 questions) interviews for Java/fintech backends. The answer below builds from first principles, then maps to BankStack's codebase.

**In BankStack:** Audit, reconciliation, Flyway, compliance review, no default password. Use this as the anchor when whiteboarding — mention concrete service names, ports, or tables where you know them (e.g. PaymentOrchestrator on **8086**, AccountService **8084**, Kafka topics from Section 8 of the complete guide).

Extend the answer with: what happens on partial failure, how you'd test it, and what you'd improve first in the repo (tests, Flyway, PaymentController scopes, outbox DLQ).

---

## Q84: How do you ensure money is never lost or duplicated?

### Answer

**Question:** How do you ensure money is never lost or duplicated?

This comes up in behavioral and project-specific (8 questions) interviews for Java/fintech backends. The answer below builds from first principles, then maps to BankStack's codebase.

**In BankStack:** Holds, idempotency, ledger transactions, reconciliation — and honest gaps. Use this as the anchor when whiteboarding — mention concrete service names, ports, or tables where you know them (e.g. PaymentOrchestrator on **8086**, AccountService **8084**, Kafka topics from Section 8 of the complete guide).

Extend the answer with: what happens on partial failure, how you'd test it, and what you'd improve first in the repo (tests, Flyway, PaymentController scopes, outbox DLQ).

---

## Quick-fire reference

| Item | Value |
|------|-------|
| PaymentOrchestrator port | 8086 |
| Topic triggering settlement | bill.batch.ready |
| State after FUNDS_HELD | BATCHED |
| System debit client | AccountM2MClient |
| Customer identity claim | customer_id (app_metadata) |
| Bill pay HTTP response | 202 Accepted |
