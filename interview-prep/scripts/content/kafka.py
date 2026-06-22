# Kafka, outbox, saga content

BODY = r"""
# Kafka, Outbox & Saga — Interview Guide

Kafka and event-driven patterns appear in both **BankStack** (bill-pay saga) and **Streamflix** (upload → transcode pipeline). This file explains theory first, then how each project applies it.

---

# Internals deep dive: Kafka architecture

## Core terms

| Term | Meaning |
|------|---------|
| **Broker** | Server storing topic partitions |
| **Topic** | Named log split into **partitions** |
| **Partition** | Ordered, append-only sequence of records |
| **Offset** | Position within partition |
| **Consumer group** | Set of consumers sharing work — each partition assigned to at most one consumer in group |
| **Replication factor** | Copies of partition across brokers; **ISR** = in-sync replicas eligible for leader |

## Ordering guarantee

Ordering is **per partition only**. Producers should use a **key** (e.g. `paymentId`, `videoId`) so all events for one aggregate land in one partition.

## Consumer offset commit

- **Auto commit:** simple but can lose or duplicate on crash timing.
- **Manual commit after processing:** at-least-once — if crash after process before commit, message redelivered. **Idempotent consumer** required.

`max.poll.interval.ms` must exceed longest processing time — Streamflix transcode consumer blocks on K8s Job watch; must tune accordingly.

## acks and durability

Producer `acks=all` waits for ISR acknowledgment — strongest durability. `acks=1` leader only; `acks=0` fire-and-forget.

---

# Internals deep dive: Transactional outbox

## The dual-write problem

You need to update database **and** publish to Kafka. If you commit DB then crash before `kafka.send()`, downstream never sees event. If you send first then DB rollback, ghost events appear.

## Outbox solution

In the **same database transaction** as business write, insert row into `outbox` / `outbox_events` with payload and status PENDING. Separate **relay** publishes to Kafka and marks PUBLISHED.

| | BankStack | Streamflix |
|---|-----------|------------|
| Table | `outbox` in paymentdb | `outbox_events` in shared PostgreSQL |
| Relay | OutboxPublisher @ 5s | OutboxRelay @ 1s in transcoder-service |
| Concurrency | Single poller | `FOR UPDATE SKIP LOCK LOCKED` batch claim |
| Events | BillPayRequested, etc. | video.uploaded, video.transcoded |

## Alternatives

- **Debezium CDC:** read PostgreSQL WAL — lower latency, no polling, extra infra.
- **XA two-phase commit:** avoided — availability and complexity.

BankStack gap: FAILED outbox rows without retry/DLQ. Streamflix gap: relay coupled to transcoder deployment.

---

# Internals deep dive: Saga vs 2PC

**Two-phase commit** locks all participants until coordinator decides — fragile under network partitions, poor availability.

**Saga:** series of **local transactions** with **compensating actions**. BankStack bill pay:

```
FUNDS_HELD → BATCHED → SUBMITTED → POSTED | FAILED
```

1. Sync Feign **place hold** (AccountService)
2. Local TX: save Payment + outbox
3. Kafka drives batch, settlement, PAIN.002
4. POSTED → M2M debit + release hold; FAILED → release hold

Compensation today: hold release only — no customer notification saga.

---

# Internals deep dive: Idempotency layers

1. **HTTP Idempotency-Key** — client retries same key → same response, no duplicate payment row.
2. **DB constraints** — unique `idempotency_key`, `requestFingerprint`.
3. **Consumer dedup** — BankStack `processed_events(handler, eventId)`; Streamflix `VideoClaimService` skips if status already TRANSCODING/READY.

At-least-once + three layers ≈ safe money movement. Not mathematical exactly-once end-to-end.

---

# Interview questions (Kafka & events)

## Q: Explain Kafka consumer groups and rebalancing

### Answer

Consumers with the **same group.id** divide partitions among themselves — max one consumer per partition per group. If consumers exceed partitions, extras idle. If consumer dies, **rebalance** reassigns partitions — in-flight messages may be redelivered after rebalance completes.

During rebalance, stop-the-world pause if processing is slow — tune `session.timeout.ms`, `heartbeat.interval.ms`, and use cooperative sticky assignor in newer clients to reduce churn.

---

## Q: At-least-once vs exactly-once

### Answer

**At-most-once:** commit offset before process — can lose messages on crash.

**At-least-once:** process then commit — can duplicate on crash. Fix with idempotent handlers.

**Exactly-once** (Kafka sense): transactional producer + read-process-write in same transaction — heavy, limited to Kafka-streams patterns. Most microservices use **at-least-once + idempotency** as BankStack and Streamflix document honestly.

---

## Q: What is a dead-letter topic (DLT)?

### Answer

After N failed processing attempts, move message to **DLT** instead of blocking partition forever (**poison pill**). Operators monitor DLT depth, fix bug, replay messages. Spring Kafka `DefaultErrorHandler` + `DeadLetterPublishingRecoverer`. Neither project implements DLT fully today — strong "productionize first" answer.

---

## Q: Why Kafka over RabbitMQ for these projects?

### Answer

**Kafka:** high-throughput durable log, replay for new consumers, multiple consumer groups read same events (transcoder + future analytics). **RabbitMQ:** task queue, per-message ack, routing flexibility — better for job queues with per-task workers at smaller scale. BankStack batch pipeline and Streamflix event log fit Kafka's model.

---

## Q: Partition key strategy

### Answer

BankStack: key by payment/batch id for ordered saga steps per payment. Streamflix OutboxRelay uses `aggregateId` (videoId) as key — all upload events for one video ordered in partition. Hot key risk if one creator uploads thousands simultaneously — monitor partition lag.

---

## Q: Design Kafka topics for bill pay (BankStack)

### Answer

Pipeline: `billpay.requested` → worker → `billpay.enqueued` → `bill.batch.ready` → Settlement → `bill.batch.submitted` → mock `central1.pain002` → `billpay.status`. Retry/DLQ topics for settlement failures. Each transition maps to PaymentState enum in PaymentOrchestrator database — source of truth for customer-visible status while Kafka moves work.

---

## Q: How does Streamflix outbox relay work?

### Answer

Upload `complete()` writes STAGED + outbox row in one `@Transactional`. OutboxRelay in transcoder-service polls every 1s, `SELECT ... FOR UPDATE SKIP LOCKED` claims batch, publishes to Kafka, marks published. SKIP LOCKED lets multiple relay instances run without duplicate publish from same rows. Trade-off: relay lives in transcoder-service (coupling) instead of standalone service or Debezium.

---

## Q: Poison message handling

### Answer

If consumer throws on every redelivery (bad payload), partition stalls. Pattern: try/catch, count retries in headers, send to DLT, commit offset. BankStack BillPayRequestedListener rethrows — can block partition. Production: DefaultErrorHandler, alert on failure rate, manual replay tool.
"""


def build() -> str:
    return BODY.strip()
