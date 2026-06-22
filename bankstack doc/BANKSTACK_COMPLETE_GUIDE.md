# BankStack Complete Guide

> **MockBank / Digital Bank Platform** — exhaustive reference for the entire BankStack workspace.
>
> Last synthesized from all 14 repos, 153 Java source files, OpenAPI specs, and use-case documents.

---

## Table of Contents

1. [Executive Summary](#1-executive-summary)
2. [Repository Map and Dependency Graph](#2-repository-map-and-dependency-graph)
3. [Architecture Patterns and Design Principles](#3-architecture-patterns-and-design-principles)
4. [Shared Libraries](#4-shared-libraries)
5. [Service-by-Service Reference](#5-service-by-service-reference)
6. [End-to-End Business Flows](#6-end-to-end-business-flows)
7. [Security Model](#7-security-model)
8. [Kafka Topic Reference](#8-kafka-topic-reference)
9. [API Reference Summary](#9-api-reference-summary)
10. [Data Model Encyclopedia](#10-data-model-encyclopedia)
11. [Configuration, Deployment, and Local Development](#11-configuration-deployment-and-local-development)
12. [Error Handling and Resilience](#12-error-handling-and-resilience)
13. [Appendix](#13-appendix)

---

## 1. Executive Summary

**BankStack** is a reference implementation of a **Canadian digital banking platform** (branded **MockBank**). It demonstrates how to build a production-style microservices architecture for:

- Customer onboarding and KYC
- Bank account management (balances, holds, postings, transaction ledger)
- Biller registry
- Event-driven bill payment with batch settlement via ISO 20022 (PAIN.001 / PAIN.002)
- Auth0-based identity and zero-trust API security

### What exists today

| Category | Count | Notes |
|----------|-------|-------|
| Runnable microservices | 9 | Spring Boot 3.x on Java 17 |
| Shared Maven libraries | 3 | DTOs, security, observability |
| Documentation repos | 2 | `APISpecs`, `UseCases` |
| Frontend | 0 | SPA flows documented but not implemented |
| Total Java source files | 153 | Across all modules |

### Tech stack

| Layer | Technology |
|-------|------------|
| Language | Java 17 |
| Framework | Spring Boot 3.2.x – 3.4.x (varies per service) |
| Cloud | Spring Cloud OpenFeign, Resilience4j |
| Messaging | Apache Kafka (`spring-kafka`) |
| Database | PostgreSQL (one database per service) |
| ORM | Spring Data JPA / Hibernate |
| Security | Spring Security OAuth2 Resource Server, Auth0 JWT |
| Mapping | MapStruct (AccountService, CustomerService) |
| Build | Maven |
| Containers | Docker (4 services only) |

### Workspace layout

`d:\Projects\BankStack` is a **polyrepo workspace** — 14 top-level folders, each with its own `.git` repository under the GitHub org **BankStack09**. There is **no root `pom.xml`**, **no root README**, and **no monorepo build**. Shared libraries must be installed locally with `mvn install` before building dependent services.

---

## 2. Repository Map and Dependency Graph

### 2.1 Complete inventory

| Folder | Type | Port | Database | Dockerfile | Purpose |
|--------|------|------|----------|------------|---------|
| `AccountService` | Microservice | 8084 | `accountsdb` | Yes | Accounts, holds, postings, transactions |
| `AuthUser` | Microservice | 8094 | None | Yes | Auth0 user provisioning (Management API) |
| `BillerService` | Microservice | 8088 | `billerdb` | No | Biller registry CRUD |
| `BillPayWorkerService` | Worker | 8090 | `billpayworkerdb` | No | Batches bill payments from Kafka |
| `CustomerService` | Microservice | 8083 | `customerdb` | Yes | Customer profiles, KYC lifecycle |
| `EFTService` | Skeleton | 8089 | `eftdb` | No | External linked bank accounts (TODO) |
| `EFTWorkerService` | Skeleton | 8091 | `eftworkerdb` | No | EFT transfer Kafka worker (TODO) |
| `PaymentOrchestrator` | Microservice | 8086 | `paymentdb` | No | Bill-pay API + saga orchestration |
| `SettlementService` | Worker | 8080 | `settlementdb` | Yes | PAIN.001 build + Central1 upload |
| `commons-dto` | Library | — | — | — | Shared DTOs, events, exceptions |
| `commons-security` | Library | — | — | — | JWT resource server, Feign token relay |
| `commons-observability` | Library | — | — | — | Correlation ID, access logging |
| `APISpecs` | Docs | — | — | — | OpenAPI 3.0.3 for Account Service |
| `UseCases` | Docs | — | — | — | Business use-case specifications |

### 2.2 Build order

```
commons-dto  →  commons-security  →  commons-observability
                                              ↓
                    Individual microservices (mvn spring-boot:run)
```

Install shared libraries first:

```bash
cd commons-dto && mvn install -DskipTests
cd ../commons-security && mvn install -DskipTests
cd ../commons-observability && mvn install -DskipTests
```

### 2.3 Service dependency graph

```mermaid
flowchart TB
  subgraph clients [Future Clients]
    SPA[SPA Frontend - not implemented]
  end

  subgraph http [HTTP Services]
    CS[CustomerService :8083]
    AS[AccountService :8084]
    PO[PaymentOrchestrator :8086]
    BS[BillerService :8088]
    AU[AuthUser :8094]
    EFT[EFTService :8089 - skeleton]
  end

  subgraph workers [Kafka Workers]
    BPW[BillPayWorkerService :8090]
    SS[SettlementService :8080]
    EFTW[EFTWorkerService :8091 - skeleton]
  end

  subgraph external [External]
    Auth0[Auth0 IdP]
    C1[Central1 - stub/mock]
    PG[(PostgreSQL)]
    KF[Kafka]
  end

  SPA --> CS
  SPA --> AS
  SPA --> PO
  SPA --> BS
  SPA --> Auth0

  CS -->|Feign| AU
  AU --> Auth0
  PO -->|Feign JWT relay| AS
  PO -->|Feign JWT relay| BS
  PO -->|Feign M2M| AS

  PO --> KF
  BPW --> KF
  SS --> KF
  SS --> C1
  BPW --> C1

  CS --> PG
  AS --> PG
  PO --> PG
  BS --> PG
  BPW --> PG
  SS --> PG
```

### 2.4 Git remotes

Each folder is an independent repo, e.g. `https://github.com/BankStack09/AccountService.git`.

---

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

## 4. Shared Libraries

### 4.1 commons-dto

**Path:** `commons-dto/`  
**Artifact:** `com.commons:commons-dto:1.0.0`

#### Account DTOs (`com.account.dto`)

| Class | Purpose |
|-------|---------|
| `AccountRequest` / `AccountResponse` | Account create/read |
| `AccountBalanceResponse` | Current, held, available balances |
| `AccountOwnerResponse` | Account-to-customer mapping |
| `AccountType`, `AccountSubType`, `AccountStatus` | Enums |
| `CreateHoldRequest` / `HoldResponse` | Fund holds |
| `PostingRequest` | Credit/debit amounts |
| `AmountDTO` | Value + ISO 4217 currency |
| `TransactionRequest` / `TransactionResponse` | Ledger entries |

#### Kafka event POJOs (`com.events.billpay`)

| Event | Producer | Consumer |
|-------|----------|----------|
| `BillPayRequested` | PaymentOrchestrator (outbox) | BillPayWorkerService |
| `BillPayEnqueued` | BillPayWorkerService | PaymentOrchestrator |
| `BillBatchReady` / `BillBatchReadyEvent` | BillPayWorkerService | SettlementService |
| `BillBatchSubmitted` / `BillBatchSubmittedEvent` | SettlementService | PaymentOrchestrator |
| `BillpayStatusEvent` | SettlementService | PaymentOrchestrator |
| `BillBatchRetry` / `BillBatchRetryEvent` | SettlementService | SettlementService |
| `Pain002Message` | Mock Central1 | SettlementService |

#### Exception hierarchy (`com.commons.exception`)

All domain exceptions are mapped to a standard `ErrorResponse` envelope by `GlobalExceptionHandler`:

| Exception | HTTP Status | Error Code |
|-----------|-------------|------------|
| `ConflictException` | 409 | CONFLICT |
| `VersionMismatchException` | 409 | VERSION_MISMATCH |
| `AccountNotFoundException` | 404 | ACCOUNT_NOT_FOUND |
| `CustomerNotFoundException` | 404 | CUSTOMER_NOT_FOUND |
| `ResourceNotFoundException` | 404 | NOT_FOUND |
| `InsufficientFundsException` | 422 | INSUFFICIENT_FUNDS |
| `OwnerAccessDeniedException` | 403 | FORBIDDEN |
| `PreconditionRequiredException` | 428 | (via handler) |
| `UpstreamException` | 502 | UPSTREAM_ERROR |
| `AuthenticationException` | 401 | INVALID_JWT |
| Validation errors | 400 | VALIDATION_ERROR |

### 4.2 commons-security

**Path:** `commons-security/`  
**Artifact:** `com.commons:commons-security:1.0.0`

#### Key classes

**`DefaultSecurityConfig`** — Configures OAuth2 Resource Server:
- Stateless sessions, CSRF disabled
- Public paths: `/actuator/health`, `/api/v1/customers` (POST), `/api/v1/test/public`, etc.
- All other paths require authenticated JWT

**`JwtToAuthConverter`** — Maps Auth0 `permissions` array and OAuth2 `scope` claim to Spring authorities prefixed with `SCOPE_`. Enables `@PreAuthorize("hasAuthority('SCOPE_fdx:accounts.read')")`.

**`CurrentUser`** — Extracts `customer_id` from JWT claims (top-level or `app_metadata`). Provides `hasScope()` for service-layer authorization.

**`FeignTokenRelayConfig`** — Intercepts outgoing Feign requests and forwards the inbound `Authorization` header.

### 4.3 commons-observability

**Path:** `commons-observability/`  
**Artifact:** `com.commons:commons-observability:1.0.0` (CustomerService uses 1.0.3)

#### Key classes

- **`CorrelationAndAccessLogFilter`** — Reads or generates `X-Request-Id`, stores in MDC as `cid`, logs access
- **`CidFeignInterceptor`** — Propagates correlation ID on Feign calls
- **`WebLoggingAutoConfiguration`** — Auto-registers via Spring Boot `AutoConfiguration.imports`

Services include `logback-base.xml` in their `logback-spring.xml` for consistent log formatting.

---

## 5. Service-by-Service Reference

### 5.1 CustomerService

| Property | Value |
|----------|-------|
| Entry point | `CusomerServiceApplication.java` (note typo in class name) |
| Port | 8083 |
| Database | `customerdb` |
| Package | `com.digitalbank.customerservice` |
| Commons deps | dto, security, observability |
| Spring Boot | 3.3.1 |
| Dockerfile | Yes |

#### Endpoints (`CustomerController`)

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/api/v1/customers` | Public | Register new customer (KYC PENDING) |
| GET | `/api/v1/customers/{externalId}` | `fdx:customers.read` | Get customer by external ID |
| GET | `/api/v1/customers/health` | Public | Health check |
| GET | `/api/v1/customers/exists?email=` | `fdx:customers.read` | Check email exists |
| GET | `/api/v1/customers/{externalId}/exists` | `fdx:customers.read` | Check externalId exists |
| PATCH | `/api/v1/customers/{id}` | Authenticated | Update profile (requires `If-Match`) |
| PATCH | `/api/v1/customers/{id}/kyc-status` | `admin:users.write` | Update KYC status |

#### Business logic (`CustomerService`)

- **Create**: Idempotent by `externalId` + `requestFingerprint`. Duplicate email/externalId with different data → 409 Conflict. New customers start `KYC=PENDING`, `active=false`.
- **KYC VERIFIED**: Calls `AuthServiceClient.registerCustomer()` → AuthUser provisions Auth0 user. Sets `active=true`.
- **Update**: Requires `If-Match` header matching `@Version`. Immutable fields rejected at mapper level.

#### Entity: `Customer` (table `customers`)

Fields: `id`, `version`, `firstName`, `lastName`, `email` (unique), `phone`, `address`, `externalId` (unique), `kycStatus`, `active`, `requestFingerprint`, timestamps.

#### Feign client

`AuthServiceClient` → `POST ${auth.service.url}/api/v1/iam/users`

---

### 5.2 AccountService

| Property | Value |
|----------|-------|
| Entry point | `AccountServiceApplication.java` |
| Port | 8084 |
| Database | `accountsdb` |
| Package | `com.account` |
| OpenAPI | `APISpecs/accounts-api.yaml` |
| Dockerfile | Yes |

#### Endpoints (`AccountController`, `TransactionController`)

| Method | Path | Scope | Description |
|--------|------|-------|-------------|
| POST | `/api/v1/accounts` | `fdx:accounts.write` | Create account |
| GET | `/api/v1/accounts/{id}` | `fdx:accounts.read` | Get account |
| GET | `/api/v1/accounts` | `admin:accounts.read` | List all (admin) |
| GET | `/api/v1/accounts/{id}/balance` | `fdx:accounts.read` | Balance breakdown |
| GET | `/api/v1/customer/{id}/accounts` | `fdx:accounts.read` | List by customer |
| PATCH | `/api/v1/accounts/{id}/status` | `admin:accounts.write` | Update status |
| GET | `/api/v1/accounts/{id}/owner` | `fdx:accounts.read` | Owner lookup |
| POST | `/api/v1/accounts/{id}/holds` | `fdx:accounts.write` | Place hold |
| POST | `/api/v1/accounts/{id}/holds/{holdId}/release` | `fdx:accounts.write` or `admin:accounts` | Release hold |
| POST | `/api/v1/accounts/{id}/credit` | `fdx:accounts.write` | Credit posting |
| POST | `/api/v1/accounts/{id}/debit` | `fdx:accounts.write` or `admin:accounts` | Debit posting |
| GET | `/api/v1/accounts/{accountId}/transactions` | `fdx:transactions.read` | List transactions |
| GET | `/api/v1/transactions/{transactionId}` | `fdx:transactions.read` | Get transaction |

#### Business logic (`AccountService`)

- **Create**: Idempotent via `Idempotency-Key` or content fingerprint. Initial balance = 0, version = 1.
- **Owner check**: `ensureOwnerOrAdmin()` — compares JWT `customer_id` to `account.customerId`, unless caller has `admin:accounts` scope.
- **Holds**: Reduce available balance (not current balance). Default auto-expire after 7 days.
- **Credit/Debit**: Optimistic locking via `If-Match`. Emits ledger `Transaction` entries (DEBIT, CREDIT, HOLD_PLACED, HOLD_RELEASED).
- **Available balance** = `balance - sum(active holds)`

#### Entities

| Table | Entity | Key fields |
|-------|--------|------------|
| `account` | `Account` | UUID id, customerId, accountNumber, type, status, currency, balance, `@Version` |
| `account_hold` | `AccountHold` | UUID id, accountId, amount, status, reason, releaseAt, fingerprint |
| `account_transaction` | `Transaction` | UUID id, accountId, type, amount, balanceAfter, fingerprint |

---

### 5.3 AuthUser

| Property | Value |
|----------|-------|
| Entry point | `AuthUserApplication.java` |
| Port | 8094 |
| Database | None (calls Auth0 Management API) |
| Package | `com.authuser` |

#### Endpoints

| Method | Path | Scope | Description |
|--------|------|-------|-------------|
| POST | `/api/v1/iam/users` | Internal | Create Auth0 user after KYC |
| GET | `/api/v1/test/public` | Public | Test endpoint |
| GET | `/api/v1/test/secure` | Authenticated | Test secured endpoint |

#### Business logic (`Auth0UserService`)

1. Obtains Management API token via `ManagementTokenService` (client_credentials, cached)
2. `POST {domain}/api/v2/users` with email, password, username=customerId, connection=`Username-Password-Authentication`
3. Sets `app_metadata.customer_id` for downstream JWT claim extraction
4. Assigns role `rol_c7PHGjx2QtuPyVBE` (ROLE_CUSTOMER)

**Security note:** Only this service holds Auth0 Management API credentials (principle of least privilege).

---

### 5.4 BillerService

| Property | Value |
|----------|-------|
| Entry point | `BillPaymentServiceApplication.java` |
| Port | 8088 |
| Database | `billerdb` |
| Package | `com.bill` |

#### Endpoints (`BillerController`)

| Method | Path | Scope | Description |
|--------|------|-------|-------------|
| POST | `/api/v1/billers` | `fdx:bill.write` | Create biller |
| GET | `/api/v1/billers` | `fdx:bill.read` | List (paginated, customer-scoped) |
| GET | `/api/v1/billers/{id}` | `fdx:bill.read` | Get by ID |
| DELETE | `/api/v1/billers/{id}` | `fdx:bill.write` | Delete biller |
| GET | `/api/v1/billers/{refNum}/active` | `fdx:bill.read` | Registry lookup (used by orchestrator) |

All operations are scoped to `CurrentUser.customerId()`.

#### Entity: `Biller` (table `billers`)

UUID id, customerId, name, referenceNumber, category, status (ACTIVE/INACTIVE). Unique constraint on `(customer_id, reference_number)`.

---

### 5.5 PaymentOrchestrator

| Property | Value |
|----------|-------|
| Entry point | `PaymentOrchestratorApplication.java` |
| Port | 8086 |
| Database | `paymentdb` |
| Package | `com.payments.orch` |
| Spring Boot | 3.4.10 |

#### Endpoints (`PaymentController`)

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/api/v1/payments/billpay` | Authenticated | Initiate bill payment (202 Accepted) |
| GET | `/api/v1/payments/{paymentId}` | Authenticated | Get payment status |

**Note:** No `@PreAuthorize` on payment endpoints — relies on blanket `authenticated()` only.

#### Core flow (`BillPayOrchestrator.acceptBillPay`)

1. Check idempotency key in `payments` table
2. `BillPayValidator`: biller active, execution date not past, currency = CAD
3. Feign call to AccountService: `placeHold` (JWT relay)
4. Save `Payment` with state `FUNDS_HELD` (paymentId = holdId from account service)
5. Save `Outbox` row for topic `billpay.requested`
6. Return 202 with `paymentId`, state, location URI

#### Kafka consumers

| Consumer | Topic | Action |
|----------|-------|--------|
| `EnqueuedConsumer` | `billpay.enqueued` | Set state `BATCHED`, set `batchId` |
| `SubmittedConsumer` | `bill.batch.submitted` | Set state `SUBMITTED` for all payments in batch |
| `StatusConsumer` | `billpay.status` | POSTED → release hold + debit (M2M); FAILED → release hold only |

#### Scheduled publisher

`OutboxPublisher` — polls `outbox` table every 5s, publishes up to 200 pending rows.

#### Feign clients

| Client | Auth mode | Target |
|--------|-----------|--------|
| `AccountClient` | User JWT relay | `POST /accounts/{id}/holds` only |
| `AccountM2MClient` | client_credentials | `POST /accounts/{id}/debit`, `POST /accounts/{id}/holds/{holdId}/release` |
| `BillerRegistryClient` | Default | `GET /billers/{refNum}/active` |

#### Entities

| Table | Entity | Purpose |
|-------|--------|---------|
| `payments` | `Payment` | Payment state machine |
| `outbox` | `Outbox` | Transactional outbox |
| `processed_events` | `ProcessedEvent` | Kafka deduplication |
| `retries` | `RetryTicket` | Retry tracking |

#### Payment states (`PaymentState` enum)

`FUNDS_HELD` → `BATCHED` → `SUBMITTED` → `POSTED` | `FAILED`

---

### 5.6 BillPayWorkerService

| Property | Value |
|----------|-------|
| Entry point | `BillPayWorkerServiceApplication.java` |
| Port | 8090 |
| Database | `billpayworkerdb` |
| Package | `com.billpay.worker` |

#### Kafka listener

`BillPayRequestedListener` consumes `billpay.requested` → delegates to `BillPayWorkerService.handleRequested()`.

#### Batching logic

1. Find or create OPEN `Batch`
2. Add `BatchLine` for payment
3. Publish `billpay.enqueued`
4. When line count ≥ `payments.batch.threshold` (default: 1), mark batch `READY_EMITTED`, publish `bill.batch.ready`

#### Mock settlement

`Central1MockController` — `POST /api/mock/central1/pain002/{batchId}` triggers simulated PAIN.002 responses via `Central1Simulator`.

#### Entities

| Table | Entity |
|-------|--------|
| `batches` | `Batch` (batchId, status, timestamps) |
| `batch_lines` | `BatchLine` (batchId, paymentId, lineNo) |

---

### 5.7 SettlementService

| Property | Value |
|----------|-------|
| Entry point | `SettlementServiceApplication.java` |
| Port | 8080 (default) |
| Database | `settlementdb` |
| Package | `com.settlement` |
| Security | No `commons-security` (Kafka-only internal worker) |

#### Kafka listeners (`SettlementKafkaListeners`)

| Topic | Handler |
|-------|---------|
| `bill.batch.ready` | `processNewBatch()` |
| `bill.batch.retry` | `retryBatch()` |
| `central1.pain002` | Parse PAIN.002 file, emit per-payment status |

#### Settlement flow (`SettlementProcessor`)

1. Find or create `BillBatchSettlement` for batchId
2. Idempotency guard if already UPLOADED/SUBMITTED
3. `Pain001Builder.buildFileForBatch()` — **stub** (generates filename only)
4. `Central1Client.upload()` — **stub** (returns mock central reference)
5. Publish `bill.batch.submitted`
6. On failure: retry up to 3 times via `bill.batch.retry`, then DLQ

#### PAIN.002 handling

For each item in `Pain002FileMessage`: emit `BillpayStatusEvent` with status POSTED or FAILED to `billpay.status`.

#### Entity: `BillBatchSettlement` (table `bill_batch_settlement`)

Fields: batchId, status (READY, FILE_BUILT, UPLOADED, SUBMITTED, FAILED), pain001FileName, centralReference, retryCount, lastError, timestamps.

Sample batch files exist in `SettlementService/batches/` for reference.

---

### 5.8 EFTService (Skeleton)

| Property | Value |
|----------|-------|
| Port | 8089 |
| Database | `eftdb` |
| Status | **Not implemented** |

`ExternalAccountController` at `/api/v1/external-accounts` is empty. README lists TODOs: CRUD for external accounts, verification flow, idempotency, ownership checks. Auth0 config is commented out.

---

### 5.9 EFTWorkerService (Skeleton)

| Property | Value |
|----------|-------|
| Port | 8091 |
| Database | `eftworkerdb` |
| Status | **Not implemented** |

Planned Kafka topics:
- Consumes: `eft.transfer.requested`
- Produces: `eft.transfer.status`

README lists TODOs: idempotency, EFTServiceClient, AccountM2MClient, retry/backoff, status publishing.

---

## 6. End-to-End Business Flows

### 6.1 Customer onboarding

```mermaid
sequenceDiagram
  participant SPA as SPA_Frontend
  participant CS as CustomerService
  participant AU as AuthUser
  participant A0 as Auth0

  SPA->>CS: POST /api/v1/customers
  Note over CS: KYC=PENDING active=false
  CS-->>SPA: 201 Created

  Note over CS: Operations approves KYC
  CS->>CS: PATCH /kyc-status VERIFIED
  CS->>AU: POST /api/v1/iam/users
  AU->>A0: Management API create user
  A0-->>AU: user_id + app_metadata
  AU->>A0: Assign ROLE_CUSTOMER

  SPA->>A0: Authorization Code + PKCE
  A0-->>SPA: JWT with customer_id + scopes
  SPA->>CS: GET /customers/{id} with Bearer token
```

**Mapped use cases:** `CustomerUseCase.txt` (Create, Update, KYC), `SecurityUseCase.txt` (Auth0 provisioning, SPA login).

---

### 6.2 Account operations

| Use case | Controller method | Key rules |
|----------|-------------------|-----------|
| Create account | `POST /accounts` | KYC verified (caller responsibility), idempotent, balance=0 |
| Get account | `GET /accounts/{id}` | Owner or admin only |
| List accounts | `GET /customer/{id}/accounts` | Customer-scoped |
| Place hold | `POST /accounts/{id}/holds` | Sufficient available balance |
| Release hold | `POST /holds/{holdId}/release` | Idempotent release |
| Credit | `POST /accounts/{id}/credit` | If-Match version check |
| Debit | `POST /accounts/{id}/debit` | Available balance check, If-Match |

---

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

## 7. Security Model

### 7.1 Auth0 configuration

| Setting | Value |
|---------|-------|
| Tenant | `dev-wgk04dj5v68sbhre.us.auth0.com` |
| Issuer URI | `https://dev-wgk04dj5v68sbhre.us.auth0.com/` |
| API Audience | `https://mockbank/api` |
| Token validation | RS256 via JWKS |

### 7.2 Applications

| App type | Purpose |
|----------|---------|
| SPA (PKCE) | Customer login — not implemented in repo |
| M2M (client_credentials) | PaymentOrchestrator → AccountService (`account-m2m` registration) |
| Management API client | AuthUser service only |

### 7.3 Scope / permission matrix

| Scope | Service(s) | Usage |
|-------|------------|-------|
| `fdx:accounts.read` | AccountService | Get account, balance, list |
| `fdx:accounts.write` | AccountService | Create, holds, credit |
| `fdx:transactions.read` | AccountService | Transaction history |
| `fdx:customers.read` | CustomerService | Get customer, exists checks |
| `fdx:bill.read` | BillerService, PaymentOrchestrator | List/get billers |
| `fdx:bill.write` | BillerService | Create/delete billers |
| `admin:accounts.read` | AccountService | Admin list accounts |
| `admin:accounts.write` | AccountService | Status updates |
| `admin:accounts` | AccountService | Debit, release hold (broader) |
| `admin:users.write` | CustomerService, AuthUser | KYC status update |

### 7.4 Public endpoints (no JWT required)

From `DefaultSecurityConfig`:
- `/actuator/health`
- `/api/v1/health`
- `/api/v1/customer/register`
- `/api/v1/customers` (POST only)
- `/api/v1/test/public`
- `/.well-known/jwks.json`

### 7.5 JWT claims used

| Claim | Source | Used by |
|-------|--------|---------|
| `permissions` | Auth0 RBAC | `@PreAuthorize` via `JwtToAuthConverter` |
| `scope` | OAuth2 | Same |
| `customer_id` | Top-level or `app_metadata` | `CurrentUser.customerId()` |

### 7.6 M2M flow (PaymentOrchestrator → AccountService)

Configured in `application.yml`:
```yaml
spring.security.oauth2.client.registration.account-m2m:
  authorization-grant-type: client_credentials
  scope: admin:accounts
```

`FeignM2MOAuth2Config` attaches machine token to `AccountM2MClient` calls for debit and hold release.

### 7.7 Services without full security

| Service | Reason |
|---------|--------|
| SettlementService | Internal Kafka worker only |
| EFTService / EFTWorkerService | Auth0 config commented out (skeleton) |

---

## 8. Kafka Topic Reference

| Topic | Producer | Consumer(s) | Payload type |
|-------|----------|-------------|--------------|
| `billpay.requested` | OutboxPublisher (PaymentOrch) | BillPayWorkerService | `BillPayRequested` |
| `billpay.enqueued` | BillPayWorkerService | PaymentOrchestrator | `BillPayEnqueued` |
| `bill.batch.ready` | BillPayWorkerService | SettlementService | `BillBatchReady` |
| `bill.batch.submitted` | SettlementService | PaymentOrchestrator | `BillBatchSubmitted` |
| `billpay.status` | SettlementService | PaymentOrchestrator | `BillpayStatusEvent` |
| `bill.batch.retry` | SettlementService | SettlementService | `BillBatchRetryEvent` |
| `bill.batch.resubmit` | Configured | SettlementService | — |
| `bill.batch.dlq` | SettlementService | Manual review | batchId + error |
| `central1.pain002` | Central1MockController | SettlementService | `Pain002FileMessage` |
| `eft.transfer.requested` | Planned | EFTWorkerService | Not implemented |
| `eft.transfer.status` | Planned | — | Not implemented |

### Consumer groups

| Service | Group ID |
|---------|----------|
| PaymentOrchestrator | `payment-orch-consumers-v1` / `payment-api` |
| BillPayWorkerService | `billpay-worker-consumers-v1` |
| SettlementService | `settlement-service` |

Bootstrap servers: `${KAFKA_BOOTSTRAP_SERVERS:localhost:9092}`

---

## 9. API Reference Summary

### 9.1 Consolidated endpoint catalog

#### CustomerService (8083)

| Method | Path | Auth |
|--------|------|------|
| POST | `/api/v1/customers` | Public |
| GET | `/api/v1/customers/{externalId}` | `fdx:customers.read` |
| GET | `/api/v1/customers/health` | Public |
| GET | `/api/v1/customers/exists` | `fdx:customers.read` |
| GET | `/api/v1/customers/{externalId}/exists` | `fdx:customers.read` |
| PATCH | `/api/v1/customers/{id}` | Authenticated |
| PATCH | `/api/v1/customers/{id}/kyc-status` | `admin:users.write` |

#### AccountService (8084)

See Section 5.2 and `APISpecs/accounts-api.yaml` for full specification.

#### PaymentOrchestrator (8086)

| Method | Path | Auth |
|--------|------|------|
| POST | `/api/v1/payments/billpay` | Authenticated + `Idempotency-Key` |
| GET | `/api/v1/payments/{paymentId}` | Authenticated |

#### BillerService (8088)

| Method | Path | Auth |
|--------|------|------|
| POST | `/api/v1/billers` | `fdx:bill.write` |
| GET | `/api/v1/billers` | `fdx:bill.read` |
| GET | `/api/v1/billers/{id}` | `fdx:bill.read` |
| DELETE | `/api/v1/billers/{id}` | `fdx:bill.write` |
| GET | `/api/v1/billers/{refNum}/active` | `fdx:bill.read` |

#### AuthUser (8094)

| Method | Path | Auth |
|--------|------|------|
| POST | `/api/v1/iam/users` | Internal |
| GET | `/api/v1/test/public` | Public |
| GET | `/api/v1/test/secure` | Authenticated |

#### BillPayWorkerService (8090) — Mock

| Method | Path | Auth |
|--------|------|------|
| POST | `/api/mock/central1/pain002/{batchId}` | None |

### 9.2 OpenAPI specification

**File:** `APISpecs/accounts-api.yaml` (OpenAPI 3.0.3)

Covers Account Service with:
- Bearer JWT security scheme
- Scope annotations (`x-required-scopes`)
- `Idempotency-Key` header on create
- `If-Match` / `ETag` for optimistic locking
- Standard error responses (400, 401, 403, 404, 409, 422)

**Gap:** Only Account Service has OpenAPI. Other services are documented from Java controllers only.

### 9.3 HTTP conventions

| Header | Usage |
|--------|-------|
| `Authorization: Bearer <jwt>` | All secured endpoints |
| `Idempotency-Key` | Account create, holds, bill pay |
| `If-Match` | Account credit/debit, customer update |
| `ETag` | Returned on account/customer reads |
| `X-Request-Id` | Correlation ID (observability lib) |

---

## 10. Data Model Encyclopedia

### 10.1 AccountService ER diagram

```mermaid
erDiagram
  account {
    UUID id PK
    string customerId
    string accountNumber UK
    string accountType
    string status
    string currency
    decimal balance
    int version
    string requestFingerprint UK
  }
  account_hold {
    UUID id PK
    UUID accountId FK
    decimal amount
    string status
    string reason
    string requestFingerprint UK
  }
  account_transaction {
    UUID id PK
    UUID accountId FK
    string type
    decimal amount
    decimal balanceAfter
    string requestFingerprint
  }
  account ||--o{ account_hold : has
  account ||--o{ account_transaction : records
```

### 10.2 CustomerService

**Table `customers`:** Long id (auto), version, name fields, email (unique), phone, address, externalId (unique), kycStatus enum (PENDING, VERIFIED, FAILED), active, requestFingerprint, timestamps.

### 10.3 BillerService

**Table `billers`:** UUID id, customerId, name, referenceNumber, category, status, timestamps. Unique on (customer_id, reference_number).

### 10.4 PaymentOrchestrator

```mermaid
erDiagram
  payments {
    UUID payment_id PK
    string state
    UUID debtor_account_id
    string biller_ref_number
    string invoice_reference
    date execution_date
    decimal amount_value
    string amount_ccy
    UUID batch_id
    string idempotency_key UK
  }
  outbox {
    long id PK
    string topic
    UUID key
    text payloadJson
    string state
  }
  processed_events {
    string handler
    string event_id
  }
```

### 10.5 BillPayWorkerService

**Table `batches`:** batchId (UUID PK), status (OPEN, READY_EMITTED), timestamps.  
**Table `batch_lines`:** batchId, paymentId, lineNo, createdAt.

### 10.6 SettlementService

**Table `bill_batch_settlement`:** batchId, status enum (READY, FILE_BUILT, UPLOADED, SUBMITTED, FAILED), pain001FileName, centralReference, retryCount, lastError, timestamps.

### 10.7 Key enums

| Enum | Values | Location |
|------|--------|----------|
| `PaymentState` | FUNDS_HELD, BATCHED, SUBMITTED, POSTED, FAILED | PaymentOrchestrator |
| `KycStatus` | PENDING, VERIFIED, FAILED | CustomerService |
| `AccountStatus` | ACTIVE, SUSPENDED, CLOSED | commons-dto |
| `AccountType` | CHEQUING, SAVINGS, etc. | commons-dto |
| `HoldStatus` | ACTIVE, RELEASED | commons-dto |
| `TransactionType` | DEBIT, CREDIT, HOLD_PLACED, HOLD_RELEASED | AccountService |

---

## 11. Configuration, Deployment, and Local Development

### 11.1 Prerequisites

- Java 17 JDK
- Maven 3.8+
- PostgreSQL 14+ on `localhost:5432`
- Apache Kafka on `localhost:9092`
- Auth0 tenant with configured API, SPA app, M2M app, RBAC permissions

### 11.2 Database setup

Create one database per service:

```sql
CREATE DATABASE customerdb;
CREATE DATABASE accountsdb;
CREATE DATABASE paymentdb;
CREATE DATABASE billerdb;
CREATE DATABASE billpayworkerdb;
CREATE DATABASE settlementdb;
CREATE DATABASE eftdb;
CREATE DATABASE eftworkerdb;
```

Default credentials in dev YAML: `postgres` / `postgres`.

### 11.3 Local startup order

1. Start PostgreSQL and Kafka
2. `mvn install` on commons libraries
3. Start services (order flexible, but logical grouping):
   - **Foundation:** CustomerService (8083), AuthUser (8094), AccountService (8084), BillerService (8088)
   - **Payment pipeline:** PaymentOrchestrator (8086), BillPayWorkerService (8090), SettlementService (8080)

```bash
cd CustomerService && ./mvnw spring-boot:run
cd AccountService && ./mvnw spring-boot:run
# ... repeat for each service
```

### 11.4 Spring profiles

Three services support `dev` / `prod` profiles via `${SPRING_PROFILES_ACTIVE:dev}`:
- AccountService
- AuthUser
- CustomerService

**Production env vars** (examples):
- `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`
- `KAFKA_BOOTSTRAP_SERVERS`
- `AUTH0_DOMAIN`, `AUTH0_MGMT_CLIENT_ID`, `AUTH0_MGMT_CLIENT_SECRET`, `AUTH0_AUDIENCE`
- `JWK_SET_URI`, `SERVER_PORT`

### 11.5 Docker

Dockerfiles exist for: AccountService, AuthUser, CustomerService, SettlementService.

Pattern:
```dockerfile
FROM eclipse-temurin:17-jdk-jammy
COPY target/*.jar app.jar
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]
```

**Caveat:** Dockerfiles expose port 8080, but several services use different ports (8083–8094). Override with `SERVER_PORT` env var or fix Dockerfile.

**Missing:** docker-compose, Kubernetes manifests, Terraform, CI/CD pipelines.

### 11.6 Spring Boot version drift

| Service | Spring Boot version |
|---------|---------------------|
| PaymentOrchestrator, BillerService | 3.4.10 |
| AccountService, AuthUser, most others | 3.3.5 |
| CustomerService | 3.3.1 |
| AuthUser | 3.2.5 |

### 11.7 Testing

Only **context-load smoke tests** exist (`@SpringBootTest` + `contextLoads()`). No integration tests, no Testcontainers, no JaCoCo coverage. SettlementService has test dependency but no test directory.

### 11.8 Known gaps

| Gap | Impact |
|-----|--------|
| No frontend SPA | Cannot demo end-user flows |
| No API gateway | Clients must know all service URLs |
| No docker-compose | Manual infra setup |
| No CI/CD | Manual build/deploy |
| No DB migrations | Schema drift risk in production |
| EFT services are skeletons | EFT flows not functional |
| Central1/PAIN.001 are stubs | Settlement is simulated |
| Secrets in dev YAML | Dev-only; use env vars in prod |
| Minimal test coverage | Regression risk |

---

## 12. Error Handling and Resilience

### 12.1 Global exception handling

`GlobalExceptionHandler` in `commons-dto` provides a unified `ErrorResponse` envelope:

```json
{
  "error": {
    "code": "INSUFFICIENT_FUNDS",
    "message": "Insufficient funds",
    "details": "..."
  }
}
```

Registered via `@RestControllerAdvice` with `@Order(HIGHEST_PRECEDENCE)`.

### 12.2 Resilience4j

Present in PaymentOrchestrator and CustomerService `pom.xml` for circuit breaker support on Feign calls (configuration in application YAML).

### 12.3 Settlement retry logic

`SettlementProcessor` retries failed Central1 uploads up to **3 times** via `bill.batch.retry` topic.self-consumption. After max retries, publishes to `bill.batch.dlq` for manual review.

### 12.4 Idempotency patterns summary

| Layer | Mechanism |
|-------|-----------|
| HTTP | `Idempotency-Key` header |
| Database | Unique constraints on fingerprint/idempotency_key |
| Kafka | `processed_events` table per handler+eventId |
| Settlement | Skip if already UPLOADED/SUBMITTED with centralReference |

---

## 13. Appendix

### 13.1 Glossary

| Term | Definition |
|------|------------|
| **PAIN.001** | ISO 20022 Customer Credit Transfer Initiation message (outbound payment file) |
| **PAIN.002** | ISO 20022 Payment Status Report (inbound response per payment) |
| **Central1** | Canadian payments network (stubbed in this project) |
| **Outbox pattern** | Write event to DB in same transaction as business data; async publisher sends to Kafka |
| **M2M** | Machine-to-machine OAuth2 client_credentials grant |
| **PKCE** | Proof Key for Code Exchange — secure SPA auth flow with Auth0 |
| **KYC** | Know Your Customer — identity verification before account access |
| **Hold** | Temporary reservation of funds reducing available balance |
| **FDX** | Financial Data Exchange — scope naming convention for API permissions |
| **Zero-trust** | Each service validates JWT independently; no trusted network assumption |

### 13.2 Future work

1. Implement EFTService and EFTWorkerService
2. Build SPA frontend with Auth0 PKCE
3. Add API gateway (or BFF) for unified client access
4. Add Flyway/Liquibase migrations
5. Expand OpenAPI specs for all services
6. Add docker-compose for local dev
7. Set up CI/CD (GitHub Actions per repo)
8. Implement real PAIN.001 generation and Central1 integration
9. Add integration tests with Testcontainers
10. Align Spring Boot versions across services

### 13.3 Complete Java file index (153 files)

#### AccountService (18 files)
`AccountServiceApplication.java`, `config/SchedulingConfig.java`, `controller/AccountController.java`, `controller/TransactionController.java`, `mapper/AccountMapper.java`, `mapper/TransactionMapper.java`, `model/Account.java`, `model/AccountHold.java`, `model/HoldType.java`, `model/Transaction.java`, `model/TransactionStatus.java`, `model/TransactionType.java`, `repository/AccountHoldRepository.java`, `repository/AccountRepository.java`, `repository/TransactionRepository.java`, `service/AccountService.java`, `service/TransactionService.java`, `service/TransactionSpecifications.java`, `util/Fingerprints.java`, `test/AccountServiceApplicationTests.java`

#### AuthUser (8 files)
`AuthUserApplication.java`, `controller/CreateUserController.java`, `controller/TestController.java`, `dto/CreateUserRequest.java`, `service/Auth0UserService.java`, `service/ManagementTokenService.java`, `test/AuthUserApplicationTests.java`

#### BillerService (9 files)
`BillPaymentServiceApplication.java`, `controller/BillerController.java`, `dto/BillerRequest.java`, `dto/BillerResponse.java`, `dto/PageResponse.java`, `model/Biller.java`, `repository/BillerRepository.java`, `service/BillerService.java`, `test/BillPaymentServiceApplicationTests.java`

#### BillPayWorkerService (10 files)
`BillPayWorkerServiceApplication.java`, `domain/Batch.java`, `domain/BatchLine.java`, `kafka/BillPayRequestedListener.java`, `mocksettlement/Central1MockController.java`, `mocksettlement/Central1Simulator.java`, `repo/BatchLineRepository.java`, `repo/BatchRepository.java`, `service/BillPayWorkerService.java`, `test/BillPayWorkerServiceApplicationTests.java`

#### commons-dto (44 files)
**Account DTOs:** `AccountBalanceResponse.java`, `AccountOwnerResponse.java`, `AccountRequest.java`, `AccountResponse.java`, `AccountStatus.java`, `AccountSubType.java`, `AccountType.java`, `AmountDTO.java`, `CreateHoldRequest.java`, `CustomerResponse.java`, `HoldResponse.java`, `HoldStatus.java`, `KycStatus.java`, `PostingRequest.java`, `TransactionRequest.java`, `TransactionResponse.java`

**Bill pay DTOs:** `billpay/dto/Pain002FileMessage.java`

**Events:** `BillBatchReady.java`, `BillBatchReadyEvent.java`, `BillBatchRetry.java`, `BillBatchRetryEvent.java`, `BillBatchSubmitted.java`, `BillBatchSubmittedEvent.java`, `BillPayEnqueued.java`, `BillPayRequested.java`, `BillpayStatusEvent.java`, `Pain002Message.java`

**Exceptions (18):** `AccountNotFoundException.java`, `BadRequestException.java`, `ConflictException.java`, `ConsentNotFoundException.java`, `CustomerNotFoundException.java`, `ForbiddenException.java`, `GlobalExceptionHandler.java`, `InsufficientFundsException.java`, `InvalidTransitionException.java`, `JwtAuthenticationException.java`, `OwnerAccessDeniedException.java`, `PreconditionRequiredException.java`, `ResourceNotFoundException.java`, `UnauthorizedAccessException.java`, `UpstreamException.java`, `ValidationException.java`, `VersionMismatchException.java`

**Shared:** `commons/dto/ErrorResponse.java`

#### commons-observability (3 files)
`autoconfig/WebLoggingAutoConfiguration.java`, `http/CidFeignInterceptor.java`, `web/CorrelationAndAccessLogFilter.java`

#### commons-security (4 files)
`CurrentUser.java`, `DefaultSecurityConfig.java`, `FeignTokenRelayConfig.java`, `JwtToAuthConverter.java`

#### CustomerService (17 files)
`CusomerServiceApplication.java`, `client/AuthServiceClient.java`, `controller/CustomerController.java`, `dto/CustomerCreatedResponse.java`, `dto/CustomerRegistrationRequest.java`, `dto/CustomerRequest.java`, `dto/CustomerResponse.java`, `dto/UpdateCustomerRequest.java`, `dto/UpdateKycStatusRequest.java`, `mapper/CustomerMapper.java`, `model/Customer.java`, `model/KycStatus.java`, `repository/CustomerRepository.java`, `service/CustomerService.java`, `util/Fingerprints.java`, `test/CusomerServiceApplicationTests.java`

#### EFTService (3 files) — skeleton
`EftServiceApplication.java`, `controller/ExternalAccountController.java`, `test/EftServiceApplicationTests.java`

#### EFTWorkerService (2 files) — skeleton
`EftWorkerServiceApplication.java`, `test/EftWorkerServiceApplicationTests.java`

#### PaymentOrchestrator (24 files)
`PaymentOrchestratorApplication.java`, `client/AccountClient.java`, `client/AccountM2MClient.java`, `client/BillerRegistryClient.java`, `controller/PaymentController.java`, `domain/Outbox.java`, `domain/Payment.java`, `domain/PaymentState.java`, `domain/ProcessedEvent.java`, `domain/RetryTicket.java`, `dto/AmountDto.java`, `dto/BillPayRequest.java`, `dto/PaymentAcceptedResponse.java`, `repo/OutboxRepo.java`, `repo/PaymentRepo.java`, `repo/ProcessedEventRepo.java`, `repo/RetryTicketRepo.java`, `security/FeignM2MOAuth2Config.java`, `service/BillPayOrchestrator.java`, `service/BillPayValidator.java`, `service/EnqueuedConsumer.java`, `service/OutboxPublisher.java`, `service/StatusConsumer.java`, `service/SubmittedConsumer.java`, `test/PaymentOrchestratorApplicationTests.java`

#### SettlementService (9 files)
`SettlementServiceApplication.java`, `domain/BillBatchSettlement.java`, `domain/SettlementStatus.java`, `kafka/SettlementKafkaListeners.java`, `repo/BillBatchSettlementRepository.java`, `service/Central1Client.java`, `service/Pain001Builder.java`, `service/SettlementEventPublisher.java`, `service/SettlementProcessor.java`

### 13.4 Use-case document index

| File | Domain |
|------|--------|
| `UseCases/AccountsUseCase.txt` | Account CRUD, holds, postings |
| `UseCases/BillPaymentUseCase.txt` | Event-driven bill payment (10 steps) |
| `UseCases/CustomerUseCase.txt` | Registration, profile, KYC |
| `UseCases/SecurityUseCase.txt` | Auth0, SPA, M2M flows |

### 13.5 Inter-service URL reference (dev)

| Variable | Default URL |
|----------|-------------|
| `auth.service.url` | `http://localhost:8094` |
| `account.service.url` | `http://localhost:8084` |
| `biller.service.url` | `http://localhost:8088` |

---

*End of BankStack Complete Guide*
