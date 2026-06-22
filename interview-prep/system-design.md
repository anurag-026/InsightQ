# System Design

Practice aloud 45 min each. Use structured template: requirements, API, data, scale, failures.

# Interview questions

## Q196: Design a payment/wallet system (your home turf — they WILL pick this after seeing NeoBank). Must cover: idempotency, double-entry ledger, consistency over availability, reconciliation.

### Answer

Structure HLD answers: **requirements** → **API/entities** → **data flow** → **storage** → **consistency model** → **failure handling** → **scale** path.

Payment: idempotency keys, ledger/double-entry, holds before debit, async settlement, reconciliation. Video: control vs data plane, presigned upload, queue+workers transcode, CDN playback. Rate limiter: token bucket in Redis, Lua for atomicity, 429 + Retry-After.

---

## Q197: Design a URL shortener (the classic — encoding, collisions, 301 vs 302, cache, scale reads).

### Answer

**Question:** Design a URL shortener (the classic — encoding, collisions, 301 vs 302, cache, scale reads).

Explain from first principles under **System Design**: define terms, walk through mechanism step-by-step, give BankStack or Streamflix example if applicable, note production edge cases. Avoid one-line answers — interviewers want to hear you think aloud.

---

## Q198: Design a rate limiter as a service (you built one in-process — now distribute it: Redis, token bucket, race conditions, fail-open vs fail-closed).

### Answer

Structure HLD answers: **requirements** → **API/entities** → **data flow** → **storage** → **consistency model** → **failure handling** → **scale** path.

Payment: idempotency keys, ledger/double-entry, holds before debit, async settlement, reconciliation. Video: control vs data plane, presigned upload, queue+workers transcode, CDN playback. Rate limiter: token bucket in Redis, Lua for atomicity, 429 + Retry-After.

---

## Q199: Design a notification service (fan-out, priorities, dedup, user preferences, retries, DLQ — maps to your Kafka consumers).

### Answer

**Question:** Design a notification service (fan-out, priorities, dedup, user preferences, retries, DLQ — maps to your Kafka consumers).

Explain from first principles under **System Design**: define terms, walk through mechanism step-by-step, give BankStack or Streamflix example if applicable, note production edge cases. Avoid one-line answers — interviewers want to hear you think aloud.

---

## Q200: Design video streaming end to end (your project at 100x: chunked upload, transcoding pipeline, HLS, CDN, metadata, resume-watching).

### Answer

Structure HLD answers: **requirements** → **API/entities** → **data flow** → **storage** → **consistency model** → **failure handling** → **scale** path.

Payment: idempotency keys, ledger/double-entry, holds before debit, async settlement, reconciliation. Video: control vs data plane, presigned upload, queue+workers transcode, CDN playback. Rate limiter: token bucket in Redis, Lua for atomicity, 429 + Retry-After.

---

## Q201: Design WhatsApp/chat (websockets, delivery receipts, online status, message ordering).

### Answer

**Question:** Design WhatsApp/chat (websockets, delivery receipts, online status, message ordering).

Explain from first principles under **System Design**: define terms, walk through mechanism step-by-step, give BankStack or Streamflix example if applicable, note production edge cases. Avoid one-line answers — interviewers want to hear you think aloud.

---

## Q202: Design a news feed (push vs pull, celebrity problem, ranking, caching).

### Answer

**Question:** Design a news feed (push vs pull, celebrity problem, ranking, caching).

Explain from first principles under **System Design**: define terms, walk through mechanism step-by-step, give BankStack or Streamflix example if applicable, note production edge cases. Avoid one-line answers — interviewers want to hear you think aloud.

---

## Q203: Design BookMyShow / ticket booking (seat locking — directly reuses your pessimistic-locking knowledge).

### Answer

**Question:** Design BookMyShow / ticket booking (seat locking — directly reuses your pessimistic-locking knowledge).

Explain from first principles under **System Design**: define terms, walk through mechanism step-by-step, give BankStack or Streamflix example if applicable, note production edge cases. Avoid one-line answers — interviewers want to hear you think aloud.

---

## Q204: Building blocks you must explain cold: consistent hashing, CAP (and why "CP vs AP" is mostly about behavior during partitions), quorum reads/writes, leader election (concept), bloom filters, CDC/outbox, backpressure.

### Answer

**B-tree index** (PostgreSQL default): balanced tree, O(log n) seeks. **Composite index (a,b,c)** used when query filters on leading prefix `a`, or `a,b`, etc. — not when filtering only `c`.

**Function on column** (`UPPER(email)`) prevents index use unless expression index created.

