# Spring Boot & JPA — Interview Guide

# Internals deep dive: @Transactional

When you annotate a Spring `@Service` method with `@Transactional`, Spring does **not** modify your class directly. At startup it creates a **proxy** (JDK dynamic proxy if interface exists, else **CGLIB** subclass) that wraps your bean.

## Request flow

1. Caller invokes method on injected proxy (not raw object).
2. **TransactionInterceptor** runs before target method:
   - Obtains `PlatformTransactionManager` connection
   - Begins transaction (propagation, isolation from annotation)
   - Binds `EntityManager`/JDBC connection to current thread (`TransactionSynchronizationManager`)
3. Target method executes — all `@Autowired` repos use **same** thread-bound connection.
4. On normal return: **commit**. On unchecked exception (RuntimeException): **rollback** by default. Checked exceptions do **not** rollback unless `rollbackFor` specified.
5. Connection unbound from thread.

## Self-invocation trap

Calling `this.otherTransactionalMethod()` from inside same class **bypasses proxy** — no transaction on inner call unless you inject self or move method to another bean. Classic interview question.

## Propagation highlights

| Propagation | Meaning |
|-------------|---------|
| REQUIRED (default) | Join existing TX or create new |
| REQUIRES_NEW | Suspend outer, new TX — commits independently (audit log pattern) |
| NESTED | Savepoint within outer TX |
| NOT_SUPPORTED | Run non-transactionally |

BankStack `acceptBillPay`: payment + outbox in local REQUIRED TX; **Feign hold** to AccountService is **outside** that transaction boundary — partial failure possible if hold succeeds and local TX fails.

---

# Internals deep dive: JPA persistence context

The **persistence context** (PC) is a first-level cache of managed entities for one `EntityManager`/transaction.

## Entity states

- **Transient:** new object, no `@Id` persisted
- **Managed:** associated with PC — changes **dirty checked** at flush
- **Detached:** was managed, PC closed — lazy collections fail
- **Removed:** scheduled for DELETE at flush

## When flush happens

Before query that would conflict, before commit, or explicit `flush()`. Hibernate generates SQL at flush time from dirty fields.

## N+1 problem

Load 100 `Account` rows, then access `account.getTransactions()` in loop → 1 + 100 queries. **Fix:** `JOIN FETCH` in JPQL, `@EntityGraph`, or `@BatchSize` on collection. **Bad fix:** Open Session In View keeps PC open for entire HTTP request — hides lazy issues, holds connections longer.

## Optimistic locking

`@Version` field increments on successful update. Stale update throws `OptimisticLockException` → map to 409 in BankStack AccountService.

---

# Internals deep dive: DispatcherServlet flow

1. HTTP hits embedded Tomcat
2. **Filter chain** (Spring Security first — JWT validation, authorization)
3. **DispatcherServlet** receives request
4. **HandlerMapping** finds `@RequestMapping` method
5. **HandlerAdapter** invokes controller (argument resolvers bind `@PathVariable`, `@RequestBody`, `@AuthenticationPrincipal`)
6. Return value handled by **HttpMessageConverter** (Jackson → JSON)
7. `@ControllerAdvice` catches exceptions → uniform error JSON

Streamflix gateway uses **WebFlux** at edge; servlet services use MVC + virtual threads for blocking IO.

---

# Interview questions

## Q110: What is IoC/DI and what problem does it solve? Constructor vs field injection — why is constructor injection preferred?

### Answer

**Inversion of Control (IoC)** means the framework creates and wires objects instead of `new` in your code. **Dependency Injection** is how IoC delivers collaborators — constructor injection is preferred because dependencies are explicit, fields can be `final`, and the object is fully initialized after construction. Field injection is harder to test and hides required dependencies.

---

## Q111: Bean scopes. What happens when a prototype bean is injected into a singleton?

### Answer

Spring beans default to **singleton** — one instance per container. **Prototype** creates new instance per `getBean()` or per injection point when requested. **Trap:** injecting prototype into singleton gives **one** prototype instance for the singleton's lifetime — prototype is created once when singleton is built. Fix: `ObjectProvider<PrototypeBean>`, `@Lookup` method, or scope proxy.

---

## Q112: Bean lifecycle: @PostConstruct, @PreDestroy, BeanPostProcessor. Circular dependencies — how does Spring handle them and when does it fail?

