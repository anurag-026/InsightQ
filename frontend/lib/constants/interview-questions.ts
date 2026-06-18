/**
 * Auto-generated from interview-questions.md — do not edit by hand.
 * Regenerate: node scripts/generate-question-bank.mjs
 */

export interface BankQuestion {
  id: number;
  text: string;
  isFrequent: boolean;
  isTrap: boolean;
  /** Placeholder for prepared answers — fill in later. */
  answer: string;
}

export interface BankSubsection {
  id: string;
  title: string;
  questions: BankQuestion[];
}

export interface CompanyCheatSheetRow {
  company: string;
  loop: string;
  focus: string;
}

export interface BankSection {
  id: string;
  number: number;
  title: string;
  subsections: BankSubsection[];
  questions: BankQuestion[];
  cheatSheet?: CompanyCheatSheetRow[];
}

function q(
  id: number,
  text: string,
  isFrequent: boolean,
  isTrap: boolean
): BankQuestion {
  return { id, text, isFrequent, isTrap, answer: "" };
}

export const INTERVIEW_QUESTION_BANK: BankSection[] = [
  {
    id: "section-1",
    number: 1,
    title: "Resume-trap questions (prepare exact, honest answers FIRST)",
    subsections: [],
    questions: [
      q(1, "Walk me through your resume in 2 minutes. (Practice until it's a story: CS degree → frontend internship → deliberately pivoted to backend → TCS/Barclays banking systems → built NeoBank to go deeper.)", true, true),
      q(2, "Your internship was Flutter/React. Your resume says Backend Engineer. Explain the pivot. Why should I believe the backend interest is real?", true, true),
      q(3, "There's a gap between Aug 2025 (internship ends) and Dec 2025 (TCS starts). What were you doing?", true, true),
      q(4, "You joined TCS in Dec 2025 — about 6 months ago. What do you *actually own* on the Barclays account vs. what does your team own?", true, true),
      q(5, "\"Develop and maintain Java Spring Boot backend services for Barclays\" — name one service. What does it do? What did YOU change in it last month?", false, true),
      q(6, "You say you \"eliminated manual deployment steps.\" Which steps? How long did a deployment take before and after?", false, true),
      q(7, "Your resume says you \"reduce release failures.\" How do you know? What's your evidence?", false, true),
      q(8, "Tell me about a production incident you resolved. What was the root cause? (Must come from your real work log — generic answers are obvious.)", true, true),
      q(9, "Why are you looking to leave TCS after less than a year?", false, true),
      q(10, "You list both GitLab CI (work) and GitHub Actions (project) and Azure DevOps (internship). Compare them. Which do you prefer and why? (Tests whether the skills section is real.)", false, true),
      q(11, "Your intern bullet says deployment downtime went from 2 hours to 15 minutes. What exactly was taking 2 hours? What did you change?", false, true),
      q(12, "\"30% reduction in feature development effort\" — how was that measured?", false, true),
      q(13, "\"93% test coverage\" — line or branch coverage? What's in the uncovered 7%? Is 93% always good? (Correct answer includes: coverage ≠ quality, and chasing 100% has diminishing returns.)", false, true),
      q(14, "Which of these two projects do you know best? (Then they go DEEP on it. Have a chosen answer: NeoBank.)", true, true),
      q(15, "Codeforces Specialist — when was your last contest? What's your current rating? (Don't let this be stale.)", false, true),
      q(16, "You list C++ — when did you last write it? (If the answer is \"competitive programming only,\" say exactly that.)", false, true),
      q(17, "Rate yourself 1–10 in Java, Spring, SQL. (Pick honest numbers — 7/6/6 beats 9/9/9, because they calibrate follow-up difficulty to your self-rating.)", false, true),
      q(18, "What's something on this resume you'd be least comfortable being grilled on? (Honesty + self-awareness test.)", false, true),
    ],
  },
  {
    id: "section-2",
    number: 2,
    title: "NeoBank deep-dive (your flagship — expect 30–45 minutes on this)",
    subsections: [
    {
      id: "architecture-flow",
      title: "Architecture & flow",
      questions: [
      q(19, "Draw the architecture. Walk me through a fund-transfer request end to end: HTTP → response.", true, false),
      q(20, "Why layered architecture? What goes in controller vs service vs repository? Where do transactions begin?", true, false),
      q(21, "Why DTOs instead of returning entities directly? What maps them, and what's the cost?", false, false),
      q(22, "Where did you use the Builder pattern? Strategy pattern? Show me the actual classes. Why not just if/else for interest calculation?", false, false),
      q(23, "How does your global exception handler work? What does a validation failure response look like (status code, body)?", false, false),
      q(24, "Is this a monolith or microservices? Defend the choice. How would you split it, and what new problems appear?", false, false),
      q(25, "How do you version your APIs? What happens to old clients when you change a response field?", false, false),
    ],
    },
    {
      id: "money-movement-transactions-concurrency",
      title: "Money movement, transactions, concurrency",
      questions: [
      q(26, "Two concurrent transfers debit the same account with balance ₹1000: transfer A ₹800, transfer B ₹700. Walk me through exactly what happens in your system. (Your pessimistic-lock answer, with the deterministic lock-ordering detail to avoid deadlock.)", true, false),
      q(27, "Why pessimistic locking over optimistic? When would optimistic be better?", true, false),
      q(28, "What isolation level does your transfer run at? What anomalies does it prevent and not prevent?", true, false),
      q(29, "What happens if the JVM crashes after the debit row is written but before the credit row? (Answer: it can't half-commit — both ledger rows are in one DB transaction. Be ready to prove you understand why.)", false, false),
      q(30, "Explain your idempotency-key design. Where is the key stored? What's returned on replay? What if the original request is still in flight when the retry arrives?", true, false),
      q(31, "Why double-entry ledger instead of just updating a balance column? How do you get the current balance — computed or cached, and how do you keep them consistent?", false, false),
      q(32, "What's `@Transactional` propagation REQUIRED vs REQUIRES_NEW? Where would REQUIRES_NEW be wrong in your transfer flow? (Classic: audit logging in REQUIRES_NEW survives rollback — is that what you want?)", false, false),
      q(33, "Does `@Transactional` work if a method calls another `@Transactional` method in the same class? Why not? (Proxy self-invocation — must-know.)", false, true),
      q(34, "How would you implement transfers between accounts in two different databases/services? (Saga, outbox pattern, two-phase commit and why it's avoided.)", false, false),
    ],
    },
    {
      id: "database",
      title: "Database",
      questions: [
      q(35, "Draw your schema/ERD. Why is it normalized the way it is? Anything deliberately denormalized?", true, false),
      q(36, "You claim fast pagination at 1M+ rows. Offset or keyset pagination? Why is OFFSET slow at page 10,000?", true, false),
      q(37, "What's in your composite index and why does column order matter? Show me a query it serves and one it can't.", false, false),
      q(38, "Run me through what `EXPLAIN ANALYZE` showed before and after your index. (You must have actually done this.)", false, false),
      q(39, "Why PostgreSQL over MySQL here, when your streaming project used MySQL? (Have a real answer — MVCC, JSON support, or honestly: \"to learn it deeply\" is acceptable with detail.)", false, false),
      q(40, "How do you handle DB schema changes in production? (Flyway/Liquibase — if you didn't use them, add one or know them.)", false, false),
    ],
    },
    {
      id: "security",
      title: "Security",
      questions: [
      q(41, "Walk through your JWT flow: login → token → authenticated request. What's IN your token? Where does the client store it, and what are the trade-offs (localStorage vs cookie)?", true, false),
      q(42, "How do you revoke a JWT before expiry? (Blacklist/short-expiry+refresh — know your actual implementation.)", true, false),
      q(43, "What's in the Spring Security filter chain for your app, in order? Where does your JWT filter sit and why?", false, false),
      q(44, "Why BCrypt and not SHA-256? What's a work factor? What's salting?", false, false),
      q(45, "How does your RBAC work — where is the role checked? URL-level or method-level? What stops a CUSTOMER calling an ADMIN endpoint directly?", false, false),
      q(46, "How does your rate limiter work? Token bucket vs sliding window? Per-user state stored where? What happens at limit (status code)?", false, false),
      q(47, "What are the OWASP top issues relevant to your API and how do you cover SQLi, broken auth, mass assignment?", false, false),
      q(48, "Your API is stateless — why is CSRF protection disabled, and when would that be wrong?", false, true),
    ],
    },
    {
      id: "kafka-redis-observability",
      title: "Kafka, Redis, observability",
      questions: [
      q(49, "Why Kafka here at all? It's one service — couldn't you just call the notification code directly? (Answer must include decoupling, retries, audit immutability — and an honest \"at this scale it's for learning production patterns.\")", true, false),
      q(50, "Notification consumer is down for an hour. What happens to events? What happens when it comes back? Could a user get two notifications? (At-least-once → consumer idempotency.)", true, false),
      q(51, "What's your partitioning key? Why does per-account ordering matter for audit logs?", false, false),
      q(52, "What's a DLQ and when does a message land in yours?", false, false),
      q(53, "A balance changes — walk through your cache invalidation. What's the race window between DB commit and cache delete? How bad is it and what would fix it?", true, false),
      q(54, "Why cache-aside and not write-through? What TTL did you pick and why?", false, false),
      q(55, "What's cache stampede and how would you mitigate it?", false, false),
      q(56, "Your resume says p95 180ms→70ms. How did you measure that? What load? Why p95 and not average?", true, false),
      q(57, "What's on your Grafana dashboard? Which metric pages you at 3am, and at what threshold?", false, false),
    ],
    },
    {
      id: "testing-deployment",
      title: "Testing & deployment",
      questions: [
      q(58, "What did you unit test vs integration test? Why Testcontainers instead of H2? (H2 ≠ PostgreSQL behavior — know an example, e.g. locking or SQL dialect.)", false, false),
      q(59, "How do you test the double-spend scenario? Show me the test structure.", false, false),
      q(60, "Walk through your GitHub Actions pipeline stage by stage. Where do secrets live? What stops a broken build reaching EC2?", false, false),
      q(61, "Explain your multi-stage Dockerfile. Why multi-stage? Image size before/after?", false, false),
      q(62, "Your EC2 box dies. What's lost? How long to recover? (Honest answer + what you'd add: AMI/IaC/ALB+ASG.)", false, false),
      q(63, "How would you do zero-downtime deployment on your single EC2 setup?", false, false),
    ],
    }
  ],
    questions: [],
  },
  {
    id: "section-3",
    number: 3,
    title: "Video Streaming Platform deep-dive",
    subsections: [],
    questions: [
      q(64, "Why microservices for this project? Name the services and their boundaries.", true, false),
      q(65, "Walk through an upload: client → S3 → processing → available for streaming. Where does Kafka sit and what exact messages flow?", false, false),
      q(66, "Did you implement transcoding? To what formats? (If not: say precisely what the processing step does. Don't bluff — this is the most commonly bluffed claim in streaming projects.)", false, true),
      q(67, "How does streaming actually reach the user — presigned S3 URLs, CDN, range requests, HLS? What did YOU build?", false, false),
      q(68, "Why MySQL AND MongoDB? What lives where, and what consistency issues does the split create?", false, false),
      q(69, "What does Redis cache here and what's the hit rate?", false, false),
      q(70, "Upload service is fine but processing is crashing — what does the user experience? (Your \"uploads stay available during downstream failures\" bullet — prove it.)", false, false),
      q(71, "What breaks first at 10x traffic? What would you fix?", false, false),
      q(72, "What did ELK give you that grepping logs didn't? Walk through debugging one real bug with Kibana.", false, false),
    ],
  },
  {
    id: "section-4",
    number: 4,
    title: "Core Java (banks' favorite round — JPMC/Goldman/Barclays ask these rapid-fire)",
    subsections: [
    {
      id: "language-oop",
      title: "Language & OOP",
      questions: [
      q(73, "`==` vs `equals()`. The `equals`/`hashCode` contract — what breaks in a `HashMap` if you violate it?", true, false),
      q(74, "Why are Strings immutable? What's the string pool? `String` vs `StringBuilder` vs `StringBuffer`.", true, false),
      q(75, "Abstract class vs interface (post-Java-8 default methods). When each?", false, false),
      q(76, "Checked vs unchecked exceptions. Your exception-handling philosophy in NeoBank. try-with-resources and AutoCloseable.", true, false),
      q(77, "final / finally / finalize. Can you override a static method? Method hiding vs overriding.", false, false),
      q(78, "Composition vs inheritance — give an example from your code where you chose composition.", false, false),
      q(79, "How do you make a class immutable? Why does it matter for concurrency?", false, false),
      q(80, "Pass-by-value in Java — what's actually copied when you pass an object?", false, false),
      q(81, "What are records? Sealed classes? When did you use `var` and when do you avoid it? (You claim Java 17.)", false, false),
      q(82, "Generics: what's type erasure? `List<? extends Number>` vs `List<? super Integer>` (PECS).", false, false),
    ],
    },
    {
      id: "collections",
      title: "Collections",
      questions: [
      q(83, "HashMap internals: hashing, buckets, collision handling, treeification at 8, resize at 0.75 load factor. What changed in Java 8?", true, false),
      q(84, "ArrayList vs LinkedList — real complexity trade-offs, and why ArrayList nearly always wins in practice (cache locality).", true, false),
      q(85, "HashMap vs ConcurrentHashMap vs Hashtable vs Collections.synchronizedMap. How does ConcurrentHashMap achieve concurrency in Java 8+ (CAS + synchronized bins, not segments)?", false, false),
      q(86, "fail-fast vs fail-safe iterators. What's ConcurrentModificationException and when do you get it single-threaded?", false, false),
      q(87, "HashSet internals. TreeMap vs HashMap vs LinkedHashMap — ordering guarantees and complexities. Implement an LRU cache (LinkedHashMap trick + from scratch).", false, false),
      q(88, "Comparable vs Comparator. What happens if your comparator is inconsistent with equals in a TreeMap?", false, false),
      q(89, "PriorityQueue internals. Iterating it in sorted order — does it work?", false, false),
    ],
    },
    {
      id: "streams-functional",
      title: "Streams & functional",
      questions: [
      q(90, "map vs flatMap. Intermediate vs terminal operations. Lazy evaluation.", true, false),
      q(91, "Collectors.groupingBy with a downstream collector — write: \"group transactions by type, sum amounts.\"", false, false),
      q(92, "Optional — correct usage; why `Optional.get()` without check is a code smell; orElse vs orElseGet.", false, false),
      q(93, "When is parallelStream() a bad idea? (Almost always for IO-bound; shared mutable state.)", false, false),
    ],
    },
    {
      id: "concurrency-goldman-jpmc-go-deep-here",
      title: "Concurrency (Goldman/JPMC go DEEP here)",
      questions: [
      q(94, "Process vs thread. Create threads: Thread vs Runnable vs Callable vs ExecutorService — why ExecutorService wins.", true, false),
      q(95, "synchronized — on method, block, static method: what's the lock object in each case?", true, false),
      q(96, "volatile — what does it guarantee and not guarantee? Why is `count++` not atomic even with volatile? Fix it three ways (synchronized, AtomicInteger, lock).", true, false),
      q(97, "Deadlock: four conditions, code one, prevent it (lock ordering — connect to your transfer implementation!).", true, false),
      q(98, "ReentrantLock vs synchronized — tryLock, fairness, interruptibility.", false, false),
      q(99, "Code producer-consumer: with wait/notify AND with BlockingQueue.", true, false),
      q(100, "Thread pool sizing: CPU-bound vs IO-bound formulas. What do corePoolSize, maxPoolSize, queue, and rejection policy each do? What's the danger of an unbounded queue?", false, false),
      q(101, "CompletableFuture: compose two async calls, handle exceptions. supplyAsync vs runAsync.", false, false),
      q(102, "ThreadLocal — a real use case (request context/correlation IDs) and its leak danger in thread pools.", false, false),
      q(103, "happens-before relationship. Double-checked locking — why does it need volatile?", false, false),
      q(104, "CountDownLatch vs CyclicBarrier vs Semaphore — one use case each.", false, false),
    ],
    },
    {
      id: "jvm",
      title: "JVM",
      questions: [
      q(105, "Heap vs stack vs metaspace. What lives where for `User u = new User()`?", false, false),
      q(106, "GC basics: young/old generations, minor vs major GC, what G1 does differently. What triggers OutOfMemoryError and the difference between heap OOM and metaspace OOM?", true, false),
      q(107, "How would you diagnose a memory leak in your deployed NeoBank app? (heap dump, MAT/jvisualvm, common leak sources: static collections, ThreadLocal, unclosed resources.)", false, false),
      q(108, "JIT compilation in one minute. Why does the JVM \"warm up\"?", false, false),
      q(109, "Strong vs soft vs weak references — where does a cache fit?", false, false),
    ],
    }
  ],
    questions: [],
  },
  {
    id: "section-5",
    number: 5,
    title: "Spring & Spring Boot",
    subsections: [],
    questions: [
      q(110, "What is IoC/DI and what problem does it solve? Constructor vs field injection — why is constructor injection preferred?", true, false),
      q(111, "Bean scopes. What happens when a prototype bean is injected into a singleton?", true, false),
      q(112, "Bean lifecycle: @PostConstruct, @PreDestroy, BeanPostProcessor. Circular dependencies — how does Spring handle them and when does it fail?", false, false),
      q(113, "How does Spring Boot auto-configuration actually work (@Conditional, spring.factories/AutoConfiguration.imports)? How do you override one?", true, false),
      q(114, "@Component vs @Service vs @Repository vs @Controller — any real difference? (@Repository's exception translation.)", false, false),
      q(115, "How does @Transactional work under the hood? (Proxies → connection → commit/rollback.) Why doesn't it roll back on checked exceptions by default?", true, false),
      q(116, "JDK dynamic proxy vs CGLIB — when does Spring use which, and why does it matter for final methods?", false, false),
      q(117, "Filter vs Interceptor vs AOP aspect — order of execution for one request.", false, false),
      q(118, "DispatcherServlet flow from request to JSON response.", false, false),
      q(119, "@ControllerAdvice vs @ExceptionHandler ordering; how do you return a custom error for validation failures?", false, false),
      q(120, "application.yml profiles — how do you manage dev vs prod config? Where do secrets go (and not go)?", false, false),
      q(121, "Actuator — which endpoints do you expose in prod and which do you lock down?", false, false),
      q(122, "Spring Boot 2 → 3 migration: what changed (Jakarta namespace, Java 17 baseline)?", false, false),
    ],
  },
  {
    id: "section-6",
    number: 6,
    title: "JPA / Hibernate",
    subsections: [],
    questions: [
      q(123, "Entity states (transient/managed/detached/removed). What does the persistence context do?", true, false),
      q(124, "The N+1 problem: produce it, detect it, then fix it three ways (JOIN FETCH, @EntityGraph, batch fetching). Use your accounts→transactions relationship as the example.", true, false),
      q(125, "LazyInitializationException — why does it happen and what are good vs bad fixes (Open-Session-In-View is the trap \"fix\").", true, false),
      q(126, "get vs load (find vs getReference). save vs saveAndFlush. When does Hibernate actually flush?", true, false),
      q(127, "Dirty checking — how does Hibernate know an entity changed?", false, false),
      q(128, "@OneToMany mappings: owning side, mappedBy, why bidirectional needs careful equals/hashCode.", false, false),
      q(129, "Optimistic locking with @Version — how does it work, and what exception do you handle?", false, false),
      q(130, "First-level vs second-level cache. When is L2 cache dangerous in a multi-instance deployment?", false, false),
      q(131, "Why might you drop to a native query? Pagination with Pageable — what SQL does it generate?", false, false),
      q(132, "Cascade types and orphanRemoval — what's the danger of CascadeType.REMOVE on a large collection?", false, false),
    ],
  },
  {
    id: "section-7",
    number: 7,
    title: "SQL & database internals (Goldman especially — expect live SQL)",
    subsections: [
    {
      id: "write-these-queries-live",
      title: "Write these queries live",
      questions: [
      q(133, "Second-highest salary (3 ways: subquery, window, LIMIT/OFFSET).", true, false),
      q(134, "Department-wise max/top-3 salaries (window functions: ROW_NUMBER vs RANK vs DENSE_RANK — explain the difference).", true, false),
      q(135, "Find duplicate emails; delete duplicates keeping lowest id.", false, false),
      q(136, "Employees earning more than their manager (self-join).", false, false),
      q(137, "Running balance per account ordered by date (window SUM — directly your ledger!).", false, false),
      q(138, "Customers with no transactions in last 30 days (LEFT JOIN ... IS NULL vs NOT EXISTS — which is faster and why?).", false, false),
      q(139, "Monthly transaction volume and amount, including months with zero (calendar table / generate_series concept).", false, false),
      q(140, "Given your ledger table, write: current balance of an account; top 5 accounts by outflow this month.", true, false),
    ],
    },
    {
      id: "theory",
      title: "Theory",
      questions: [
      q(141, "Explain all isolation levels with the anomaly each prevents. What's PostgreSQL's default? What's a phantom read concretely in your loans table?", true, false),
      q(142, "How does a B-tree index work? Why does `WHERE UPPER(email) = ...` skip your index? Function-based indexes.", true, false),
      q(143, "Composite index (a,b,c): which WHERE clauses can use it?", false, false),
      q(144, "Covering index / index-only scan. Why not index everything? (Write amplification.)", false, false),
      q(145, "MVCC in PostgreSQL — how do readers avoid blocking writers? What's VACUUM for?", false, false),
      q(146, "WHERE vs HAVING. INNER vs LEFT vs FULL join — predict row counts. UNION vs UNION ALL.", false, false),
      q(147, "Normalization 1NF→3NF→BCNF using your NeoBank schema. Give one deliberate denormalization and its justification.", true, false),
      q(148, "Sharding vs partitioning vs replication. How would you shard the ledger table — by what key, and what query becomes painful?", false, false),
      q(149, "Read replica lag: a user transfers money then immediately checks balance on a replica — what can go wrong and how do you fix it (read-your-writes)?", false, false),
      q(150, "When MongoDB over PostgreSQL? Schema design differences (embedding vs referencing) — justify your streaming project's metadata-in-Mongo choice.", false, false),
    ],
    }
  ],
    questions: [],
  },
  {
    id: "section-8",
    number: 8,
    title: "Kafka & Redis",
    subsections: [],
    questions: [
      q(151, "Kafka architecture: brokers, topics, partitions, offsets, consumer groups, replication factor, ISR.", true, false),
      q(152, "How does Kafka guarantee ordering? (Per-partition only.) What's your partition key and what ordering does it give you?", true, false),
      q(153, "At-most-once / at-least-once / exactly-once: configs behind each; what \"exactly-once\" needs (idempotent producer + transactions) and why most systems settle for at-least-once + idempotent consumers.", true, false),
      q(154, "Consumer group rebalancing — what triggers it, what happens to in-flight messages? When do you commit offsets (auto vs manual, before vs after processing)?", false, false),
      q(155, "Producer acks=0/1/all. What combination can lose messages?", false, false),
      q(156, "Kafka vs RabbitMQ vs SQS — pick for: task queue, event log, fan-out notifications.", false, false),
      q(157, "How would you handle a poison message? Retry topic + DLQ design.", false, false),
      q(158, "Why is Kafka fast? (Sequential IO, zero-copy, batching.)", false, false),
      q(159, "Redis: why is single-threaded Redis fast? Data structures + one real use each. Your rate limiter in Redis — which structure?", true, false),
      q(160, "Eviction policies — which one for your cache and why? maxmemory hit during peak: what happens?", false, false),
      q(161, "Cache-aside vs read-through vs write-through vs write-behind. Walk your invalidation race and the fix (delete-after-commit, short TTL safety net, or versioned keys).", true, false),
      q(162, "Hot key problem. Cache penetration vs stampede vs avalanche — mitigation for each.", false, false),
      q(163, "Redis persistence (RDB vs AOF) — does your cache need it? Redis as a distributed lock — why is naive SETNX risky (expiry vs crash, fencing tokens)?", false, false),
    ],
  },
  {
    id: "section-9",
    number: 9,
    title: "REST API design (Stripe's bread and butter)",
    subsections: [],
    questions: [
      q(164, "Design the REST API for accounts and transfers from scratch on the whiteboard: resources, verbs, status codes, error shape, pagination, filtering, versioning.", true, false),
      q(165, "PUT vs PATCH vs POST. Which are idempotent by spec? How do you make POST /transfers idempotent? (Your Idempotency-Key story — Stripe literally invented this pattern; know their header.)", true, false),
      q(166, "Status codes precisely: 200 vs 201 vs 202 vs 204; 400 vs 401 vs 403 vs 404 vs 409 vs 422 vs 429; when 502 vs 503 vs 504?", false, false),
      q(167, "How do you paginate a collection API — offset vs cursor? Design the response envelope.", false, false),
      q(168, "API versioning strategies (URL, header, content negotiation) — trade-offs. How do you deprecate a field without breaking clients?", false, false),
      q(169, "Design webhook delivery for transaction notifications: retries, signatures, ordering, consumer idempotency.", false, false),
      q(170, "Rate-limit response design: headers (X-RateLimit-*, Retry-After), 429 semantics.", false, false),
      q(171, "HATEOAS — what is it; do real APIs use it? Richardson maturity model.", false, false),
      q(172, "Long-running operations over REST (202 + status polling vs callbacks).", false, false),
      q(173, "Why REST at all — when would you choose gRPC or GraphQL instead?", false, true),
    ],
  },
  {
    id: "section-10",
    number: 10,
    title: "DevOps, cloud, Linux",
    subsections: [],
    questions: [
      q(174, "Explain every stage of your GitHub Actions YAML. How do you stop secrets leaking into logs? What's OIDC vs long-lived AWS keys in CI?", true, false),
      q(175, "Docker: image vs container; what's a layer; why does ordering COPY after dependency-install speed builds? Multi-stage build — explain yours.", false, false),
      q(176, "What's the difference between CMD and ENTRYPOINT? EXPOSE vs -p?", false, false),
      q(177, "docker-compose networking — how does your app container reach the postgres container by name?", false, false),
      q(178, "Blue-green vs rolling vs canary deployment. Which does your current pipeline do, and what would canary need?", false, false),
      q(179, "Ansible: what makes a task idempotent? Inventory, playbook structure, handlers. Describe one playbook you actually run at TCS.", false, false),
      q(180, "AWS: security group vs NACL; what's in your VPC mental model; EC2 instance dies — what's your recovery story? RDS multi-AZ vs read replica.", true, false),
      q(181, "S3: storage classes, presigned URLs (your streaming project), bucket policy vs IAM policy.", false, false),
      q(182, "IAM: role vs user vs policy. Why does your EC2 instance use a role and not embedded keys?", false, false),
      q(183, "Linux quick-fire (banks love these): find the process eating CPU; find what's listening on port 8080; tail a log for a pattern; disk full — find the biggest directories; what's a zombie process; file permissions 754 means what; what does `kill -9` actually do and why prefer `kill -15`?", true, false),
      q(184, "systemd: how do you make your jar a service that restarts on crash?", false, false),
      q(185, "What happens during `ssh user@host` at a high level?", false, false),
    ],
  },
  {
    id: "section-11",
    number: 11,
    title: "Testing & observability",
    subsections: [],
    questions: [
      q(186, "Unit vs integration vs e2e — what did you write where in NeoBank, and what does each catch that the others miss?", true, false),
      q(187, "Mockito: @Mock vs @Spy vs @MockBean; when().thenReturn vs doReturn; verify with ArgumentCaptor — give your real usage.", false, false),
      q(188, "Why Testcontainers over H2/embedded? Cost? How do you keep the test suite fast anyway?", false, false),
      q(189, "How do you test code that uses the current time? Random values? Kafka producers?", false, false),
      q(190, "What's a flaky test? Name causes and fixes. How do you test the pessimistic-locking path deterministically?", false, false),
      q(191, "TDD — did you use it? Honest answer + when it helps and when it slows you down.", false, false),
      q(192, "Metrics vs logs vs traces. p50/p95/p99 — why averages lie. RED vs USE method.", true, false),
      q(193, "How does Prometheus scraping work (pull model)? What's a counter vs gauge vs histogram — which is request latency?", false, false),
      q(194, "Design the alert rules for NeoBank: which 3 alerts, what thresholds, why?", false, false),
      q(195, "A user reports a failed transfer at 14:32 yesterday. Walk me through finding it across your logs/metrics/traces (correlation ID story).", false, false),
    ],
  },
  {
    id: "section-12",
    number: 12,
    title: "System design & LLD (SDE-1 calibrated)",
    subsections: [
    {
      id: "hld-practice-these-aloud-45-min-each",
      title: "HLD — practice these aloud, 45 min each",
      questions: [
      q(196, "Design a payment/wallet system (your home turf — they WILL pick this after seeing NeoBank). Must cover: idempotency, double-entry ledger, consistency over availability, reconciliation.", true, false),
      q(197, "Design a URL shortener (the classic — encoding, collisions, 301 vs 302, cache, scale reads).", true, false),
      q(198, "Design a rate limiter as a service (you built one in-process — now distribute it: Redis, token bucket, race conditions, fail-open vs fail-closed).", true, false),
      q(199, "Design a notification service (fan-out, priorities, dedup, user preferences, retries, DLQ — maps to your Kafka consumers).", false, false),
      q(200, "Design video streaming end to end (your project at 100x: chunked upload, transcoding pipeline, HLS, CDN, metadata, resume-watching).", true, false),
      q(201, "Design WhatsApp/chat (websockets, delivery receipts, online status, message ordering).", false, false),
      q(202, "Design a news feed (push vs pull, celebrity problem, ranking, caching).", false, false),
      q(203, "Design BookMyShow / ticket booking (seat locking — directly reuses your pessimistic-locking knowledge).", false, false),
      q(204, "Building blocks you must explain cold: consistent hashing, CAP (and why \"CP vs AP\" is mostly about behavior during partitions), quorum reads/writes, leader election (concept), bloom filters, CDC/outbox, backpressure.", false, false),
    ],
    },
    {
      id: "lld-ood-banks-accenture-tier-love-these",
      title: "LLD / OOD (banks + Accenture-tier love these)",
      questions: [
      q(205, "Design a parking lot (classes, interfaces, extensibility for pricing strategies).", true, false),
      q(206, "Design Splitwise (debt simplification = graph), an elevator system (state machine, scheduling), a vending machine (state pattern), Snake & Ladder.", false, false),
      q(207, "SOLID — one-line definition + a violation you actually fixed in your own code for each letter.", true, false),
      q(208, "Design patterns: explain Strategy, Builder, Factory, Singleton (thread-safe variants), Observer, Adapter, Decorator — each with WHERE it exists in Spring/Kafka/your code (e.g. BeanFactory=factory, @Transactional=proxy/decorator, Kafka consumers=observer, your interest calc=strategy).", false, false),
      q(209, "Write a thread-safe Singleton; then explain why enum singleton is better; then explain why DI made singletons mostly obsolete.", false, false),
    ],
    }
  ],
    questions: [],
  },
  {
    id: "section-13",
    number: 13,
    title: "Behavioral & scenario (have STAR stories ready)",
    subsections: [
    {
      id: "universal",
      title: "Universal",
      questions: [
      q(210, "Tell me about yourself (90 seconds, rehearsed, ends with why this company).", true, false),
      q(211, "Why are you leaving TCS? / Why our company? (Per-company answer required.)", true, false),
      q(212, "A production deployment you were part of went wrong — what happened and what did you do?", true, false),
      q(213, "Hardest bug you've debugged. (Pick one with a measurement or root-cause twist.)", false, false),
      q(214, "A time you disagreed with a senior/teammate. A time you were wrong.", false, false),
      q(215, "A time you had to learn something fast (your frontend→backend pivot is a gift here).", false, false),
      q(216, "A time you automated something nobody asked you to.", false, false),
      q(217, "How do you prioritize when everything is urgent? Tell me about missing a deadline.", false, false),
      q(218, "Where do you see yourself in 3 years? Salary expectations? (Research bands; deflect early rounds politely.)", false, false),
    ],
    },
    {
      id: "amazon-lp-mapping-prepare-2-stories-per-principle-minimum",
      title: "Amazon LP mapping (prepare 2 stories per principle minimum)",
      questions: [
      q(219, "Ownership: \"the deployment pipeline wasn't my job, but…\" · Customer obsession: a time you pushed back for the end user · Dive deep: your EXPLAIN ANALYZE / p95 measurement stories · Bias for action: shipped with imperfect info · Learn & be curious: NeoBank itself · Earn trust: admitted a mistake to your team · Deliver results: 2h→15min pipeline story with numbers.", false, false),
    ],
    },
    {
      id: "banking-specific-jpmc-goldman-barclays",
      title: "Banking-specific (JPMC/Goldman/Barclays)",
      questions: [
      q(220, "Why banking/fintech? (Your Barclays exposure = authentic answer. Mention change control, auditability, the cost of a wrong transaction.)", true, false),
      q(221, "What's different about writing software for a bank vs a startup? (Compliance, audit trails, four-eyes principle, release windows — speak from your actual TCS experience.)", false, false),
      q(222, "What would you do if asked to deploy a change you believed was risky, on a Friday, by a senior? (Integrity + escalation judgment.)", false, false),
      q(223, "Integrity probes: a teammate asks you to approve their PR without reading it; you notice a data issue affecting customer balances that no one else has spotted — what do you do?", false, false),
    ],
    },
    {
      id: "scenario-debugging-drills-asked-live-what-do-you-do-first",
      title: "Scenario / debugging drills (asked live: \"what do you do first?\")",
      questions: [
      q(224, "Your API's p95 jumped from 80ms to 2s after a deploy. Go. (Rollback first vs investigate? Know your order: check deploy diff, metrics, DB slow log, thread dumps.)", true, false),
      q(225, "NeoBank's EC2 box: CPU 100%, requests timing out. Diagnose live. (top → thread dump → GC log → code.)", true, false),
      q(226, "Customers report duplicate debit notifications but balances are correct. Where do you look? (Your Kafka at-least-once story.)", false, false),
      q(227, "A query that was fast is now slow; nothing deployed. What changed? (Data growth past index tipping point, stats/plan flip, lock contention.)", false, false),
      q(228, "Disk fills up on the DB server at 2am. What breaks first in your app and what do you do?", false, false),
      q(229, "After a deploy, memory climbs steadily until OOM every ~6 hours. Find the leak (heap dump workflow).", false, false),
      q(230, "Your Kafka consumer lag is growing unbounded. Diagnose: slow consumer? poison message? rebalance storm?", false, false),
    ],
    }
  ],
    questions: [],
  },
  {
    id: "section-14",
    number: 14,
    title: "Company → round structure cheat sheet",
    subsections: [],
    questions: [],
    cheatSheet: [
      { company: "Google", loop: "2–3 DSA (hard bar) + 1 behavioral/googliness", focus: "§12 blocks rarely; DSA dominates — Track I" },
      { company: "Amazon", loop: "OA → 2 DSA + LP-heavy behavioral in every round + LLD sometimes", focus: "§13 Amazon LP + §12 LLD + DSA" },
      { company: "Meta", loop: "2 DSA (speed bar) + behavioral; product sense rarely for SDE-1", focus: "DSA speed; §2 quick project pitch" },
      { company: "Microsoft", loop: "DSA + design + behavioral, friendlier pace", focus: "§4, §12, project deep-dive §2" },
      { company: "Stripe", loop: "Practical coding (build a small thing, tests matter) + **API design round** + integration/debugging round", focus: "§9 entirely, §2 idempotency, §11" },
      { company: "JPMC", loop: "Code test (DSA medium) + 2 tech rounds: Java/Spring/SQL rapid-fire + project + behavioral", focus: "§4–§7 rapid-fire, §2, §13 banking" },
      { company: "Goldman", loop: "CoderPad DSA + **deep Java/concurrency + SQL** + Superday (3–4 back-to-back)", focus: "§4 concurrency, §7 SQL live, puzzles" },
      { company: "Barclays", loop: "Java/Spring + project + banking scenario + values interview", focus: "§2, §5, §13 banking + integrity" },
      { company: "Uber", loop: "DSA (medium-hard) + system design even for junior + bar-raiser style behavioral", focus: "Track I + §12 HLD" },
      { company: "Accenture/Capgemini-tier", loop: "MCQ fundamentals + 1 tech (resume walk + basics) + HR", focus: "§1, §4 basics, flashcards" },
      { company: "Netflix", loop: "Senior-only in practice — skip for now", focus: "—" }
    ],
  }
];

export const TOTAL_QUESTION_COUNT = 230;

export const PRIORITY_SECTION_NUMBERS = [1, 2, 3] as const;

export function getQuestionsInSection(section: BankSection): BankQuestion[] {
  const direct = section.questions ?? [];
  const nested = section.subsections.flatMap((s) => s.questions);
  return [...direct, ...nested].sort((a, b) => a.id - b.id);
}

export function getAllBankQuestions(): BankQuestion[] {
  return INTERVIEW_QUESTION_BANK.flatMap(getQuestionsInSection);
}