**EXPLAIN ANALYZE** runs query, shows actual rows, seq scan vs index scan — always run before/after index on slow query. Covering index includes all SELECT columns — index-only scan avoids heap fetch.

---

## Q205: Design a parking lot (classes, interfaces, extensibility for pricing strategies).

### Answer

**Question:** Design a parking lot (classes, interfaces, extensibility for pricing strategies).

Explain from first principles under **System Design**: define terms, walk through mechanism step-by-step, give BankStack or Streamflix example if applicable, note production edge cases. Avoid one-line answers — interviewers want to hear you think aloud.

---

## Q206: Design Splitwise (debt simplification = graph), an elevator system (state machine, scheduling), a vending machine (state pattern), Snake & Ladder.

### Answer

**Question:** Design Splitwise (debt simplification = graph), an elevator system (state machine, scheduling), a vending machine (state pattern), Snake & Ladder.

Explain from first principles under **System Design**: define terms, walk through mechanism step-by-step, give BankStack or Streamflix example if applicable, note production edge cases. Avoid one-line answers — interviewers want to hear you think aloud.

---

## Q207: SOLID — one-line definition + a violation you actually fixed in your own code for each letter.

### Answer

**Question:** SOLID — one-line definition + a violation you actually fixed in your own code for each letter.

Explain from first principles under **System Design**: define terms, walk through mechanism step-by-step, give BankStack or Streamflix example if applicable, note production edge cases. Avoid one-line answers — interviewers want to hear you think aloud.

---

## Q208: Design patterns: explain Strategy, Builder, Factory, Singleton (thread-safe variants), Observer, Adapter, Decorator — each with WHERE it exists in Spring/Kafka/your code (e.g. BeanFactory=factory, @Transactional=proxy/decorator, Kafka consumers=observer, your interest calc=strategy).

### Answer

**B-tree index** (PostgreSQL default): balanced tree, O(log n) seeks. **Composite index (a,b,c)** used when query filters on leading prefix `a`, or `a,b`, etc. — not when filtering only `c`.

**Function on column** (`UPPER(email)`) prevents index use unless expression index created.

**EXPLAIN ANALYZE** runs query, shows actual rows, seq scan vs index scan — always run before/after index on slow query. Covering index includes all SELECT columns — index-only scan avoids heap fetch.

---

## Q209: Write a thread-safe Singleton; then explain why enum singleton is better; then explain why DI made singletons mostly obsolete.

### Answer

**B-tree index** (PostgreSQL default): balanced tree, O(log n) seeks. **Composite index (a,b,c)** used when query filters on leading prefix `a`, or `a,b`, etc. — not when filtering only `c`.

**Function on column** (`UPPER(email)`) prevents index use unless expression index created.

**EXPLAIN ANALYZE** runs query, shows actual rows, seq scan vs index scan — always run before/after index on slow query. Covering index includes all SELECT columns — index-only scan avoids heap fetch.

---
# Q196. Design a Payment/Wallet System

This is one of the most common senior backend/system design questions because it tests transactions, consistency, concurrency, and distributed systems knowledge.

---

## Functional Requirements

1. Create wallet
2. Add money
3. Transfer money between users
4. View transaction history
5. Refund transactions
6. Support millions of transactions

---

## Non-Functional Requirements

* No money loss
* No double spending
* Strong consistency
* High durability
* Auditability
* Idempotent APIs

For payments:

> Consistency > Availability

If systems are partitioned, it's better to reject a payment than create incorrect balances.

---

# High Level Architecture

```text
Client
   |
API Gateway
   |
Wallet Service
   |
Ledger Service
   |
PostgreSQL
   |
Kafka
   |
Notification Service
```

---

# Why Not Store Balance Directly?

Bad approach:

```sql
wallet
-------
user_id
balance
```

Transaction:

```java
balance -= 100;
```

Race condition:

Two requests read balance=1000.

Both deduct 100.

Expected:

800

Actual:

900

---

# Double Entry Ledger

Banks never modify balance directly.

Instead:

```text
Transaction:
User A -> User B

Debit A = 100
Credit B = 100
```

Ledger Table:

```sql
ledger_entries

id
transaction_id
account_id
entry_type
amount
```

Example:

```text
A Debit 100
B Credit 100
```

Total system money remains constant.

---

# Balance Calculation

Balance is derived.

```sql
SUM(CREDITS)-SUM(DEBITS)
```

Usually balance snapshot is cached for fast reads.

Ledger remains source of truth.

---

# Transfer Flow

### Step 1

Request:

