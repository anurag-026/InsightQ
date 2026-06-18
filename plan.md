# Interview Readiness Plan — Anurag Mishra (SDE-1 / Java Backend)

Goal: every line on `resume-backend-optimized.tex` is something you have **built, measured, or can whiteboard from memory**. Companion file: `interview-questions.md` (the question bank this plan prepares you for).

Assumed budget: **2–2.5 hrs on weekdays, 6–8 hrs on weekends (~20 hrs/week), 12 weeks total.** The project build (Track A) runs as a sprint in weeks 1–4 alongside lighter study; deep study takes over from week 5. If you have more time, compress; never reorder — the project unblocks everything else (it's your evidence and your interview script).

---

## 0. Resume claim → prep mapping

Every claim on the resume and where it gets covered. If you can't pass the "defense test" for a line (10 minutes of follow-up questions without hand-waving), it comes off the resume until you can.


| Resume claim                                           | Becomes defensible via                                                                       |
| ------------------------------------------------------ | -------------------------------------------------------------------------------------------- |
| Java 17 / Spring Boot microservices at TCS             | Track C + D + your actual daily work (start a work log, see §1)                              |
| GitLab CI/CD + Ansible automation                      | Track G + work log with real numbers                                                         |
| NeoBank — all 6 bullets                                | Track A (build it) + Track D/E/F deep dives                                                  |
| Double-entry ledger, 1M+ rows, composite indexes       | Track A week 2 + Track E                                                                     |
| ACID transfers, pessimistic locking, idempotency       | Track A week 2 + Track E §transactions                                                       |
| Kafka events, Redis caching, p95 numbers               | Track A week 3 + Track F (you must re-measure and replace my placeholder numbers with yours) |
| 85% coverage, Testcontainers                           | Track A week 4 + Track H                                                                     |
| AWS EC2/RDS deploy, GitHub Actions, Prometheus/Grafana | Track A week 4 + Track G                                                                     |
| Video streaming platform                               | Track B (revive + re-learn your own project)                                                 |
| DSA / Codeforces Specialist / 400+ problems            | Track I (ongoing, daily)                                                                     |
| System Design (skills line)                            | Track J                                                                                      |
| OS / Networks / DBMS / Design Patterns (skills line)   | Track K                                                                                      |


---

## 1. Standing habits (start today, run all 12 weeks)

- **Work log (10 min/day).** Note every TCS task: services touched, incidents resolved, pipeline changes, time saved. After 2–3 weeks you'll have *real* numbers for the TCS bullets and 5–6 STAR stories for behavioral rounds. This is the single highest-ROI habit on this plan.
- **DSA daily (45–60 min).** 1–2 problems/day, topic-wise (schedule in Track I). Non-negotiable even during the project sprint — banks and MAANG both gate on this.
- **Flashcards (15 min/day).** Anki or Notion. Add every concept you learn as a Q→A card. By week 12 you'll have ~500 cards covering the quick-fire rounds (Accenture/TCS-style and bank phone screens live on these).
- **Mock interviews.** One per week from week 5 (Pramp / peers / interviewing.io). Alternate: DSA, project deep-dive, system design.

---

## 2. Track A — Build NeoBank (weeks 1–4, the sprint)

This project is the centerpiece. Build it as if a Barclays tech lead will review the repo — because effectively, one will.

### Week 1 — Skeleton, domain, auth

- Repo setup: Spring Boot 3 + Java 17 + Maven, layered packages (`controller/service/repository/dto/entity/config/exception`), `.editorconfig`, README stub.
- Schema design FIRST, on paper: `users`, `accounts`, `transactions` (double-entry: two rows per transfer), `beneficiaries`, `loans`, `kyc_documents`, `audit_log`. Draw the ERD; commit it to the README.
- Entities + Spring Data JPA repositories. Understand every annotation you type (`@Entity`, `@Version`, fetch types, cascade).
- Auth: register/login, BCrypt, JWT issue/validate filter, refresh tokens, RBAC with `@PreAuthorize` (ADMIN / MANAGER / CUSTOMER).
- Global exception handling (`@ControllerAdvice`), Bean Validation on every request DTO, consistent error envelope.
- Study alongside: Spring Security architecture (filter chain, `SecurityContext`, `UserDetailsService`) — you will be asked to draw this.

### Week 2 — Money movement (the part interviews drill into)

- Account lifecycle + KYC endpoints (state machine: PENDING → VERIFIED → REJECTED).
- Deposits/withdrawals with validation rules (limits, frozen accounts, insufficient funds).
- **Fund transfer:** single `@Transactional` service method, `SELECT ... FOR UPDATE` (pessimistic) on both accounts in a deterministic order (avoid deadlock — know why), double-entry ledger writes, derived balance.
- **Idempotency:** client-supplied `Idempotency-Key` header, unique constraint, replay returns the original response.
- Write the concurrency test: two threads transferring from the same account simultaneously; prove no double-spend. This test IS your interview answer.
- Seed script: generate 1M+ ledger rows; add composite index `(account_id, created_at)`; measure paginated history query before/after with `EXPLAIN ANALYZE`. Record the numbers.
- Study alongside: isolation levels, propagation, optimistic vs pessimistic locking, deadlocks (Track E §transactions).

### Week 3 — Async, caching, hardening

- Kafka (docker-compose): publish `TransactionCompleted` events → notification consumer (mock email/SMS) + audit-log consumer. Handle consumer failure: retries + DLQ. Know your delivery semantics (at-least-once) and why audit writes must be idempotent.
- Redis cache-aside for account summary; **invalidate on every balance change**; pick a TTL and be able to justify it; know your stale-read window.
- Measure: load test with JMeter or `wrk` (200+ concurrent), record p95 before/after caching. **Replace the 180ms→70ms placeholder on the resume with YOUR numbers.**
- Rate limiting (Bucket4j per user), loan module (apply/approve/EMI calc — use Strategy pattern for interest calculation; Builder for complex DTOs — these are your "design patterns in practice" answers).
- Swagger/OpenAPI via springdoc; structured JSON logging with correlation IDs.

### Week 4 — Tests, ship, observability

- Unit tests (JUnit 5 + Mockito) for services; integration tests with **Testcontainers** (real PostgreSQL + Kafka + Redis in containers); JaCoCo to 85%+.
- Multi-stage Dockerfile + docker-compose for the full stack.
- GitHub Actions: build → test → image → push → deploy. Secrets via GitHub secrets.
- Deploy: AWS EC2 (free tier) + RDS PostgreSQL. Know your security groups, what's in the VPC, how SSH and the app port are exposed.
- Prometheus scrape via Spring Actuator + Micrometer; one Grafana dashboard (p95 latency, error rate, JVM heap).
- README: architecture diagram, ERD, API table, "how I tested the double-spend case", load-test numbers. Pin the repo on GitHub; put the real link on the resume.

**Exit test for Track A:** explain the full life of a transfer request — HTTP → filter chain → controller → service → locks → ledger → Kafka → cache invalidation → response — in under 5 minutes, on a whiteboard, no notes.

---

## 3. Track B — Revive the Video Streaming Platform (week 5, ~8 hrs)

You built it 18 months ago; interviewers don't care — it's on the resume, so it's fair game.

- Re-read your own code end to end. Rebuild and run it locally.
- Write/refresh the README: architecture diagram, why Kafka between upload and processing, why MySQL + MongoDB split, what Redis caches.
- Prepare crisp answers for: chunked upload? transcoding approach? HLS/DASH or progressive? what breaks at 10x load? (If the honest answer is "I didn't implement transcoding," know exactly what you DID implement and say it precisely — vague answers about your own project are an instant red flag.)
- Re-verify every resume bullet against the code; trim any claim the code doesn't back.

---

## 4. Track C — Core Java (weeks 5–6, ~15 hrs)

- Language core: OOP pillars w/ real examples from your projects, `equals`/`hashCode` contract, immutability, `String` pool, exceptions (checked vs unchecked, try-with-resources), generics (bounded types, type erasure, PECS).
- Collections internals: `ArrayList` vs `LinkedList`, `HashMap` internals (buckets, treeification, resize, load factor), `ConcurrentHashMap` vs `Hashtable` vs `synchronizedMap`, fail-fast vs fail-safe.
- Java 8–17 features you claim by writing "Java 17": streams (map/filter/reduce/collect/groupingBy), `Optional`, lambdas & functional interfaces, records, sealed classes, switch expressions, text blocks, `var`.
- **Concurrency (the bank favorite):** thread lifecycle, `synchronized` vs `ReentrantLock`, `volatile` & happens-before, `ExecutorService` & thread pools (sizing!), `CompletableFuture`, `wait/notify`, deadlock/livelock/starvation, producer-consumer (code it from scratch), `AtomicInteger`/CAS.
- JVM: memory areas (heap/stack/metaspace), GC basics (G1, generations), class loading, common flags, what causes `OutOfMemoryError` types, how you'd diagnose a memory leak.
- Practice: code on paper/plain editor — multithreaded producer-consumer, custom `HashMap`, singleton (all variants + why enum), immutable class.

## 5. Track D — Spring ecosystem (weeks 6–7, ~15 hrs)

- Core: IoC/DI, bean lifecycle and scopes, `@Component` vs `@Bean`, proxies (JDK vs CGLIB) — this explains why `@Transactional` fails on self-invocation, a top-3 trap question.
- Boot: auto-configuration (how it actually works), starters, profiles, `application.yml` config precedence, Actuator.
- Web: `DispatcherServlet` request flow, interceptors vs filters, validation, exception handling layers.
- Data JPA/Hibernate: entity states, persistence context & first-level cache, lazy vs eager + `LazyInitializationException`, **N+1 problem and every fix** (fetch join, `@EntityGraph`, batch size), dirty checking, second-level cache, when to drop to native SQL.
- Security: filter chain order, JWT validation flow, OAuth2 roles (resource server vs client), CSRF (why disabled for stateless APIs), method security.
- Transactions: propagation types (especially `REQUIRES_NEW` vs `REQUIRED`), isolation, rollback rules (checked exceptions don't roll back by default!).
- Source of truth: your NeoBank code. Every topic above should map to a file you wrote.

## 6. Track E — Databases & SQL (weeks 7–8, ~15 hrs)

- SQL fluency: joins (all types), aggregations, `GROUP BY`/`HAVING`, subqueries vs CTEs, window functions (`ROW_NUMBER`, `RANK`, running totals — Goldman loves these), `EXISTS` vs `IN`.
- Practice: LeetCode Database top 50 + StrataScratch; target solving medium SQL in <10 min.
- Internals: B-tree indexes, composite index column order, covering indexes, why an index gets ignored, `EXPLAIN ANALYZE` reading, pagination strategies (offset vs keyset — you claim keyset implicitly with "fast at 1M+ rows").
- Transactions: ACID precisely, isolation levels + anomalies (dirty/non-repeatable/phantom), MVCC in PostgreSQL, locking, deadlock detection.
- Design: normalization 1NF→BCNF with your NeoBank schema as the example, when to denormalize, why a double-entry ledger beats a mutable balance column.
- MongoDB (you list it): document modeling, when Mongo over SQL, indexes, replica sets at a concept level — enough to defend the MySQL+MongoDB split in the streaming project.

## 7. Track F — Kafka & Redis (week 8, ~8 hrs)

- Kafka: topics/partitions/offsets, consumer groups & rebalancing, keys & ordering guarantees, delivery semantics (at-most/at-least/exactly-once and what "exactly-once" really requires), retention, DLQs, when Kafka vs RabbitMQ.
- Redis: data structures and one use case for each (string=cache, hash=object, sorted set=leaderboard/rate-limit, list=queue), TTL & eviction policies, cache-aside vs write-through vs write-behind, cache stampede + mitigations, persistence (RDB/AOF), Redis as distributed lock (and its dangers).
- All answers should cite NeoBank or the streaming platform as the example.

## 8. Track G — DevOps, Cloud, Linux (week 9, ~10 hrs)

- Docker: image vs container, layers & caching, multi-stage builds (explain YOUR Dockerfile), compose, networking basics, volumes.
- CI/CD: walk through your GitHub Actions YAML line by line; same for the GitLab CI concepts you use at TCS; blue-green vs rolling vs canary at concept level.
- Ansible: playbooks, inventory, idempotency of tasks — be able to describe one real playbook pattern you use at work.
- AWS: EC2 (instance types, security groups, SSH), RDS (backups, multi-AZ concept), S3 (storage classes, presigned URLs — you used these ideas in the streaming project), IAM basics (roles vs users), VPC mental model. Optional stretch: deploy NeoBank behind an ALB.
- Linux: process management (`ps`, `top`, `kill`), `grep/awk/sed` basics, permissions, `systemd` services, reading logs, checking ports (`ss`/`netstat`), disk/memory (`df`, `free`). You work in "enterprise Linux environments" — quick-fire Linux questions are guaranteed at banks.

## 9. Track H — Testing & Observability (woven into Track A, review week 9, ~4 hrs)

- Testing pyramid; what to unit test vs integration test; Mockito (`@Mock` vs `@MockBean`, stubbing vs verifying, argument captors); Testcontainers lifecycle; testing `@Transactional` code; JaCoCo and what 85% does/doesn't mean (be honest about line vs branch coverage).
- Observability: metrics vs logs vs traces; what p50/p95/p99 mean and why averages lie; RED method; how Prometheus scraping works; what's on your Grafana dashboard and why; ELK pipeline roles (Elasticsearch/Logstash/Kibana); correlation IDs.

## 10. Track I — DSA (daily, weeks 1–12)

Target: 150 quality problems in 12 weeks (you have 400+ lifetime; this is sharpening, not learning). Pattern-based, NeetCode 150 as the spine:

- Weeks 1–2: arrays, two pointers, sliding window, hashing
- Weeks 3–4: stack/queue, binary search, linked lists
- Weeks 5–6: trees, BST, heaps, tries
- Weeks 7–8: graphs (BFS/DFS, topo sort, union-find, Dijkstra)
- Weeks 9–10: 1D/2D DP, greedy
- Weeks 11–12: mixed company-tagged sets (LeetCode premium tags for your target companies) + 2 timed contests/week
- Rules: 25 min stuck → read approach, code it yourself, add to flashcards; re-solve every failed problem 3 days later; talk out loud while solving (interview muscle).
- Keep one Codeforces contest every 2 weeks to keep the Specialist claim warm.

## 11. Track J — System Design for SDE-1 (weeks 10–11, ~12 hrs)

SDE-1 bar = structured thinking + correct building blocks, not staff-level depth.

- Building blocks: load balancers, horizontal vs vertical scaling, stateless services, DB replication & sharding, caching layers, queues, CDNs, consistent hashing (concept), CAP intuition, idempotency, rate limiting algorithms (token bucket — you implemented one!).
- Do these 8 designs end to end (45 min each, written): URL shortener, rate limiter, notification service, **payment/wallet system** (your NeoBank story scales into this — your strongest design), chat app, news feed, **video streaming** (your project!), parking lot / BookMyShow-style OOD (banks love LLD).
- LLD/OOD: SOLID with code examples, design patterns you actually used (Strategy, Builder, Singleton, Factory, Observer = Kafka pub/sub), class-diagram practice for parking lot, splitwise, elevator.

## 12. Track K — Core CS theory (week 11, ~8 hrs, flashcard-heavy)

- OS: process vs thread, context switching, scheduling, paging/virtual memory, deadlock conditions & handling, mutex vs semaphore.
- Networks: what happens when you type a URL (the canonical question — own it end to end), TCP vs UDP, TCP handshake, HTTP/1.1 vs 2, HTTPS/TLS handshake, DNS, cookies vs sessions vs JWT, REST maturity, status codes precisely.
- DBMS theory: covered in Track E; review via flashcards.

## 13. Track L — Behavioral + company-specific (week 12 + ongoing)

- Write 8 STAR stories from your work log: incident you debugged, deadline pressure, disagreement, mistake you made, something you automated, learning fast, helping a teammate, going beyond scope. Each ≤90 seconds spoken.
- **Amazon:** map each story to 2 Leadership Principles; prepare for "tell me about a time" × 6 in one interview; numbers in every story.
- **Banks (JPMC/Goldman/Barclays):** expect rapid-fire Java + SQL + puzzles + "why banking"; your Barclays-account experience is your trump card — prepare a 60-second version of what banking-grade engineering means (audit, compliance, change control) from your own work.
- **Stripe:** API design taste — practice designing a clean REST API live (they do a "API design" round); idempotency stories land perfectly here.
- **Google/Meta:** DSA bar is highest; prioritize Track I; expect a "googliness"/behavioral round — humility + collaboration stories.
- **Accenture/Infosys-tier:** MCQ fundamentals + communication; your flashcards cover this fully.
- Prepare answers for the resume's soft spots (also in the question bank): the Aug–Dec 2025 gap, frontend internship → backend pivot, "what do you actually own at TCS as a fresher."

---

## 14. Weekly calendar (summary)


| Week | Focus                                                    | Milestone                                               |
| ---- | -------------------------------------------------------- | ------------------------------------------------------- |
| 1    | NeoBank skeleton + auth · DSA arrays/hashing             | Auth + CRUD live locally                                |
| 2    | NeoBank money movement · DSA windows/pointers            | Double-spend test passes; 1M-row index numbers recorded |
| 3    | NeoBank Kafka/Redis/load test · DSA stacks/binary search | Real p95 numbers on resume                              |
| 4    | NeoBank tests + AWS deploy + README · DSA linked lists   | Repo public, pinned, linked on resume                   |
| 5    | Track B (revive streaming) + Core Java starts · trees    | Both projects fully explainable                         |
| 6    | Core Java concurrency/JVM · BST/heaps                    | Producer-consumer from scratch, no reference            |
| 7    | Spring deep dive · graphs                                | Can draw Security filter chain + explain N+1 fixes      |
| 8    | SQL/DB internals + Kafka/Redis theory · graphs/DP        | Medium SQL in <10 min                                   |
| 9    | DevOps/Linux/AWS · DP                                    | Can walk every YAML/Dockerfile line                     |
| 10   | System design (4 designs) · greedy/mixed                 | Payment-system design in 45 min                         |
| 11   | System design (4 more) + OS/Networks · mixed             | "URL → page" answer ≤4 min, complete                    |
| 12   | Behavioral + company tags + 3 mocks                      | 8 STAR stories rehearsed; apply everywhere              |


Weeks 5–12 include 1 mock interview/week. From week 4 onward you can already start applying to banks/Accenture-tier; MAANG/Stripe applications make more sense after week 8.

## 15. Resources (curated, not a link dump)

- Java: "Java: The Complete Reference" for gaps + Baeldung for everything Spring; JCIP (Java Concurrency in Practice) chapters 1–5 if time allows.
- Spring: Spring Academy free courses + your own codebase.
- SQL: LeetCode Database + use-the-index-luke.com for index internals.
- Kafka: Confluent free courses (fundamentals).
- System design: "System Design Interview" vol 1 (Alex Xu) — read the 8 designs listed above; ByteByteGo newsletter for drip learning.
- DSA: NeetCode 150 + company-tagged LeetCode in week 11–12.
- OS/Networks: half of "Operating Systems: Three Easy Pieces" intro chapters + Kurose top-down chapter 1–3 summaries; flashcards beat full reads at your timeline.

## 16. Exit checklist (am I interview-ready?)

- NeoBank deployed, README with diagrams, every bullet maps to code I can open and explain.
- All resume numbers (p95, coverage, query timings) are MY measurements.
- Transfer-request walkthrough ≤5 min on a whiteboard.
- 150 problems done; can solve an unseen LC-medium in ~25 min while talking.
- Medium SQL with window functions in <10 min.
- Payment system + video streaming designs done from memory.
- 8 STAR stories + LP mapping rehearsed out loud.
- Every question in `interview-questions.md` §1 (resume-trap questions) has a prepared, honest answer.