### Answer

**Question:** Bean lifecycle: @PostConstruct, @PreDestroy, BeanPostProcessor. Circular dependencies — how does Spring handle them and when does it fail?

Explain Spring concept from problem it solves → how container implements it → BankStack/Streamflix example (e.g. OAuth2 resource server in both, JPA repos in all services). See internals sections for proxy, persistence context, and request flow where relevant.

---

## Q113: How does Spring Boot auto-configuration actually work (@Conditional, spring.factories/AutoConfiguration.imports)? How do you override one?

### Answer

Spring Boot **auto-configuration** loads classes from `META-INF/spring/org.springframework.boot.autoconfigure.AutoConfiguration.imports` (formerly spring.factories). Each config uses `@ConditionalOnClass`, `@ConditionalOnMissingBean`, `@ConditionalOnProperty` — beans register only when classpath and properties match. Override by defining your own `@Bean` of same type or excluding auto-config class in `@SpringBootApplication(exclude=...)`.

---

## Q114: @Component vs @Service vs @Repository vs @Controller — any real difference? (@Repository's exception translation.)

### Answer

**Question:** @Component vs @Service vs @Repository vs @Controller — any real difference? (@Repository's exception translation.)

Explain Spring concept from problem it solves → how container implements it → BankStack/Streamflix example (e.g. OAuth2 resource server in both, JPA repos in all services). See internals sections for proxy, persistence context, and request flow where relevant.

---

## Q115: How does @Transactional work under the hood? (Proxies → connection → commit/rollback.) Why doesn't it roll back on checked exceptions by default?

### Answer

See **@Transactional internals** above for proxy flow, commit/rollback rules, and self-invocation trap. Key line for interviews: rollback on **unchecked** exceptions by default; checked exceptions commit unless configured otherwise.

---

## Q116: JDK dynamic proxy vs CGLIB — when does Spring use which, and why does it matter for final methods?

### Answer

**Question:** JDK dynamic proxy vs CGLIB — when does Spring use which, and why does it matter for final methods?

Explain Spring concept from problem it solves → how container implements it → BankStack/Streamflix example (e.g. OAuth2 resource server in both, JPA repos in all services). See internals sections for proxy, persistence context, and request flow where relevant.

---

## Q117: Filter vs Interceptor vs AOP aspect — order of execution for one request.

### Answer

Order for servlet app: **Filter** (Servlet spec, Security chain) → **DispatcherServlet** → **HandlerInterceptor** (pre/post around controller) → Controller → **AOP aspect** (@Transactional, @PreAuthorize around service layer typically). Security filters validate JWT before controller runs.

---

## Q118: DispatcherServlet flow from request to JSON response.

### Answer

**Question:** DispatcherServlet flow from request to JSON response.

Explain Spring concept from problem it solves → how container implements it → BankStack/Streamflix example (e.g. OAuth2 resource server in both, JPA repos in all services). See internals sections for proxy, persistence context, and request flow where relevant.

---

## Q119: @ControllerAdvice vs @ExceptionHandler ordering; how do you return a custom error for validation failures?

### Answer

**Question:** @ControllerAdvice vs @ExceptionHandler ordering; how do you return a custom error for validation failures?

Explain Spring concept from problem it solves → how container implements it → BankStack/Streamflix example (e.g. OAuth2 resource server in both, JPA repos in all services). See internals sections for proxy, persistence context, and request flow where relevant.

---

## Q120: application.yml profiles — how do you manage dev vs prod config? Where do secrets go (and not go)?

### Answer

**Question:** application.yml profiles — how do you manage dev vs prod config? Where do secrets go (and not go)?

Explain Spring concept from problem it solves → how container implements it → BankStack/Streamflix example (e.g. OAuth2 resource server in both, JPA repos in all services). See internals sections for proxy, persistence context, and request flow where relevant.

---

## Q121: Actuator — which endpoints do you expose in prod and which do you lock down?

### Answer

Actuator exposes `/actuator/health`, `/metrics`, etc. In production expose only health (liveness/readiness) publicly; secure `/env`, `/beans`, `/heapdump` behind auth or disable. Streamflix enables health probes for Kubernetes; metrics endpoint partial — Prometheus scraping planned.

---

## Q122: Spring Boot 2 → 3 migration: what changed (Jakarta namespace, Java 17 baseline)?

### Answer

**Question:** Spring Boot 2 → 3 migration: what changed (Jakarta namespace, Java 17 baseline)?

Explain Spring concept from problem it solves → how container implements it → BankStack/Streamflix example (e.g. OAuth2 resource server in both, JPA repos in all services). See internals sections for proxy, persistence context, and request flow where relevant.

---

## Q123: Entity states (transient/managed/detached/removed). What does the persistence context do?

### Answer

See **JPA persistence context** above for entity states and dirty checking.

---

## Q124: The N+1 problem: produce it, detect it, then fix it three ways (JOIN FETCH, @EntityGraph, batch fetching). Use your accounts→transactions relationship as the example.

### Answer

See **N+1** in persistence context section. Example: BankStack list accounts then load transactions per account — fix with `JOIN FETCH t FROM Account a JOIN a.transactions t` or DTO projection query.

---

## Q125: LazyInitializationException — why does it happen and what are good vs bad fixes (Open-Session-In-View is the trap "fix").

### Answer

**LazyInitializationException** occurs when you access a lazy association outside an open persistence context — e.g. JSON serialization after `@Transactional` service method returned and session closed. Fixes: fetch join in query, `@Transactional` on read method (acceptable for simple cases), DTO mapping inside TX. **Open Session In View** keeps session open for whole HTTP request — convenient but ties up DB connections and masks layering violations.

---

## Q126: get vs load (find vs getReference). save vs saveAndFlush. When does Hibernate actually flush?

### Answer

**Question:** get vs load (find vs getReference). save vs saveAndFlush. When does Hibernate actually flush?

Explain Spring concept from problem it solves → how container implements it → BankStack/Streamflix example (e.g. OAuth2 resource server in both, JPA repos in all services). See internals sections for proxy, persistence context, and request flow where relevant.

---

## Q127: Dirty checking — how does Hibernate know an entity changed?

### Answer

**Question:** Dirty checking — how does Hibernate know an entity changed?

Explain Spring concept from problem it solves → how container implements it → BankStack/Streamflix example (e.g. OAuth2 resource server in both, JPA repos in all services). See internals sections for proxy, persistence context, and request flow where relevant.

---

## Q128: @OneToMany mappings: owning side, mappedBy, why bidirectional needs careful equals/hashCode.

### Answer

**Question:** @OneToMany mappings: owning side, mappedBy, why bidirectional needs careful equals/hashCode.

Explain Spring concept from problem it solves → how container implements it → BankStack/Streamflix example (e.g. OAuth2 resource server in both, JPA repos in all services). See internals sections for proxy, persistence context, and request flow where relevant.

---

## Q129: Optimistic locking with @Version — how does it work, and what exception do you handle?

### Answer

See optimistic locking in JPA section — `@Version` column, BankStack uses HTTP If-Match with ETag derived from version.

---

## Q130: First-level vs second-level cache. When is L2 cache dangerous in a multi-instance deployment?

### Answer

**Question:** First-level vs second-level cache. When is L2 cache dangerous in a multi-instance deployment?

Explain Spring concept from problem it solves → how container implements it → BankStack/Streamflix example (e.g. OAuth2 resource server in both, JPA repos in all services). See internals sections for proxy, persistence context, and request flow where relevant.

---

## Q131: Why might you drop to a native query? Pagination with Pageable — what SQL does it generate?

### Answer

**Question:** Why might you drop to a native query? Pagination with Pageable — what SQL does it generate?

Explain Spring concept from problem it solves → how container implements it → BankStack/Streamflix example (e.g. OAuth2 resource server in both, JPA repos in all services). See internals sections for proxy, persistence context, and request flow where relevant.

---

## Q132: Cascade types and orphanRemoval — what's the danger of CascadeType.REMOVE on a large collection?

### Answer

**Question:** Cascade types and orphanRemoval — what's the danger of CascadeType.REMOVE on a large collection?

Explain Spring concept from problem it solves → how container implements it → BankStack/Streamflix example (e.g. OAuth2 resource server in both, JPA repos in all services). See internals sections for proxy, persistence context, and request flow where relevant.

---

## Q164: Design the REST API for accounts and transfers from scratch on the whiteboard: resources, verbs, status codes, error shape, pagination, filtering, versioning.

### Answer

Order for servlet app: **Filter** (Servlet spec, Security chain) → **DispatcherServlet** → **HandlerInterceptor** (pre/post around controller) → Controller → **AOP aspect** (@Transactional, @PreAuthorize around service layer typically). Security filters validate JWT before controller runs.

---

## Q165: PUT vs PATCH vs POST. Which are idempotent by spec? How do you make POST /transfers idempotent? (Your Idempotency-Key story — Stripe literally invented this pattern; know their header.)

### Answer

**Question:** PUT vs PATCH vs POST. Which are idempotent by spec? How do you make POST /transfers idempotent? (Your Idempotency-Key story — Stripe literally invented this pattern; know their header.)

Explain Spring concept from problem it solves → how container implements it → BankStack/Streamflix example (e.g. OAuth2 resource server in both, JPA repos in all services). See internals sections for proxy, persistence context, and request flow where relevant.

---

## Q166: Status codes precisely: 200 vs 201 vs 202 vs 204; 400 vs 401 vs 403 vs 404 vs 409 vs 422 vs 429; when 502 vs 503 vs 504?

### Answer

**Question:** Status codes precisely: 200 vs 201 vs 202 vs 204; 400 vs 401 vs 403 vs 404 vs 409 vs 422 vs 429; when 502 vs 503 vs 504?

Explain Spring concept from problem it solves → how container implements it → BankStack/Streamflix example (e.g. OAuth2 resource server in both, JPA repos in all services). See internals sections for proxy, persistence context, and request flow where relevant.

---

## Q167: How do you paginate a collection API — offset vs cursor? Design the response envelope.

### Answer

**Question:** How do you paginate a collection API — offset vs cursor? Design the response envelope.

Explain Spring concept from problem it solves → how container implements it → BankStack/Streamflix example (e.g. OAuth2 resource server in both, JPA repos in all services). See internals sections for proxy, persistence context, and request flow where relevant.

---

## Q168: API versioning strategies (URL, header, content negotiation) — trade-offs. How do you deprecate a field without breaking clients?

### Answer

**Question:** API versioning strategies (URL, header, content negotiation) — trade-offs. How do you deprecate a field without breaking clients?

Explain Spring concept from problem it solves → how container implements it → BankStack/Streamflix example (e.g. OAuth2 resource server in both, JPA repos in all services). See internals sections for proxy, persistence context, and request flow where relevant.

---

## Q169: Design webhook delivery for transaction notifications: retries, signatures, ordering, consumer idempotency.

### Answer

**Question:** Design webhook delivery for transaction notifications: retries, signatures, ordering, consumer idempotency.

Explain Spring concept from problem it solves → how container implements it → BankStack/Streamflix example (e.g. OAuth2 resource server in both, JPA repos in all services). See internals sections for proxy, persistence context, and request flow where relevant.

---

## Q170: Rate-limit response design: headers (X-RateLimit-*, Retry-After), 429 semantics.

### Answer

**Question:** Rate-limit response design: headers (X-RateLimit-*, Retry-After), 429 semantics.

Explain Spring concept from problem it solves → how container implements it → BankStack/Streamflix example (e.g. OAuth2 resource server in both, JPA repos in all services). See internals sections for proxy, persistence context, and request flow where relevant.

---

## Q171: HATEOAS — what is it; do real APIs use it? Richardson maturity model.

### Answer

**Question:** HATEOAS — what is it; do real APIs use it? Richardson maturity model.

Explain Spring concept from problem it solves → how container implements it → BankStack/Streamflix example (e.g. OAuth2 resource server in both, JPA repos in all services). See internals sections for proxy, persistence context, and request flow where relevant.

---

## Q172: Long-running operations over REST (202 + status polling vs callbacks).

### Answer

**Question:** Long-running operations over REST (202 + status polling vs callbacks).

Explain Spring concept from problem it solves → how container implements it → BankStack/Streamflix example (e.g. OAuth2 resource server in both, JPA repos in all services). See internals sections for proxy, persistence context, and request flow where relevant.

---

## Q173: Why REST at all — when would you choose gRPC or GraphQL instead?

### Answer

**Question:** Why REST at all — when would you choose gRPC or GraphQL instead?

Explain Spring concept from problem it solves → how container implements it → BankStack/Streamflix example (e.g. OAuth2 resource server in both, JPA repos in all services). See internals sections for proxy, persistence context, and request flow where relevant.

---