```json
{
  "from":"A",
  "to":"B",
  "amount":100
}
```

---

### Step 2

Validate:

* wallet exists
* enough balance
* limits

---

### Step 3

Start DB transaction

```sql
BEGIN;
```

Lock sender row:

```sql
SELECT *
FROM wallet
WHERE id='A'
FOR UPDATE;
```

---

### Step 4

Create ledger entries

```text
Debit A 100
Credit B 100
```

---

### Step 5

Commit

```sql
COMMIT;
```

Atomicity guaranteed.

---

# Idempotency

Big interview favorite.

Problem:

Client timeout.

Client retries.

Without protection:

```text
Transfer 100
Transfer 100
```

Money deducted twice.

---

Solution:

Client sends

```http
Idempotency-Key: xyz123
```

Store:

```sql
idempotency_table

key
response
status
```

If key exists:

Return old response.

No duplicate processing.

---

# Reconciliation

Critical payment concept.

Internal ledger:

```text
Txn 123 Success
```

Bank says:

```text
Txn Failed
```

Mismatch.

---

Daily reconciliation job:

```text
Internal records
VS
Bank records
```

Find discrepancies.

Generate adjustment entries.

Never directly edit ledger.

Always create compensating transactions.

---

# Failure Cases

### Money deducted but receiver not credited

Prevented by single DB transaction.

Either:

```text
Both succeed
```

or

```text
Both rollback
```

---

### Service crashes after commit

Transaction already persisted.

Safe.

---

### Kafka publish fails

Use Outbox Pattern.

---

# Outbox Pattern

Within same transaction:

```sql
ledger_entry
outbox_event
```

Commit together.

Background worker:

```text
Read outbox
Publish Kafka
Mark sent
```

Guarantees no lost events.

---

# Scaling

### Reads

Use replicas.

### Writes

Partition by account_id.

### Hot accounts

Special sharding strategy.

---

# CAP

Wallet systems are generally CP.

During partition:

Reject transaction.

Never create inconsistent balances.

---

# Q197. Design URL Shortener

Think TinyURL/Bitly.

---

## Requirements

```text
Long URL -> Short URL
Redirect
Analytics
Expiration
```

---

# Flow

```text
Long URL
   |
Shortener Service
   |
DB
```

---

# Generating Short URL

Use Base62:

```text
0-9
a-z
A-Z
```

62 characters.

Example:

```text
ID = 125

Base62 = cb
```

URL:

```text
tiny.com/cb
```

---

# Why Base62?

Short URLs.

Example:

```text
1000000000
```

Base10:

```text
1000000000
```

Base62:

```text
15ftgF
```

Much shorter.

---

# Collision Handling

### Counter Based

```sql
AUTO_INCREMENT
```

No collisions.

Preferred.

---

### Hash Based

MD5/SHA.

Possible collisions.

Need checking.

Less common.

---

# Redirect Flow

```text
GET /abc
```

Lookup:

```sql
abc -> google.com
```

Return redirect.

---

# 301 vs 302

### 301

Permanent redirect.

Browser caches aggressively.

Best for most URL shorteners.

---

### 302

Temporary redirect.

Allows changing target later.

Bitly often uses 302.

---

# Scaling Reads

Reads >> Writes

1000x more redirects.

---

Cache:

```text
Redis
```

Flow:

```text
Redis
   |
Miss
   |
DB
```

---

# Database Sharding

```text
short_code hash
```

Used as shard key.

---

# Analytics

Publish event:

```text
redirect clicked
```

Kafka

Consumers aggregate stats.

---

# Q198. Design Rate Limiter Service

---

## Goal

Protect APIs.

Example:

```text
100 requests/minute
```

---

# Algorithms

### Fixed Window

Simple.

Problem:

Burst at boundary.

---

### Sliding Window

Accurate.

More memory.

---

### Token Bucket (Most Popular)

Bucket:

```text
capacity=100
```

Tokens refill.

Request consumes token.

No token → reject.

---

# Distributed Architecture

```text
API
 |
Rate Limiter Service
 |
Redis
```

---

# Why Redis?

Atomic operations.

Fast.

Shared across servers.

---

# Redis Key

```text
user:123
```

Value:

```text
tokens=80
```

---

# Race Conditions

Multiple servers.

Need atomic update.

Use:

```lua
Lua Script
```

Redis executes atomically.

---

# Flow

```text
Request
 |
Check Tokens
 |
Consume
 |
Allow/Reject
```

---

# Fail Open vs Fail Closed

### Fail Open

Redis down.

Allow traffic.

Good for user-facing systems.

