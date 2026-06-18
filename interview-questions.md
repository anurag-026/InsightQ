# Interview Question Bank — built line-by-line from resume-backend-optimized.tex

Every question below is something an interviewer can legitimately ask **because it's on your resume**. Sections 1–3 are the highest priority: they're the questions only YOU can answer, and fumbling them is fatal regardless of how good your Java is. Sections 4–12 are knowledge questions ordered by how often they appear at your target companies. Section 13 is scenario/behavioral. Section 14 maps company → likely round structure.

Legend: ★ = asked extremely frequently · (trap) = designed to expose shallow claims

---

## 1. Resume-trap questions (prepare exact, honest answers FIRST)

1. ★ (trap) Walk me through your resume in 2 minutes. (Practice until it's a story: CS degree → frontend internship → deliberately pivoted to backend → TCS/Barclays banking systems → built NeoBank to go deeper.)
2. ★ (trap) Your internship was Flutter/React. Your resume says Backend Engineer. Explain the pivot. Why should I believe the backend interest is real?
3. ★ (trap) There's a gap between Aug 2025 (internship ends) and Dec 2025 (TCS starts). What were you doing?
4. ★ (trap) You joined TCS in Dec 2025 — about 6 months ago. What do you *actually own* on the Barclays account vs. what does your team own?
5. (trap) "Develop and maintain Java Spring Boot backend services for Barclays" — name one service. What does it do? What did YOU change in it last month?
6. (trap) You say you "eliminated manual deployment steps." Which steps? How long did a deployment take before and after?
7. (trap) Your resume says you "reduce release failures." How do you know? What's your evidence?
8. ★ (trap) Tell me about a production incident you resolved. What was the root cause? (Must come from your real work log — generic answers are obvious.)
9. (trap) Why are you looking to leave TCS after less than a year?
10. (trap) You list both GitLab CI (work) and GitHub Actions (project) and Azure DevOps (internship). Compare them. Which do you prefer and why? (Tests whether the skills section is real.)
11. (trap) Your intern bullet says deployment downtime went from 2 hours to 15 minutes. What exactly was taking 2 hours? What did you change?
12. (trap) "30% reduction in feature development effort" — how was that measured?
13. (trap) "93% test coverage" — line or branch coverage? What's in the uncovered 7%? Is 93% always good? (Correct answer includes: coverage ≠ quality, and chasing 100% has diminishing returns.)
14. ★ (trap) Which of these two projects do you know best? (Then they go DEEP on it. Have a chosen answer: NeoBank.)
15. (trap) Codeforces Specialist — when was your last contest? What's your current rating? (Don't let this be stale.)
16. (trap) You list C++ — when did you last write it? (If the answer is "competitive programming only," say exactly that.)
17. (trap) Rate yourself 1–10 in Java, Spring, SQL. (Pick honest numbers — 7/6/6 beats 9/9/9, because they calibrate follow-up difficulty to your self-rating.)
18. (trap) What's something on this resume you'd be least comfortable being grilled on? (Honesty + self-awareness test.)

## 2. NeoBank deep-dive (your flagship — expect 30–45 minutes on this)

### Architecture & flow
19. ★ Draw the architecture. Walk me through a fund-transfer request end to end: HTTP → response.
20. ★ Why layered architecture? What goes in controller vs service vs repository? Where do transactions begin?
21. Why DTOs instead of returning entities directly? What maps them, and what's the cost?
22. Where did you use the Builder pattern? Strategy pattern? Show me the actual classes. Why not just if/else for interest calculation?
23. How does your global exception handler work? What does a validation failure response look like (status code, body)?
24. Is this a monolith or microservices? Defend the choice. How would you split it, and what new problems appear?
25. How do you version your APIs? What happens to old clients when you change a response field?

