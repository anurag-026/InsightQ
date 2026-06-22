# Spring Boot interview content

INTERNALS = r"""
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
"""


def answer(qid: int, text: str) -> str:
    answers = {
        110: """**Inversion of Control (IoC)** means the framework creates and wires objects instead of `new` in your code. **Dependency Injection** is how IoC delivers collaborators — constructor injection is preferred because dependencies are explicit, fields can be `final`, and the object is fully initialized after construction. Field injection is harder to test and hides required dependencies.""",

        111: """Spring beans default to **singleton** — one instance per container. **Prototype** creates new instance per `getBean()` or per injection point when requested. **Trap:** injecting prototype into singleton gives **one** prototype instance for the singleton's lifetime — prototype is created once when singleton is built. Fix: `ObjectProvider<PrototypeBean>`, `@Lookup` method, or scope proxy.""",

        115: """See **@Transactional internals** above for proxy flow, commit/rollback rules, and self-invocation trap. Key line for interviews: rollback on **unchecked** exceptions by default; checked exceptions commit unless configured otherwise.""",

        123: """See **JPA persistence context** above for entity states and dirty checking.""",

        124: """See **N+1** in persistence context section. Example: BankStack list accounts then load transactions per account — fix with `JOIN FETCH t FROM Account a JOIN a.transactions t` or DTO projection query.""",

        125: """**LazyInitializationException** occurs when you access a lazy association outside an open persistence context — e.g. JSON serialization after `@Transactional` service method returned and session closed. Fixes: fetch join in query, `@Transactional` on read method (acceptable for simple cases), DTO mapping inside TX. **Open Session In View** keeps session open for whole HTTP request — convenient but ties up DB connections and masks layering violations.""",

        129: """See optimistic locking in JPA section — `@Version` column, BankStack uses HTTP If-Match with ETag derived from version.""",
    }
    if qid in answers:
        return answers[qid]
    t = text.lower()
    if "autoconfig" in t or "conditional" in t:
        return """Spring Boot **auto-configuration** loads classes from `META-INF/spring/org.springframework.boot.autoconfigure.AutoConfiguration.imports` (formerly spring.factories). Each config uses `@ConditionalOnClass`, `@ConditionalOnMissingBean`, `@ConditionalOnProperty` — beans register only when classpath and properties match. Override by defining your own `@Bean` of same type or excluding auto-config class in `@SpringBootApplication(exclude=...)`."""
    if "actuator" in t:
        return """Actuator exposes `/actuator/health`, `/metrics`, etc. In production expose only health (liveness/readiness) publicly; secure `/env`, `/beans`, `/heapdump` behind auth or disable. Streamflix enables health probes for Kubernetes; metrics endpoint partial — Prometheus scraping planned."""
    if "filter" in t or "interceptor" in t or "aspect" in t:
        return """Order for servlet app: **Filter** (Servlet spec, Security chain) → **DispatcherServlet** → **HandlerInterceptor** (pre/post around controller) → Controller → **AOP aspect** (@Transactional, @PreAuthorize around service layer typically). Security filters validate JWT before controller runs."""
    return f"**Question:** {text}\n\nExplain Spring concept from problem it solves → how container implements it → BankStack/Streamflix example (e.g. OAuth2 resource server in both, JPA repos in all services). See internals sections for proxy, persistence context, and request flow where relevant."


def build() -> str:
    from pathlib import Path
    import re
    ts = Path(__file__).resolve().parents[3] / "frontend" / "lib" / "constants" / "interview-questions.ts"
    text = ts.read_text(encoding="utf-8")
    ids = list(range(110, 133)) + list(range(164, 174))
    questions = []
    for line in text.splitlines():
        for qid in ids:
            qm = re.match(rf'\s+q\({qid},\s*"((?:[^"\\]|\\.)*)"', line)
            if qm:
                questions.append((qid, qm.group(1).replace('\\"', '"')))
    questions = sorted(set(questions))

    lines = [
        "# Spring Boot & JPA — Interview Guide",
        "",
        INTERNALS.strip(),
        "",
        "---",
        "",
        "# Interview questions",
        "",
    ]
    for qid, qtext in questions:
        lines += [f"## Q{qid}: {qtext}", "", "### Answer", "", answer(qid, qtext), "", "---", ""]
    return "\n".join(lines)