Risk:

Overload.

---

### Fail Closed

Redis down.

Reject all.

Good for payments/security.

Risk:

User impact.

---

# Multi-Level Limits

```text
Per User
Per IP
Per API Key
Per Endpoint
```

---

# Q199. Design Notification Service

---

## Channels

* Email
* SMS
* Push
* In-App

---

# Architecture

```text
Producer Services
      |
      Kafka
      |
Notification Service
      |
Channel Workers
```

---

# Why Kafka?

Traffic spikes.

Decoupling.

Retry support.

---

# Fan-Out

Single event:

```text
Order Delivered
```

Generate:

```text
Email
Push
SMS
```

---

# User Preferences

Store:

```text
email=true
sms=false
push=true
```

Filter before sending.

---

# Deduplication

Prevent:

```text
same notification x10
```

Store:

```text
event_id
```

Redis cache.

---

# Priorities

Queues:

```text
Critical
High
Normal
Low
```

Password reset > Marketing email.

---

# Retry

Transient failures:

```text
1 min
5 min
30 min
```

Exponential backoff.

---

# Dead Letter Queue

After max retries:

```text
DLQ
```

Manual inspection.

---

# Q200. Design Video Streaming Platform

Think YouTube.

---

# Upload Flow

```text
Client
 |
Chunk Upload
 |
Object Storage
```

---

# Why Chunk Upload?

10 GB upload may fail.

Resume from chunk 57.

No restart.

---

# Metadata

Store:

```text
title
description
owner
duration
status
```

DB.

---

# Transcoding Pipeline

Upload complete:

```text
Kafka Event
```

Worker creates:

```text
240p
480p
720p
1080p
```

Using FFmpeg.

---

# Storage

```text
Original
Transcoded Versions
```

Object Storage.

---

# HLS

Instead of downloading whole file.

Create:

```text
playlist.m3u8
```

and

```text
segment1.ts
segment2.ts
```

Streaming becomes adaptive.

---

# CDN

Most important scaling layer.

```text
User
 |
CDN
 |
Origin Storage
```

Reduces latency massively.

---

# Resume Watching

Store:

```sql
user_id
video_id
last_position
```

Resume from timestamp.

---

# Q201. Design WhatsApp

---

# Connection

Use WebSockets.

Persistent bidirectional communication.

---

# Flow

```text
Sender
 |
Chat Service
 |
Kafka
 |
Receiver
```

---

# Message States

```text
Sent
Delivered
Read
```

---

# Delivery Receipt

Receiver ACKs.

Server updates status.

---

# Online Status

Store:

```text
user -> websocket server
```

in Redis.

---

# Message Ordering

Attach sequence number.

```text
msg1
msg2
msg3
```

Client sorts.

---

# Offline User

Store message in DB.

Deliver on reconnect.

---

# Q202. Design News Feed

---

# Push vs Pull

### Push

Precompute feeds.

Fast reads.

Expensive writes.

---

### Pull

Compute at request time.

Cheap writes.

Slow reads.

---

# Hybrid

Most social networks use hybrid.

---

# Celebrity Problem

Celebrity:

```text
100M followers
```

Pushing post to everyone impossible.

Use pull for celebrities.

Push for normal users.

---

# Ranking

Signals:

```text
likes
shares
comments
recency
relationship
```

ML ranking later.

---

# Caching

Redis.

Hot feeds cached.

---

# Q203. Design BookMyShow

---

# Biggest Problem

Seat booking race condition.

---

Two users:

```text
Seat A1
```

Both click simultaneously.

Only one should win.

---

# Seat Locking

Table:

```sql
seat_lock
```

Lock seat:

```sql
SELECT ...
FOR UPDATE
```

---

# Flow

1. Lock seat
2. Create reservation
3. 5-minute timeout
4. Payment success
5. Confirm booking

---

# If Payment Fails

Release lock.

---

# Why Pessimistic Lock?

Because overselling tickets is unacceptable.

---

# Q204. Core Distributed Systems Concepts

## Consistent Hashing

Adds/removes servers with minimal data movement.

Used in:

```text
Redis Cluster
Cassandra
Kafka partition assignment
```

---

## CAP Theorem

During network partition:

Choose:

```text
Consistency
or
Availability
```

Not both.

---

### CP

Reject requests.

Correct data.

Example:

Payment systems.

---

### AP

Serve requests.

Possibly stale data.

Example:

Social feeds.

---

## Quorum Reads/Writes

N replicas.

```text
W = write quorum
R = read quorum
```

If:

```text
R + W > N
```