### Money movement, transactions, concurrency
26. ★★ Two concurrent transfers debit the same account with balance ₹1000: transfer A ₹800, transfer B ₹700. Walk me through exactly what happens in your system. (Your pessimistic-lock answer, with the deterministic lock-ordering detail to avoid deadlock.)
27. ★ Why pessimistic locking over optimistic? When would optimistic be better?
28. ★ What isolation level does your transfer run at? What anomalies does it prevent and not prevent?
29. What happens if the JVM crashes after the debit row is written but before the credit row? (Answer: it can't half-commit — both ledger rows are in one DB transaction. Be ready to prove you understand why.)
30. ★ Explain your idempotency-key design. Where is the key stored? What's returned on replay? What if the original request is still in flight when the retry arrives?
31. Why double-entry ledger instead of just updating a balance column? How do you get the current balance — computed or cached, and how do you keep them consistent?
32. What's `@Transactional` propagation REQUIRED vs REQUIRES_NEW? Where would REQUIRES_NEW be wrong in your transfer flow? (Classic: audit logging in REQUIRES_NEW survives rollback — is that what you want?)
33. (trap) Does `@Transactional` work if a method calls another `@Transactional` method in the same class? Why not? (Proxy self-invocation — must-know.)
34. How would you implement transfers between accounts in two different databases/services? (Saga, outbox pattern, two-phase commit and why it's avoided.)

### Database
35. ★ Draw your schema/ERD. Why is it normalized the way it is? Anything deliberately denormalized?
36. ★ You claim fast pagination at 1M+ rows. Offset or keyset pagination? Why is OFFSET slow at page 10,000?
37. What's in your composite index and why does column order matter? Show me a query it serves and one it can't.
38. Run me through what `EXPLAIN ANALYZE` showed before and after your index. (You must have actually done this.)
39. Why PostgreSQL over MySQL here, when your streaming project used MySQL? (Have a real answer — MVCC, JSON support, or honestly: "to learn it deeply" is acceptable with detail.)
40. How do you handle DB schema changes in production? (Flyway/Liquibase — if you didn't use them, add one or know them.)

### Security
41. ★ Walk through your JWT flow: login → token → authenticated request. What's IN your token? Where does the client store it, and what are the trade-offs (localStorage vs cookie)?
42. ★ How do you revoke a JWT before expiry? (Blacklist/short-expiry+refresh — know your actual implementation.)
43. What's in the Spring Security filter chain for your app, in order? Where does your JWT filter sit and why?
44. Why BCrypt and not SHA-256? What's a work factor? What's salting?
45. How does your RBAC work — where is the role checked? URL-level or method-level? What stops a CUSTOMER calling an ADMIN endpoint directly?
46. How does your rate limiter work? Token bucket vs sliding window? Per-user state stored where? What happens at limit (status code)?
47. What are the OWASP top issues relevant to your API and how do you cover SQLi, broken auth, mass assignment?
48. (trap) Your API is stateless — why is CSRF protection disabled, and when would that be wrong?

### Kafka, Redis, observability
49. ★ Why Kafka here at all? It's one service — couldn't you just call the notification code directly? (Answer must include decoupling, retries, audit immutability — and an honest "at this scale it's for learning production patterns.")
50. ★ Notification consumer is down for an hour. What happens to events? What happens when it comes back? Could a user get two notifications? (At-least-once → consumer idempotency.)
51. What's your partitioning key? Why does per-account ordering matter for audit logs?
52. What's a DLQ and when does a message land in yours?
53. ★ A balance changes — walk through your cache invalidation. What's the race window between DB commit and cache delete? How bad is it and what would fix it?
54. Why cache-aside and not write-through? What TTL did you pick and why?
55. What's cache stampede and how would you mitigate it?
56. ★ Your resume says p95 180ms→70ms. How did you measure that? What load? Why p95 and not average?
57. What's on your Grafana dashboard? Which metric pages you at 3am, and at what threshold?

### Testing & deployment
58. What did you unit test vs integration test? Why Testcontainers instead of H2? (H2 ≠ PostgreSQL behavior — know an example, e.g. locking or SQL dialect.)
59. How do you test the double-spend scenario? Show me the test structure.
60. Walk through your GitHub Actions pipeline stage by stage. Where do secrets live? What stops a broken build reaching EC2?
61. Explain your multi-stage Dockerfile. Why multi-stage? Image size before/after?
62. Your EC2 box dies. What's lost? How long to recover? (Honest answer + what you'd add: AMI/IaC/ALB+ASG.)
63. How would you do zero-downtime deployment on your single EC2 setup?

## 3. Video Streaming Platform deep-dive

64. ★ Why microservices for this project? Name the services and their boundaries.
65. Walk through an upload: client → S3 → processing → available for streaming. Where does Kafka sit and what exact messages flow?
66. (trap) Did you implement transcoding? To what formats? (If not: say precisely what the processing step does. Don't bluff — this is the most commonly bluffed claim in streaming projects.)
67. How does streaming actually reach the user — presigned S3 URLs, CDN, range requests, HLS? What did YOU build?
68. Why MySQL AND MongoDB? What lives where, and what consistency issues does the split create?
69. What does Redis cache here and what's the hit rate?
70. Upload service is fine but processing is crashing — what does the user experience? (Your "uploads stay available during downstream failures" bullet — prove it.)
71. What breaks first at 10x traffic? What would you fix?
72. What did ELK give you that grepping logs didn't? Walk through debugging one real bug with Kibana.

## 4. Core Java (banks' favorite round — JPMC/Goldman/Barclays ask these rapid-fire)

### Language & OOP
73. ★ `==` vs `equals()`. The `equals`/`hashCode` contract — what breaks in a `HashMap` if you violate it?
74. ★ Why are Strings immutable? What's the string pool? `String` vs `StringBuilder` vs `StringBuffer`.
75. Abstract class vs interface (post-Java-8 default methods). When each?
76. ★ Checked vs unchecked exceptions. Your exception-handling philosophy in NeoBank. try-with-resources and AutoCloseable.
77. final / finally / finalize. Can you override a static method? Method hiding vs overriding.
78. Composition vs inheritance — give an example from your code where you chose composition.
79. How do you make a class immutable? Why does it matter for concurrency?
80. Pass-by-value in Java — what's actually copied when you pass an object?
81. What are records? Sealed classes? When did you use `var` and when do you avoid it? (You claim Java 17.)
82. Generics: what's type erasure? `List<? extends Number>` vs `List<? super Integer>` (PECS).

### Collections
83. ★★ HashMap internals: hashing, buckets, collision handling, treeification at 8, resize at 0.75 load factor. What changed in Java 8?
84. ★ ArrayList vs LinkedList — real complexity trade-offs, and why ArrayList nearly always wins in practice (cache locality).
85. HashMap vs ConcurrentHashMap vs Hashtable vs Collections.synchronizedMap. How does ConcurrentHashMap achieve concurrency in Java 8+ (CAS + synchronized bins, not segments)?
86. fail-fast vs fail-safe iterators. What's ConcurrentModificationException and when do you get it single-threaded?
87. HashSet internals. TreeMap vs HashMap vs LinkedHashMap — ordering guarantees and complexities. Implement an LRU cache (LinkedHashMap trick + from scratch).
88. Comparable vs Comparator. What happens if your comparator is inconsistent with equals in a TreeMap?
89. PriorityQueue internals. Iterating it in sorted order — does it work?

### Streams & functional
90. ★ map vs flatMap. Intermediate vs terminal operations. Lazy evaluation.
91. Collectors.groupingBy with a downstream collector — write: "group transactions by type, sum amounts."
92. Optional — correct usage; why `Optional.get()` without check is a code smell; orElse vs orElseGet.
93. When is parallelStream() a bad idea? (Almost always for IO-bound; shared mutable state.)

### Concurrency (Goldman/JPMC go DEEP here)
94. ★★ Process vs thread. Create threads: Thread vs Runnable vs Callable vs ExecutorService — why ExecutorService wins.
95. ★★ synchronized — on method, block, static method: what's the lock object in each case?
96. ★ volatile — what does it guarantee and not guarantee? Why is `count++` not atomic even with volatile? Fix it three ways (synchronized, AtomicInteger, lock).
97. ★ Deadlock: four conditions, code one, prevent it (lock ordering — connect to your transfer implementation!).
98. ReentrantLock vs synchronized — tryLock, fairness, interruptibility.
99. ★ Code producer-consumer: with wait/notify AND with BlockingQueue.
100. Thread pool sizing: CPU-bound vs IO-bound formulas. What do corePoolSize, maxPoolSize, queue, and rejection policy each do? What's the danger of an unbounded queue?
101. CompletableFuture: compose two async calls, handle exceptions. supplyAsync vs runAsync.
102. ThreadLocal — a real use case (request context/correlation IDs) and its leak danger in thread pools.
103. happens-before relationship. Double-checked locking — why does it need volatile?
104. CountDownLatch vs CyclicBarrier vs Semaphore — one use case each.

### JVM
105. Heap vs stack vs metaspace. What lives where for `User u = new User()`?
106. ★ GC basics: young/old generations, minor vs major GC, what G1 does differently. What triggers OutOfMemoryError and the difference between heap OOM and metaspace OOM?
107. How would you diagnose a memory leak in your deployed NeoBank app? (heap dump, MAT/jvisualvm, common leak sources: static collections, ThreadLocal, unclosed resources.)
108. JIT compilation in one minute. Why does the JVM "warm up"?
109. Strong vs soft vs weak references — where does a cache fit?

## 5. Spring & Spring Boot

110. ★ What is IoC/DI and what problem does it solve? Constructor vs field injection — why is constructor injection preferred?
111. ★ Bean scopes. What happens when a prototype bean is injected into a singleton?
112. Bean lifecycle: @PostConstruct, @PreDestroy, BeanPostProcessor. Circular dependencies — how does Spring handle them and when does it fail?
113. ★ How does Spring Boot auto-configuration actually work (@Conditional, spring.factories/AutoConfiguration.imports)? How do you override one?
114. @Component vs @Service vs @Repository vs @Controller — any real difference? (@Repository's exception translation.)
115. ★ How does @Transactional work under the hood? (Proxies → connection → commit/rollback.) Why doesn't it roll back on checked exceptions by default?
116. JDK dynamic proxy vs CGLIB — when does Spring use which, and why does it matter for final methods?
117. Filter vs Interceptor vs AOP aspect — order of execution for one request.
118. DispatcherServlet flow from request to JSON response.
119. @ControllerAdvice vs @ExceptionHandler ordering; how do you return a custom error for validation failures?
120. application.yml profiles — how do you manage dev vs prod config? Where do secrets go (and not go)?
121. Actuator — which endpoints do you expose in prod and which do you lock down?
122. Spring Boot 2 → 3 migration: what changed (Jakarta namespace, Java 17 baseline)?

## 6. JPA / Hibernate

123. ★ Entity states (transient/managed/detached/removed). What does the persistence context do?
124. ★★ The N+1 problem: produce it, detect it, then fix it three ways (JOIN FETCH, @EntityGraph, batch fetching). Use your accounts→transactions relationship as the example.
125. ★ LazyInitializationException — why does it happen and what are good vs bad fixes (Open-Session-In-View is the trap "fix").
126. ★ get vs load (find vs getReference). save vs saveAndFlush. When does Hibernate actually flush?
127. Dirty checking — how does Hibernate know an entity changed?
128. @OneToMany mappings: owning side, mappedBy, why bidirectional needs careful equals/hashCode.
129. Optimistic locking with @Version — how does it work, and what exception do you handle?
130. First-level vs second-level cache. When is L2 cache dangerous in a multi-instance deployment?
131. Why might you drop to a native query? Pagination with Pageable — what SQL does it generate?
132. Cascade types and orphanRemoval — what's the danger of CascadeType.REMOVE on a large collection?

## 7. SQL & database internals (Goldman especially — expect live SQL)

### Write these queries live
133. ★ Second-highest salary (3 ways: subquery, window, LIMIT/OFFSET).
134. ★ Department-wise max/top-3 salaries (window functions: ROW_NUMBER vs RANK vs DENSE_RANK — explain the difference).
135. Find duplicate emails; delete duplicates keeping lowest id.
136. Employees earning more than their manager (self-join).
137. Running balance per account ordered by date (window SUM — directly your ledger!).
138. Customers with no transactions in last 30 days (LEFT JOIN ... IS NULL vs NOT EXISTS — which is faster and why?).
139. Monthly transaction volume and amount, including months with zero (calendar table / generate_series concept).
140. ★ Given your ledger table, write: current balance of an account; top 5 accounts by outflow this month.

### Theory
141. ★ Explain all isolation levels with the anomaly each prevents. What's PostgreSQL's default? What's a phantom read concretely in your loans table?
142. ★ How does a B-tree index work? Why does `WHERE UPPER(email) = ...` skip your index? Function-based indexes.
143. Composite index (a,b,c): which WHERE clauses can use it?
144. Covering index / index-only scan. Why not index everything? (Write amplification.)
145. MVCC in PostgreSQL — how do readers avoid blocking writers? What's VACUUM for?
146. WHERE vs HAVING. INNER vs LEFT vs FULL join — predict row counts. UNION vs UNION ALL.
147. ★ Normalization 1NF→3NF→BCNF using your NeoBank schema. Give one deliberate denormalization and its justification.
148. Sharding vs partitioning vs replication. How would you shard the ledger table — by what key, and what query becomes painful?
149. Read replica lag: a user transfers money then immediately checks balance on a replica — what can go wrong and how do you fix it (read-your-writes)?
150. When MongoDB over PostgreSQL? Schema design differences (embedding vs referencing) — justify your streaming project's metadata-in-Mongo choice.

## 8. Kafka & Redis

151. ★ Kafka architecture: brokers, topics, partitions, offsets, consumer groups, replication factor, ISR.
152. ★ How does Kafka guarantee ordering? (Per-partition only.) What's your partition key and what ordering does it give you?
153. ★ At-most-once / at-least-once / exactly-once: configs behind each; what "exactly-once" needs (idempotent producer + transactions) and why most systems settle for at-least-once + idempotent consumers.
154. Consumer group rebalancing — what triggers it, what happens to in-flight messages? When do you commit offsets (auto vs manual, before vs after processing)?
155. Producer acks=0/1/all. What combination can lose messages?
156. Kafka vs RabbitMQ vs SQS — pick for: task queue, event log, fan-out notifications.
157. How would you handle a poison message? Retry topic + DLQ design.
158. Why is Kafka fast? (Sequential IO, zero-copy, batching.)
159. ★ Redis: why is single-threaded Redis fast? Data structures + one real use each. Your rate limiter in Redis — which structure?
160. Eviction policies — which one for your cache and why? maxmemory hit during peak: what happens?
161. ★ Cache-aside vs read-through vs write-through vs write-behind. Walk your invalidation race and the fix (delete-after-commit, short TTL safety net, or versioned keys).
162. Hot key problem. Cache penetration vs stampede vs avalanche — mitigation for each.
163. Redis persistence (RDB vs AOF) — does your cache need it? Redis as a distributed lock — why is naive SETNX risky (expiry vs crash, fencing tokens)?

## 9. REST API design (Stripe's bread and butter)

164. ★ Design the REST API for accounts and transfers from scratch on the whiteboard: resources, verbs, status codes, error shape, pagination, filtering, versioning.
165. ★ PUT vs PATCH vs POST. Which are idempotent by spec? How do you make POST /transfers idempotent? (Your Idempotency-Key story — Stripe literally invented this pattern; know their header.)
166. Status codes precisely: 200 vs 201 vs 202 vs 204; 400 vs 401 vs 403 vs 404 vs 409 vs 422 vs 429; when 502 vs 503 vs 504?
167. How do you paginate a collection API — offset vs cursor? Design the response envelope.
168. API versioning strategies (URL, header, content negotiation) — trade-offs. How do you deprecate a field without breaking clients?
169. Design webhook delivery for transaction notifications: retries, signatures, ordering, consumer idempotency.
170. Rate-limit response design: headers (X-RateLimit-*, Retry-After), 429 semantics.
171. HATEOAS — what is it; do real APIs use it? Richardson maturity model.
172. Long-running operations over REST (202 + status polling vs callbacks).
173. (trap) Why REST at all — when would you choose gRPC or GraphQL instead?

## 10. DevOps, cloud, Linux

174. ★ Explain every stage of your GitHub Actions YAML. How do you stop secrets leaking into logs? What's OIDC vs long-lived AWS keys in CI?
175. Docker: image vs container; what's a layer; why does ordering COPY after dependency-install speed builds? Multi-stage build — explain yours.
176. What's the difference between CMD and ENTRYPOINT? EXPOSE vs -p?
177. docker-compose networking — how does your app container reach the postgres container by name?
178. Blue-green vs rolling vs canary deployment. Which does your current pipeline do, and what would canary need?
179. Ansible: what makes a task idempotent? Inventory, playbook structure, handlers. Describe one playbook you actually run at TCS.
180. ★ AWS: security group vs NACL; what's in your VPC mental model; EC2 instance dies — what's your recovery story? RDS multi-AZ vs read replica.
181. S3: storage classes, presigned URLs (your streaming project), bucket policy vs IAM policy.
182. IAM: role vs user vs policy. Why does your EC2 instance use a role and not embedded keys?
183. ★ Linux quick-fire (banks love these): find the process eating CPU; find what's listening on port 8080; tail a log for a pattern; disk full — find the biggest directories; what's a zombie process; file permissions 754 means what; what does `kill -9` actually do and why prefer `kill -15`?
184. systemd: how do you make your jar a service that restarts on crash?
185. What happens during `ssh user@host` at a high level?

## 11. Testing & observability

186. ★ Unit vs integration vs e2e — what did you write where in NeoBank, and what does each catch that the others miss?
187. Mockito: @Mock vs @Spy vs @MockBean; when().thenReturn vs doReturn; verify with ArgumentCaptor — give your real usage.
188. Why Testcontainers over H2/embedded? Cost? How do you keep the test suite fast anyway?
189. How do you test code that uses the current time? Random values? Kafka producers?
190. What's a flaky test? Name causes and fixes. How do you test the pessimistic-locking path deterministically?
191. TDD — did you use it? Honest answer + when it helps and when it slows you down.
192. ★ Metrics vs logs vs traces. p50/p95/p99 — why averages lie. RED vs USE method.
193. How does Prometheus scraping work (pull model)? What's a counter vs gauge vs histogram — which is request latency?
194. Design the alert rules for NeoBank: which 3 alerts, what thresholds, why?
195. A user reports a failed transfer at 14:32 yesterday. Walk me through finding it across your logs/metrics/traces (correlation ID story).

## 12. System design & LLD (SDE-1 calibrated)

### HLD — practice these aloud, 45 min each
196. ★★ Design a payment/wallet system (your home turf — they WILL pick this after seeing NeoBank). Must cover: idempotency, double-entry ledger, consistency over availability, reconciliation.
197. ★ Design a URL shortener (the classic — encoding, collisions, 301 vs 302, cache, scale reads).
198. ★ Design a rate limiter as a service (you built one in-process — now distribute it: Redis, token bucket, race conditions, fail-open vs fail-closed).
199. Design a notification service (fan-out, priorities, dedup, user preferences, retries, DLQ — maps to your Kafka consumers).
200. ★ Design video streaming end to end (your project at 100x: chunked upload, transcoding pipeline, HLS, CDN, metadata, resume-watching).
201. Design WhatsApp/chat (websockets, delivery receipts, online status, message ordering).
202. Design a news feed (push vs pull, celebrity problem, ranking, caching).
203. Design BookMyShow / ticket booking (seat locking — directly reuses your pessimistic-locking knowledge).
204. Building blocks you must explain cold: consistent hashing, CAP (and why "CP vs AP" is mostly about behavior during partitions), quorum reads/writes, leader election (concept), bloom filters, CDC/outbox, backpressure.

### LLD / OOD (banks + Accenture-tier love these)
205. ★ Design a parking lot (classes, interfaces, extensibility for pricing strategies).
206. Design Splitwise (debt simplification = graph), an elevator system (state machine, scheduling), a vending machine (state pattern), Snake & Ladder.
207. ★ SOLID — one-line definition + a violation you actually fixed in your own code for each letter.
208. Design patterns: explain Strategy, Builder, Factory, Singleton (thread-safe variants), Observer, Adapter, Decorator — each with WHERE it exists in Spring/Kafka/your code (e.g. BeanFactory=factory, @Transactional=proxy/decorator, Kafka consumers=observer, your interest calc=strategy).
209. Write a thread-safe Singleton; then explain why enum singleton is better; then explain why DI made singletons mostly obsolete.

## 13. Behavioral & scenario (have STAR stories ready)

### Universal
210. ★ Tell me about yourself (90 seconds, rehearsed, ends with why this company).
211. ★ Why are you leaving TCS? / Why our company? (Per-company answer required.)
212. ★ A production deployment you were part of went wrong — what happened and what did you do?
213. Hardest bug you've debugged. (Pick one with a measurement or root-cause twist.)
214. A time you disagreed with a senior/teammate. A time you were wrong.
215. A time you had to learn something fast (your frontend→backend pivot is a gift here).
216. A time you automated something nobody asked you to.
217. How do you prioritize when everything is urgent? Tell me about missing a deadline.
218. Where do you see yourself in 3 years? Salary expectations? (Research bands; deflect early rounds politely.)

### Amazon LP mapping (prepare 2 stories per principle minimum)
219. Ownership: "the deployment pipeline wasn't my job, but…" · Customer obsession: a time you pushed back for the end user · Dive deep: your EXPLAIN ANALYZE / p95 measurement stories · Bias for action: shipped with imperfect info · Learn & be curious: NeoBank itself · Earn trust: admitted a mistake to your team · Deliver results: 2h→15min pipeline story with numbers.

### Banking-specific (JPMC/Goldman/Barclays)
220. ★ Why banking/fintech? (Your Barclays exposure = authentic answer. Mention change control, auditability, the cost of a wrong transaction.)
221. What's different about writing software for a bank vs a startup? (Compliance, audit trails, four-eyes principle, release windows — speak from your actual TCS experience.)
222. What would you do if asked to deploy a change you believed was risky, on a Friday, by a senior? (Integrity + escalation judgment.)
223. Integrity probes: a teammate asks you to approve their PR without reading it; you notice a data issue affecting customer balances that no one else has spotted — what do you do?

### Scenario / debugging drills (asked live: "what do you do first?")
224. ★ Your API's p95 jumped from 80ms to 2s after a deploy. Go. (Rollback first vs investigate? Know your order: check deploy diff, metrics, DB slow log, thread dumps.)
225. ★ NeoBank's EC2 box: CPU 100%, requests timing out. Diagnose live. (top → thread dump → GC log → code.)
226. Customers report duplicate debit notifications but balances are correct. Where do you look? (Your Kafka at-least-once story.)
227. A query that was fast is now slow; nothing deployed. What changed? (Data growth past index tipping point, stats/plan flip, lock contention.)
228. Disk fills up on the DB server at 2am. What breaks first in your app and what do you do?
229. After a deploy, memory climbs steadily until OOM every ~6 hours. Find the leak (heap dump workflow).
230. Your Kafka consumer lag is growing unbounded. Diagnose: slow consumer? poison message? rebalance storm?

## 14. Company → round structure cheat sheet

| Company | Typical SDE-1 loop | Where this bank's questions concentrate |
|---|---|---|
| Google | 2–3 DSA (hard bar) + 1 behavioral/googliness | §12 blocks rarely; DSA dominates — Track I |
| Amazon | OA → 2 DSA + LP-heavy behavioral in every round + LLD sometimes | §13 Amazon LP + §12 LLD + DSA |
| Meta | 2 DSA (speed bar) + behavioral; product sense rarely for SDE-1 | DSA speed; §2 quick project pitch |
| Microsoft | DSA + design + behavioral, friendlier pace | §4, §12, project deep-dive §2 |
| Stripe | Practical coding (build a small thing, tests matter) + **API design round** + integration/debugging round | §9 entirely, §2 idempotency, §11 |
| JPMC | Code test (DSA medium) + 2 tech rounds: Java/Spring/SQL rapid-fire + project + behavioral | §4–§7 rapid-fire, §2, §13 banking |
| Goldman | CoderPad DSA + **deep Java/concurrency + SQL** + Superday (3–4 back-to-back) | §4 concurrency, §7 SQL live, puzzles |
| Barclays | Java/Spring + project + banking scenario + values interview | §2, §5, §13 banking + integrity |
| Uber | DSA (medium-hard) + system design even for junior + bar-raiser style behavioral | Track I + §12 HLD |
| Accenture/Capgemini-tier | MCQ fundamentals + 1 tech (resume walk + basics) + HR | §1, §4 basics, flashcards |
| Netflix | Senior-only in practice — skip for now | — |

---

### How to use this file
1. Week 1–4 (while building NeoBank): after each build session, answer that day's questions from §2 out loud — you'll know immediately what you built without understanding.
2. Week 5+: one section per study block; move every miss into flashcards.
3. Week 8+: have a friend pick 10 random questions across sections — interviews don't go in order.
4. Before each real interview: re-drill §1 (traps), §2 (flagship), and the company's row in §14.