Strong consistency possible.

Example:

```text
N=3
W=2
R=2
```

---

## Leader Election

One node becomes leader.

Coordinates writes.

Common algorithms:

```text
Raft
Paxos
ZooKeeper
```

---

## Bloom Filter

Probabilistic structure.

Answers:

```text
Definitely Not Present
Possibly Present
```

Used to avoid unnecessary DB queries.

---

## CDC

Change Data Capture.

Capture DB changes.

Example:

Debezium.

---

## Outbox Pattern

Transaction:

```text
Business Data
+
Event
```

Written together.

Prevents lost events.

---

## Backpressure

Consumer slower than producer.

System signals:

```text
Slow down
```

Prevents crashes and memory explosion.

---

# Q205. Parking Lot Design

Classes:

```java
Vehicle
Car
Bike
Truck
```

---

```java
ParkingSpot
CompactSpot
LargeSpot
```

---

```java
PricingStrategy
```

Implementations:

```java
HourlyPricing
WeekendPricing
```

Strategy Pattern.

---

```java
Ticket
ParkingLot
Floor
```

---

Extensible because new vehicle types don't require modifying existing logic.

---

# Q206. Splitwise / Elevator / Vending Machine / Snake & Ladder

## Splitwise

Store expenses.

Graph:

```text
A owes B 100
B owes C 100
```

Simplify:

```text
A owes C 100
```

Use graph optimization.

---

## Elevator

State Machine:

```text
IDLE
MOVING_UP
MOVING_DOWN
DOOR_OPEN
```

Scheduling:

* SCAN algorithm
* LOOK algorithm

Similar to disk scheduling.

---

## Vending Machine

State Pattern:

```text
Idle
MoneyInserted
ItemSelected
Dispensing
```

Each state controls valid actions.

---

## Snake & Ladder

Entities:

```java
Board
Player
Snake
Ladder
Dice
Game
```

Simulation-based design.

---

# Q207. SOLID

## S - Single Responsibility

One class = one reason to change.

Violation fixed:

```java
UserService
```

doing validation + persistence + email.

Split responsibilities.

---

## O - Open Closed

Open for extension.

Closed for modification.

Used Strategy Pattern instead of giant if-else.

---

## L - Liskov

Subclass must replace parent safely.

Bad:

```java
Square extends Rectangle
```

breaks behavior.

---

## I - Interface Segregation

Small interfaces.

Instead of:

```java
Worker
```

with 20 methods.

Split interfaces.

---

## D - Dependency Inversion

Depend on abstractions.

```java
PaymentGateway
```

instead of Razorpay implementation directly.

Spring DI follows DIP heavily.

---

# Q208. Design Patterns

## Strategy

Different algorithms interchangeable.

Example:

Interest calculation strategies.

Spring:

```text
Multiple Bean implementations
```

selected dynamically.

---

## Builder

Complex object creation.

```java
User.builder()
```

Lombok Builder.

---

## Factory

Object creation delegated.

Spring:

```text
BeanFactory
ApplicationContext
```

---

## Singleton

One instance.

Spring Beans are singleton by default.

---

## Observer

Publisher → Subscribers.

Kafka:

```text
Topic
Consumers
```

Perfect Observer example.

---

## Adapter

Convert one interface to another.

Example:

Third-party payment SDK wrapper.

---

## Decorator

Adds behavior without modifying object.

Spring AOP:

```java
@Transactional
```

Proxy wraps original bean and adds transaction behavior.

---

# Q209. Thread-Safe Singleton

```java
public class Singleton {

    private static volatile Singleton instance;

    private Singleton(){}

    public static Singleton getInstance() {

        if(instance == null) {

            synchronized (Singleton.class) {

                if(instance == null) {
                    instance = new Singleton();
                }
            }
        }

        return instance;
    }
}
```

### Why volatile?

Prevents instruction reordering.

Without it, another thread may see a partially constructed object.

---

## Enum Singleton

```java
public enum Singleton {
    INSTANCE;
}
```

Advantages:

* Thread safe by JVM
* Serialization safe
* Reflection safe
* Simpler

Recommended singleton implementation in Java.

---

## Why DI Made Singletons Less Important

Historically:

```java
MyService.getInstance()
```

everywhere.

Problems:

* Hard to test
* Global state
* Tight coupling

With Spring:

```java
@Autowired
MyService
```

Container manages lifecycle.

Benefits:

* Easy mocking
* Dependency injection
* Loose coupling
* Better testing

Today, most enterprise applications use Spring-managed singleton beans rather than manually implemented Singleton patterns.
