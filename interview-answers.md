# Interview Answer Bank — in-depth answers to `interview-questions.md`

How to read this file: each answer is written to **teach the concept**, not just to prove recognition. The goal is that after reading an answer you could re-explain it to someone else. Where a diagram helps, one is included (ASCII or Mermaid). Sections 1, 13 and parts of 2–3 depend on *your* real work, so those give you a **structure + a model answer** you must adapt with your own facts — never memorise a fake detail, because the follow-up question will expose it.

Legend used in answers: **TL;DR** = the one-sentence version you lead with · **Why** = the reasoning an interviewer is actually testing · **Trap** = the mistake that fails the question.

---

## 1. Resume-trap questions

These are about *you*. An interviewer can smell a rehearsed-but-hollow answer instantly, so the rule is: **one concrete fact per claim**. Below is the structure + a worked template for each. Replace bracketed parts with your truth.

### 1. Walk me through your resume in 2 minutes
**Structure:** a *narrative with a spine*, not a list. The spine is "I deliberately moved toward backend and have been going deeper ever since." Chronological, ~20 seconds per stage, end on why you're here.

> "I did my CS degree, and during my internship I worked on the frontend with Flutter and React. That experience taught me what I *didn't* want — I kept being more curious about what happened behind the API than in front of it: how the data was stored, how concurrency was handled, how the service stayed up. So I deliberately pivoted to backend. At TCS I work on Java Spring Boot services for the Barclays account, which is where I learned what production discipline in a bank actually means — change control, audit, release windows. To go deeper than day-job tickets allow, I built NeoBank, a banking backend where I implemented the hard parts myself: a double-entry ledger, pessimistic locking on transfers, idempotency keys, Kafka-based notifications, and Redis caching. That project is where most of my depth comes from, and it's why I'm comfortable being grilled on transactions and concurrency. I'm here because [company-specific reason]."

**Trap:** rambling chronologically with no theme. The interviewer should be able to repeat your one-line theme back.

### 2. Internship was Flutter/React, resume says Backend — explain the pivot
**Why they ask:** to check the interest is *real* and not resume-padding after layoffs/market pressure.
**Answer shape:** acknowledge honestly → give the *intellectual* reason → give *evidence*.

> "It's a fair question — my first paid experience was frontend. The pivot was deliberate, not cosmetic. On the frontend I kept hitting the limits of what I could reason about: I could see the response but not *why* it was slow or how the money actually moved. Backend is where those answers live. The evidence that it's real is that I didn't just say it — I built NeoBank end to end, learned PostgreSQL internals deeply, and the things I'm proudest of are a double-entry ledger and a deadlock-free transfer path. Nobody builds that for a portfolio screenshot."

**Trap:** badmouthing frontend. Say it taught you something; you simply found your fit deeper in the stack.

### 3. The Aug 2025 → Dec 2025 gap
**Why:** gaps make interviewers nervous about hidden problems. Defuse it with a *productive* account.
**Answer shape:** state plainly, show it was used well, no apology.

> "Between the internship ending and joining TCS I was [job-searching / upskilling / building]. Concretely I used that time to build the first version of NeoBank and to go deep on Java concurrency and SQL — that's where a lot of the work in this project comes from. It wasn't idle time; it's why I could ramp quickly at TCS."

**Trap:** sounding defensive or vague ("just stuff"). Have one concrete artefact from the gap (a project commit history, a course completed).

### 4. 6 months at TCS — what do YOU own vs the team?
**Why:** to separate your real surface area from the team's collective resume.
**Answer shape:** be honest about junior scope; owning a *small thing fully* beats claiming a *big thing vaguely*.

> "I'm honest that I'm relatively new, so I don't own a whole service end to end. What I do own is [e.g. a set of endpoints / a part of the CI pipeline / specific bug-fix and feature tickets in service X]. My team owns the overall service; my individual contributions are [specific: 'I added validation and the global error handling for the X endpoints', 'I migrated the deployment job from manual steps to a GitLab pipeline stage']."

**Trap:** claiming architectural ownership a 6-month joiner wouldn't have. They'll ask "who decided that design?" and you'll deflate.

### 5. Name one Barclays service, what it does, what YOU changed last month
**Answer shape:** one service, one sentence of purpose, one *specific* recent change with a before/after.

> "One service is [name] — it [handles X, e.g. validates and routes payment instructions]. Last month I [specific change: added input validation for field Y / fixed a bug where Z, root cause was W / added a pipeline stage that runs the integration tests before deploy]."

**Trap:** generic verbs ("I worked on improvements"). One verifiable change beats five vague ones.

### 6. "Eliminated manual deployment steps" — which steps, how long before/after?
**Answer shape:** name the literal manual steps, give the time, name what replaced them.

> "Before, deploying meant someone manually [building the jar locally, SCP-ing it to the box, restarting the service by hand, and updating a config file]. That was error-prone and took about [N] minutes with a person babysitting it. I moved those into a pipeline stage so it's [git push → CI builds → artifact published → deploy job runs]. Now it's hands-off and takes about [M] minutes."

**Trap:** numbers you can't defend. If you're unsure of exact minutes, say "roughly" and explain the *shape* of the saving.

### 7. "Reduce release failures" — what's your evidence?
**Why:** every metric claim invites "prove it." Have the measurement source.

> "The evidence is [we tracked failed deploys / rollbacks per month in our pipeline history, and after adding the automated test gate the count went from roughly X to Y]. The mechanism is that broken builds now fail in CI before they reach the environment, so a category of failure — [e.g. compilation errors, missing config] — simply can't reach production anymore."

**Trap:** claiming a percentage with no source. If you don't have a hard number, describe the *mechanism* (a gate that makes a failure class impossible) — that's more convincing than a fabricated stat.

### 8. A production incident you resolved — root cause?
**Answer shape (this is a STAR story, rehearse one real one):** Situation → what you saw → how you diagnosed → root cause → fix → what you changed so it can't recur.

> "We saw [symptom: errors/latency/alerts]. I started by [checking logs/metrics for the correlation], which pointed to [component]. The root cause turned out to be [specific: a missing index after data grew / a config mismatch between envs / a connection-pool exhaustion]. I fixed it by [action], verified by [metric returning to normal], and to prevent recurrence I added [alert / test / guardrail]."

**Trap:** a generic "the server was down and I restarted it." Pick one with a *real root cause* you can defend two levels deep.

### 9. Why leave TCS after under a year?
**Answer shape:** pull toward the new role, not push away from TCS. Never bad-mouth.

> "TCS taught me production discipline in a regulated environment, which I value. I'm looking to move because I want [deeper hands-on backend ownership / scale / the specific problems your team works on]. It's about the kind of engineering I want to be doing, not running from anything."

**Trap:** complaining about pay/management/boredom. Frame as growth toward, not escape from.

### 10. Compare GitLab CI vs GitHub Actions vs Azure DevOps
**TL;DR:** they're all YAML-driven CI/CD; differences are in hosting model, runner/agent model, and ecosystem.

| Tool | Where you used it | Config | Distinctive trait |
|---|---|---|---|
| GitLab CI | TCS (work) | `.gitlab-ci.yml`, stages/jobs | Tight integration with GitLab repo + built-in container registry; runners you can self-host |
| GitHub Actions | NeoBank (project) | `.github/workflows/*.yml`, jobs/steps | Huge **marketplace** of reusable actions; event-driven (`on: push/pr`); OIDC to cloud |
| Azure DevOps Pipelines | internship | `azure-pipelines.yml` | Strong in Microsoft/enterprise shops; classic + YAML pipelines, tight Azure integration |

> "They're conceptually the same — declarative pipelines triggered by repo events that run jobs on runners/agents. GitLab CI I used at work; I like how it lives next to the repo with stages and a built-in registry. GitHub Actions I used on NeoBank; its marketplace of prebuilt actions makes wiring things up fast, and I used OIDC to avoid storing AWS keys. Azure DevOps I touched in my internship. I prefer [GitHub Actions for personal speed / GitLab for enterprise integration] — and the real point is the *concepts* transfer: stages, caching, secrets, artifacts, environment gates."

**Trap:** picking a favourite you can't justify. Justify on a concrete axis (secrets handling, marketplace, hosting).

### 11. Intern: downtime 2h → 15min — what took 2 hours?
**Answer shape:** name the literal slow thing, then the change. (This must match what you actually did.)

> "The 2 hours wasn't continuous work — it was a manual, serial process: [build, manual approval waits, manual deploy to each environment, manual smoke checks]. The downtime specifically came from [e.g. the service being stopped during a manual file swap]. I changed [the swap into an automated step / added a second slot so traffic moved over], which cut the actual unavailability window to ~15 minutes."

**Trap:** conflating "deployment took 2h" with "downtime was 2h." Be precise about which.

### 12. "30% reduction in feature dev effort" — how measured?
**Answer shape:** name the mechanism that saved effort, then how you quantified it (even roughly).

> "The reduction came from [building a reusable component/template/library so teams stopped rewriting X each time]. We measured it as [story-point estimates before vs after for similar features / time per feature], and it came out around 30%. I'm honest it's an estimate, not a stopwatch — the mechanism is the real story: we removed repeated boilerplate."

**Trap:** treating the % as precise science. Own that it's an estimate; defend the mechanism.

### 13. "93% test coverage" — line or branch? What's in the 7%? Is 93% always good?
**This one tests maturity. The *correct* answer downplays the number.**

> "It's [line/branch] coverage measured by [JaCoCo]. The uncovered ~7% is mostly [generated code, DTO getters/setters, trivial config, and some hard-to-reach error branches]. And importantly — coverage is necessary, not sufficient. 93% line coverage can still miss bugs because it only proves the line *ran*, not that you *asserted the right thing*. Chasing 100% has diminishing returns: you end up writing brittle tests for trivial code. I care more about covering the *critical paths* — the transfer/ledger/idempotency logic — with meaningful assertions than about the headline number."

**Trap:** treating 93% as proof of quality. The maturity signal is "coverage ≠ correctness."

### 14. Which project do you know best?
**Pre-decide: NeoBank.** Say it confidently so they go deep where you're strong.

> "NeoBank, without question. It's where I made the hard decisions myself — the ledger model, the locking strategy, the idempotency design — so I can defend any of them down to the SQL and the lock ordering."

### 15. Codeforces Specialist — last contest / current rating?
**Answer shape:** don't let it look stale. State current rating; if you've paused, say why honestly.

> "I'm currently [rating], Specialist. My last contest was [recent / a few months ago]. I've been focusing more on backend depth and building NeoBank lately, so I'm contesting less, but the problem-solving habit is still there."

**Trap:** claiming active CP if your profile shows a 6-month gap. They can look it up. Be accurate.

### 16. C++ — when last used?
> "Mostly competitive programming. I haven't used it for production work — for backend I'm in Java. If a role needed C++ I'd ramp, but I'd represent myself honestly: my C++ is algorithmic, not systems-production."

**Trap:** overclaiming C++ systems experience you don't have.

### 17. Rate yourself 1–10 in Java/Spring/SQL
**Pick honest mid-high numbers** (e.g. 7/6/6). They calibrate difficulty to your number — a 9 invites brutal follow-ups.

> "Java about a 7 — solid on collections, concurrency, JVM basics, still learning the deeper GC tuning. Spring about a 6 — comfortable with the core (DI, `@Transactional`, Boot, Security) but I haven't touched every corner. SQL about a 6 — I can write window functions and reason about indexes and isolation, but I'm not a DBA."

**Trap:** 9/9/9. It's a confidence-vs-competence trap; humility + specificity wins.

### 18. What are you least comfortable being grilled on?
**This is an honesty test — naming a real weakness scores points.**

> "Probably [Kafka exactly-once internals / advanced GC tuning / the parts of the Barclays system my team owns that I only touch occasionally]. I understand the concepts but I haven't operated them at depth. I'd rather tell you that than bluff and get caught."

**Trap:** a fake weakness ("I work too hard"). Name something technical and specific; it builds trust for everything else you claimed.

## 2. NeoBank deep-dive

> These answers describe the *standard, defensible* design of a banking backend. Where it says "in NeoBank I…", make sure it matches what you actually built; if you built it differently, say so — the reasoning still applies.

### Architecture & flow

### 19. Draw the architecture; walk a fund transfer HTTP → response
**The layered request path:**

```
Client (HTTP + JWT)
   │  POST /api/v1/transfers  { fromAcct, toAcct, amount, Idempotency-Key }
   ▼
[ Filter chain ]  JWT auth filter → sets SecurityContext
   ▼
[ Controller ]    validates DTO (@Valid), maps to command, calls service
   ▼
[ Service ]       @Transactional begins here
   │   1. check idempotency key (return stored result if replay)
   │   2. lock both accounts in deterministic order (SELECT ... FOR UPDATE)
   │   3. validate sufficient balance
   │   4. write two ledger rows (debit + credit) — double entry
   │   5. persist idempotency record with response
   ▼
[ Repository ]    Spring Data JPA → SQL → PostgreSQL (one DB transaction)
   ▼   commit
[ Service ]       publish "transfer.completed" event to Kafka (after commit)
   ▼
[ Controller ]    map result → DTO → 201/200 JSON
   ▼
Client            ← response
                  (async) Kafka consumer → sends notification, invalidates cache
```

**Narration to say aloud:** "The request comes in with a JWT and an idempotency key. The security filter authenticates it before the controller is even hit. The controller validates the DTO and delegates to the service, which is where the transaction begins. The service first checks the idempotency key so a retry doesn't double-charge. It then locks both accounts with `SELECT … FOR UPDATE` in a deterministic order to avoid deadlock, checks the balance, and writes two ledger rows — one debit, one credit — inside a single DB transaction so they commit atomically. After commit, it publishes an event to Kafka; a consumer handles notifications and cache invalidation asynchronously so the user's response isn't blocked on them."

### 20. Why layered architecture? What goes where? Where do transactions begin?
**Why layered:** separation of concerns + testability. Each layer has one job and depends only on the layer below via an interface, so you can unit-test the service with a mocked repository.

- **Controller** — HTTP concerns only: deserialize request, validate shape, map to/from DTOs, choose status codes. *No business logic.*
- **Service** — business rules + the transaction boundary. This is where `@Transactional` lives, because a business operation (a transfer) is the unit that must be atomic.
- **Repository** — persistence only: queries, no business decisions.

**Where transactions begin:** at the **service** method, not the controller and not the repository. The transaction must wrap the *whole* business operation (debit + credit + idempotency write) so it's all-or-nothing. Putting `@Transactional` on a repository method would commit each query separately — wrong.

### 21. Why DTOs instead of returning entities? What maps them, cost?
**Why DTOs:**
1. **Decoupling** — your API contract shouldn't change just because you renamed a DB column. Entities are persistence concerns; DTOs are API concerns.
2. **Security** — entities can leak fields you don't want exposed (password hash, internal flags) and enable *mass-assignment* attacks on the way in.
3. **Lazy-loading safety** — returning an entity can trigger `LazyInitializationException` or accidentally serialize a whole object graph.

**What maps them:** a mapper — either hand-written, or MapStruct (compile-time generated, fast, no reflection). 
**The cost:** boilerplate and a small mapping overhead, plus you maintain two shapes. Trade-off worth it for anything beyond a toy.

### 22. Where Builder? Where Strategy? Why not if/else for interest?
**Builder** — used for objects with many fields where a telescoping constructor would be unreadable, e.g. constructing a `Transaction`/`LedgerEntry` or a response object. It gives readable, immutable construction: `Transaction.builder().from(a).to(b).amount(x).build()`.

**Strategy** — for interest calculation across account types (savings vs current vs fixed). Each implements a common interface:

```java
interface InterestStrategy { BigDecimal calculate(Account a); }
class SavingsInterest implements InterestStrategy { ... }
class CurrentInterest implements InterestStrategy { ... }
```

**Why not if/else:** an `if (type == SAVINGS) … else if …` block violates **Open/Closed** — every new account type edits that method, risking the existing cases and growing a giant switch. With Strategy, adding a type means adding a class; nothing existing changes. It's also independently testable and lets you pick the strategy at runtime (e.g. from a map keyed by account type).

### 23. How does your global exception handler work? Validation failure shape?
**Mechanism:** a `@RestControllerAdvice` class with `@ExceptionHandler` methods. Spring routes any exception thrown from a controller/service to the matching handler, which builds a consistent error body and status. This centralises error handling so individual controllers stay clean.

```java
@RestControllerAdvice
class GlobalExceptionHandler {
  @ExceptionHandler(MethodArgumentNotValidException.class)
  ResponseEntity<ApiError> onValidation(MethodArgumentNotValidException e) { ... }
  @ExceptionHandler(InsufficientFundsException.class)
  ResponseEntity<ApiError> onFunds(...) { ... 422 ... }
}
```

**A validation failure** (bean validation on `@Valid` DTO) → **HTTP 400** with a body like:

```json
{
  "timestamp": "2026-06-18T10:00:00Z",
  "status": 400,
  "error": "Bad Request",
  "path": "/api/v1/transfers",
  "fieldErrors": [
    { "field": "amount", "message": "must be greater than 0" }
  ]
}
```

A consistent shape matters so clients can parse errors programmatically.

### 24. Monolith or microservices? Defend it. How would you split it?
**It's a modular monolith — and that's the right call here.** Defend it: it's a single deployable, one database, in-process calls. For a single-developer project at this scale, microservices would add network calls, distributed transactions, and ops overhead with **zero** benefit. "Use the simplest thing that works" is the senior answer.

**How I'd split it** if it grew: by *bounded context* — Accounts, Ledger/Transfers, Notifications, Auth. **New problems that appear:** the transfer that was one ACID transaction now spans services → you need a **saga + outbox** for consistency; you need service discovery, distributed tracing, independent deploys, and you trade strong consistency for eventual consistency. I'd only split when team size or scaling pressure justified that cost.

### 25. How do you version APIs? What happens to old clients on a field change?
**Versioning:** URL-based (`/api/v1/…`) because it's explicit, cache-friendly, and easy to route. Alternatives are header-based and content-negotiation (`Accept: application/vnd.x.v2+json`).

**Field changes — the rule is backward compatibility:**
- **Additive changes are safe** — adding a new field doesn't break old clients (they ignore it). So I add, never repurpose.
- **Removing/renaming/changing meaning is breaking** → that goes in a new version (`v2`), and `v1` keeps working during a deprecation window.
- To deprecate a field: keep returning it, mark it deprecated in docs and via a `Deprecation`/`Sunset` header, give clients time, then remove in the next major version.

### Money movement, transactions, concurrency

### 26. Two concurrent transfers debit account (₹1000): A=₹800, B=₹700. Exactly what happens?
**Setup:** both transfers debit account X (balance ₹1000). Without protection you get a **lost update / overdraft**: both read ₹1000, both think there's enough, both write — account goes to -₹500. Forbidden in banking.

**My design — pessimistic row locks with deterministic ordering:**

```
Transfer A                          Transfer B
BEGIN                               BEGIN
SELECT ... FOR UPDATE acct X  ◄──── acquires lock on X
  (B blocks here, waiting)          SELECT ... FOR UPDATE acct X  (waits)
balance=1000 ≥ 800  → debit 800
write ledger rows
COMMIT (releases X lock)
                                    ──► now unblocks, re-reads balance=200
                                    200 ≥ 700 ?  NO
                                    → throw InsufficientFunds → rollback
```

So they're **serialized** on the row lock: one fully completes, then the other re-reads the *fresh* balance and is correctly rejected. No overdraft, no lost update.

**The deadlock detail (critical to mention):** a transfer locks *two* accounts (from + to). If A locks X then Y, and B locks Y then X, they deadlock. I prevent this by **always locking accounts in a deterministic order** — e.g. ascending account id — so every transaction grabs locks in the same sequence and a cycle can't form.

### 27. Why pessimistic over optimistic? When is optimistic better?
**Pessimistic** (`SELECT … FOR UPDATE`) locks the row up front. I chose it for transfers because **contention on a hot account is expected** and a conflict is *costly* — with optimistic locking, a conflict means the whole transfer retries, and under contention you'd get retry storms. For money, "lock and be certain" is simpler and safer.

**Optimistic** (a `@Version` column, check-and-fail at commit) is better when **conflicts are rare** and you don't want to hold locks — e.g. a user editing their own profile, or low-contention rows. It scales better under low contention because no lock is held, but it pushes retry logic to the caller.

Rule of thumb: **high contention / high cost of conflict → pessimistic; low contention → optimistic.**

### 28. What isolation level does the transfer run at? What does it prevent / not?
**READ COMMITTED** (PostgreSQL's default), *combined with explicit row locks* (`FOR UPDATE`). 

- READ COMMITTED alone prevents **dirty reads** but allows **non-repeatable reads** and **phantoms**.
- But because I take an explicit `FOR UPDATE` lock on the accounts, the rows I care about can't be changed by another transaction until I commit — so for the balance check the effect is serialized.

I don't need SERIALIZABLE globally because the explicit lock gives the guarantee exactly where it matters, at lower cost than making *every* statement serializable. If I wanted to avoid manual locking I could use SERIALIZABLE and handle serialization-failure retries — a valid alternative trade-off.

### 29. JVM crashes after debit row written, before credit row — what happens?
**It can't half-commit.** Both ledger rows are written inside **one database transaction** that hasn't committed yet. If the JVM dies before `COMMIT`, the database never received a commit, so on connection loss it **rolls back** the entire transaction — both rows vanish. 

The key insight: durability is about the **DB commit**, not about how many `INSERT` statements the application sent. Atomicity (the A in ACID) guarantees all-or-nothing. The debit and credit are never independently durable; they become durable together at commit or not at all. This is *exactly why* you use a single transaction instead of two separate ones — and why a cross-service transfer (separate DBs) is hard and needs a saga.

### 30. Idempotency-key design: where stored, what's returned on replay, in-flight retry?
**Design:**
- The client sends an `Idempotency-Key` header (a UUID it generates per logical operation).
- I store a row in an `idempotency_keys` table: `(key PK, request_hash, status, response_body, created_at)` — **in the same database**, so it commits *atomically with the transfer*.
- **On a fresh request:** insert the key (unique constraint), do the transfer, store the response, commit.
- **On a replay (same key):** I find the existing record and **return the stored original response** without re-executing — same status, same body. The client can't tell it was a replay, which is the point.

**In-flight retry (the hard case):** the retry arrives while the original is still processing. The `UNIQUE` constraint on the key is the guard — the second insert blocks (or fails) because the first transaction holds it. I handle this by either making the second request **wait** on the lock, or returning **409 Conflict / 425-style "in progress"** so the client retries later. The unique key + DB transaction is what makes concurrent duplicates safe.

**Trap to avoid:** storing the key in a *separate* store (Redis) that commits independently of the transfer — then a crash between the two leaves them inconsistent. Same DB transaction is the clean design.

### 31. Why double-entry ledger instead of a balance column? How get current balance?
**Why double-entry:** every movement is recorded as two rows — a debit from one account and a credit to another — that must sum to zero. This gives you:
- **Auditability** — the full, immutable history of *why* a balance is what it is. You can never "lose" how money moved.
- **Correctness checks** — total debits must equal total credits system-wide; any drift signals a bug.
- **No destructive updates** — you append, never overwrite, so you can reconstruct state at any point in time.

A single mutable `balance` column throws away history and is impossible to audit or reconcile.

**Getting current balance — the trade-off:**
- **Computed:** `SELECT SUM(credit) - SUM(debit) FROM ledger WHERE account_id = ?`. Always correct, but slow once the ledger is huge.
- **Cached/materialized:** keep a running `balance` (a snapshot row or cached value) updated within the same transaction as the ledger write, so it's always consistent.

I keep them consistent by updating the balance **inside the same DB transaction** that writes the ledger rows — so they commit together and can never diverge. Periodic reconciliation (recompute from ledger, compare to snapshot) catches any bug.

### 32. `@Transactional` REQUIRED vs REQUIRES_NEW. Where would REQUIRES_NEW be wrong?
- **REQUIRED** (default): join the caller's transaction if one exists, else start one. So nested service calls all share one transaction — they commit/rollback together.
- **REQUIRES_NEW**: *suspend* the current transaction and start a brand-new independent one. It commits/rolls back on its own, regardless of the outer transaction.

**Where REQUIRES_NEW would be wrong in the transfer flow:** if the credit step ran in REQUIRES_NEW, it would commit independently — so if the outer transfer later rolled back, the credit would *survive*, creating money out of nothing. The debit and credit **must** share one transaction → REQUIRED.

**The audit-logging nuance:** people put audit logging in REQUIRES_NEW *deliberately* so the audit record survives even if the business transaction rolls back ("we attempted X and it failed"). That can be exactly what you want for a failed-attempt log — but it's a conscious choice, and you must be sure you *want* that record to persist on rollback. For the money movement itself, never REQUIRES_NEW.

### 33. Does `@Transactional` work when a method calls another `@Transactional` in the same class?
**No — self-invocation bypasses it.** Spring implements `@Transactional` with a **proxy**: the bean you inject is a wrapper that opens the transaction *before* delegating to your real method. When method `a()` calls `this.b()` directly, the call goes through the raw object reference, **not the proxy**, so the proxy never sees the call and `b()`'s `@Transactional` is ignored.

```
caller → [proxy] → a()  → this.b()   ← internal call, proxy NOT involved
                            ▲ @Transactional on b() does nothing
```

**Fixes:** move `b()` into a separate bean (so the call crosses a proxy boundary), or self-inject the proxy, or use `AopContext.currentProxy()`, or AspectJ weaving. The cleanest is usually to extract the transactional method to another class. This same self-invocation gotcha applies to `@Async` and `@Cacheable`.

### 34. Transfers across two different DBs/services — how?
You **lose the single-DB ACID guarantee**, so you need a distributed pattern:

- **Two-phase commit (2PC):** a coordinator asks all participants to "prepare", then "commit". Correct in theory but **avoided** in practice — it's blocking (locks held across the prepare window), the coordinator is a single point of failure, and it scales poorly.
- **Saga (preferred):** break the transfer into local transactions per service, each with a **compensating action**. Debit succeeds → publish event → credit service credits. If credit fails, run the compensation (refund the debit). Eventual consistency, no global lock.
- **Outbox pattern:** to publish events reliably, write the event to an `outbox` table **in the same local transaction** as the business change. A separate relay reads the outbox and publishes to Kafka. This solves the "DB committed but message lost (or vice versa)" dual-write problem.

So my answer: saga for the workflow + outbox for reliable event publishing; 2PC only if a strict synchronous guarantee were mandated and I'd flag its costs.

### Database

### 35. Draw your schema/ERD. Why normalized this way? Any denormalization?
```
┌────────────┐      ┌──────────────┐      ┌────────────────────┐
│  customer  │1    *│   account    │1    *│    ledger_entry    │
├────────────┤──────├──────────────┤──────├────────────────────┤
│ id (PK)    │      │ id (PK)      │      │ id (PK)            │
│ name       │      │ customer_id  │FK    │ account_id    FK   │
│ email (UQ) │      │ type         │      │ transfer_id   FK   │
│ created_at │      │ balance      │      │ direction (DR/CR)  │
└────────────┘      │ currency     │      │ amount             │
                    │ status       │      │ created_at         │
                    └──────────────┘      └────────────────────┘
                                                 │ *
                                                 │
                                          ┌──────┴───────┐
                                          │   transfer   │
                                          ├──────────────┤
                                          │ id (PK)      │
                                          │ status       │
                                          │ idem_key (UQ)│
                                          │ created_at   │
                                          └──────────────┘
```

**Why normalized (to 3NF):** each fact lives in exactly one place — customer details on `customer`, not copied onto every account. This prevents update anomalies (change an email once, not in N rows) and keeps writes cheap and consistent. A `ledger_entry` references its account and transfer rather than duplicating their data.

**Deliberate denormalization:** the `balance` column on `account` is denormalized — it's derivable by summing the ledger, but I keep a maintained copy (updated in the same transaction) so balance reads are O(1) instead of scanning the ledger. The justification is read performance; the safety net is periodic reconciliation against the ledger.

### 36. Fast pagination at 1M+ rows: offset or keyset? Why is OFFSET slow at page 10,000?
**Keyset (cursor) pagination.** 

**Why OFFSET is slow:** `LIMIT 20 OFFSET 200000` makes the database **fetch and discard 200,000 rows** before returning 20. The work grows linearly with the page number — page 10,000 reads 200k rows just to throw them away. It also can skip/duplicate rows if data changes between pages.

**Keyset** uses the last row's sort key as a cursor:
```sql
-- instead of OFFSET 200000
SELECT * FROM ledger_entry
WHERE account_id = ? AND (created_at, id) < (:lastTs, :lastId)
ORDER BY created_at DESC, id DESC
LIMIT 20;
```
This uses the index to **jump straight** to the cursor position — O(log n) seek, constant work per page regardless of how deep you are. The trade-off: you can't jump to "page 500" directly (only next/prev), which is fine for infinite-scroll/transaction history. I include `id` as a tiebreaker so the order is deterministic when timestamps collide.

### 37. Composite index: column order, a query it serves and one it can't
A composite index `(account_id, created_at)` is sorted by `account_id` first, then `created_at` within each account — like a phone book sorted by last name then first name.

**Column order matters** because of the **leftmost-prefix rule**: the index can be used for predicates that include the leading column(s).

- **Serves:** `WHERE account_id = ? ORDER BY created_at DESC` — uses both columns; it can seek to the account and read rows already in date order.
- **Can't serve (efficiently):** `WHERE created_at > ?` alone — without `account_id`, the index can't seek (created_at is only sorted *within* an account), so it falls back to a scan. Just like you can't use a phone book to find everyone with first name "John" regardless of last name.

So I order the column used for **equality** first, the column used for **range/sort** second.

### 38. EXPLAIN ANALYZE before/after the index
**You must have actually run this.** The shape of the answer:

> "Before adding the index, `EXPLAIN ANALYZE` on the transaction-history query showed a **Seq Scan** on `ledger_entry` with a Filter on `account_id`, reading ~1M rows, actual time in the hundreds of ms. After adding `(account_id, created_at)` it showed an **Index Scan** (or Bitmap Index Scan) using the index, reading only the matching rows, and execution time dropped to single-digit ms. The key columns to read in the output are the **node type** (Seq Scan → Index Scan), **rows estimated vs actual**, and **actual time**."

Know these terms: Seq Scan, Index Scan, Bitmap Heap Scan, Nested Loop, Hash Join, "rows removed by filter", and the difference between *planning* time and *execution* time.

### 39. Why PostgreSQL over MySQL here?
Honest, concrete reasons:
- **MVCC** done well — readers don't block writers and vice versa, which matters for a system with concurrent transfers and reads.
- **Strong SQL feature set** — rich window functions, CTEs, `FILTER`, `generate_series`, partial/expression indexes, robust `SERIALIZABLE`.
- **Native JSONB** if I need semi-structured data, with indexing.
- **Stronger default integrity / standards compliance.**
- And honestly: **"I wanted to learn it deeply"** is a fine answer *if* you can then go deep on MVCC/VACUUM/indexes — which the rest of this section lets you do.

MySQL on the streaming project was fine for simpler relational needs; the choice is about fit, not "one is better."

### 40. DB schema changes in production?
**Versioned migrations with Flyway (or Liquibase).** Each change is a numbered, immutable SQL migration (`V1__init.sql`, `V2__add_index.sql`) checked into the repo and applied automatically on deploy, in order, exactly once, tracked in a `flyway_schema_history` table.

**Production-safe rules:**
- **Backward-compatible, expand-then-contract:** add a nullable column, backfill, switch code, *then* drop the old column in a later release — so the app and schema are compatible during the rollout.
- **Avoid long locks:** adding an index on a huge table uses `CREATE INDEX CONCURRENTLY` in Postgres to avoid blocking writes.
- Never hand-edit production schema; every change goes through a reviewed migration so environments stay identical and changes are auditable (important in banking).

### Security

### 41. JWT flow: login → token → authenticated request. What's in the token? Where stored?
**Flow:**
```
1. POST /login {user,pass} → server verifies (BCrypt) → issues signed JWT
2. Client stores token, sends it on each request: Authorization: Bearer <jwt>
3. JWT filter validates signature + expiry → builds Authentication → SecurityContext
4. Request proceeds as an authenticated principal; no server session needed
```
**What's IN the token:** a header (alg), a payload of **claims** — `sub` (user id), `roles`, `iat`, `exp`, maybe `jti` (token id) — and a **signature**. The signature (HMAC with a secret, or RSA) is what makes it tamper-proof: the server recomputes it to trust the claims. **Never put secrets in the payload** — it's only base64, not encrypted; anyone can read it.

**Storage trade-offs:**
- **localStorage:** easy, but readable by JavaScript → vulnerable to **XSS** token theft.
- **httpOnly cookie:** not readable by JS (XSS-safe for the token) but introduces **CSRF** risk → needs SameSite/CSRF token.
- The pragmatic stance: httpOnly, Secure, SameSite cookie for browser apps; bearer header for service-to-service/mobile.

### 42. How do you revoke a JWT before expiry?
The hard truth: **a stateless JWT can't be "un-issued"** — that's the trade-off for not hitting a session store each request. Options:
- **Short-lived access token + refresh token:** access token expires in minutes; to revoke, you stop honoring the refresh token. Damage window = access-token lifetime.
- **Blocklist (denylist):** store revoked `jti`s in Redis with TTL = remaining token life; the filter checks the blocklist. This reintroduces a lookup but only for revocation.
- **Token version / "tokens-valid-after" timestamp** per user: bump it to invalidate all existing tokens (logout-everywhere).

State your actual implementation; the standard is **short access token + refresh + a small Redis blocklist** for explicit logout.

### 43. Spring Security filter chain order; where does your JWT filter sit?
The chain is an ordered list of servlet filters; each request passes through them before reaching the controller. Rough order of relevant filters:

```
SecurityContextPersistenceFilter
   → (your JwtAuthenticationFilter)        ← sits BEFORE UsernamePasswordAuthenticationFilter
   → UsernamePasswordAuthenticationFilter  (form login; unused in pure JWT API)
   → ExceptionTranslationFilter            (turns auth errors into 401/403)
   → FilterSecurityInterceptor / AuthorizationFilter (the actual authorize decision)
```

**My JWT filter sits early** (registered before `UsernamePasswordAuthenticationFilter`) because it must **read the bearer token and populate the `SecurityContext` before** the authorization filter runs — otherwise the request would be treated as anonymous and rejected. Its job: parse token → validate → set `Authentication`. Authorization (role checks) happens later in the chain using what the JWT filter set.

### 44. Why BCrypt not SHA-256? Work factor? Salt?
**SHA-256 is the wrong tool for passwords because it's *fast*** — an attacker with a leaked DB can try billions of guesses per second on a GPU. Password hashing must be **deliberately slow**.

- **BCrypt** is an *adaptive* hash designed for passwords: it's slow and tunable.
- **Work factor (cost):** the number of internal iterations is `2^cost`. Higher cost = slower = harder to brute-force. You raise it over time as hardware gets faster (e.g. cost 10 → 12). 
- **Salt:** a random value mixed into each hash so identical passwords produce different hashes. This defeats **rainbow tables** and makes precomputation useless. BCrypt **generates and embeds the salt in the output string**, so you don't manage it separately.

Modern alternatives: Argon2id (also memory-hard, resists GPU/ASIC better) — worth a mention.

### 45. How does RBAC work? Where is the role checked? What stops a CUSTOMER hitting an ADMIN endpoint?
Roles are claims in the JWT (`roles: [CUSTOMER]`), loaded into the `Authentication` as authorities by the JWT filter. Enforcement options:
- **URL-level:** in the security config — `.requestMatchers("/admin/**").hasRole("ADMIN")`. Coarse, central.
- **Method-level:** `@PreAuthorize("hasRole('ADMIN')")` on the service/controller method. Fine-grained, lives next to the code.

I use both: URL rules for broad zones, `@PreAuthorize` for sensitive operations. **What stops a CUSTOMER calling an ADMIN endpoint directly:** the authorization filter checks the authenticated principal's authorities against the rule *server-side*, before the method runs — it doesn't matter that the client hid the button; the request itself is rejected with **403 Forbidden**. Also important: check **ownership**, not just role (a CUSTOMER shouldn't read *another* customer's account even though both are CUSTOMERs) — that's an `@PreAuthorize` with an ownership predicate or a service-level check.

### 46. How does your rate limiter work? Token bucket vs sliding window? State where? Status at limit?
**Token bucket** (what I used). Each user has a bucket that holds N tokens and refills at a fixed rate. Each request consumes a token; if the bucket is empty, reject. It naturally allows **bursts** up to the bucket size while bounding the long-run rate — good for APIs.

```
bucket: capacity=10, refill=1 token/sec
request → tokens>0 ? consume, allow : reject(429)
```

- **Token bucket** allows bursts; **sliding window** gives smoother, more precise rate limits over a moving time window (no fixed-window edge bursts), at slightly more state/computation.
- **State storage:** per-user counters in **Redis** (so the limit holds across multiple app instances) — Redis is single-threaded so increments are atomic; I use `INCR`+`EXPIRE` or a Lua script for atomic check-and-decrement.
- **At the limit:** return **HTTP 429 Too Many Requests** with a `Retry-After` header and `X-RateLimit-Remaining`/`X-RateLimit-Reset` headers so the client can back off.

### 47. OWASP top issues for your API — SQLi, broken auth, mass assignment?
- **Injection (SQLi):** I use parameterized queries / JPA bindings — never string concatenation — so user input is always data, never SQL. ORMs bind by default.
- **Broken authentication:** strong password hashing (BCrypt), short-lived JWTs, secure token storage, lockout/rate-limiting on login, no secrets in tokens.
- **Broken access control:** server-side authorization on every endpoint + ownership checks (not just role) — the #1 real-world API bug.
- **Mass assignment:** I accept **DTOs with only the fields a client may set**, never bind requests straight to entities — so a client can't sneak `role=ADMIN` or `balance=999` into the payload.
- Plus: validation on all input, HTTPS everywhere, no sensitive data in logs, dependency scanning, and proper error handling that doesn't leak stack traces.

### 48. API is stateless — why is CSRF disabled, and when would that be wrong?
**CSRF attacks rely on the browser *automatically* attaching credentials** (cookies) to a forged cross-site request. My API is **stateless and uses a bearer token in the `Authorization` header**, which the browser does **not** attach automatically — an attacker's site can't set that header due to CORS. No ambient credential → no CSRF vector → CSRF protection adds nothing, so it's disabled.

**When that's wrong:** if you authenticate via **cookies** (including httpOnly session/JWT cookies), the browser *does* send them automatically, so CSRF is back in play and you **must** re-enable CSRF protection (SameSite cookies + CSRF tokens). So the rule is: *CSRF off only when you're certain auth is via a non-automatic header, not cookies.*

### Kafka, Redis, observability

### 49. Why Kafka here at all? Couldn't you call the notification code directly?
You *could* call it directly — and at this scale that would work. But Kafka buys real properties:
- **Decoupling:** the transfer path doesn't depend on the notification service being up or fast. The transfer commits, emits an event, and returns — notifications happen async.
- **Resilience/retries:** if the notification consumer is down, events sit durably in the topic and are processed when it recovers — a direct call would just fail or block.
- **Audit immutability:** the event log is an append-only record of what happened, useful for audit/replay.
- **Fan-out:** multiple consumers (notifications, analytics, cache invalidation) can react to one event independently.

**Be honest:** "At a single-service scale this is partly to learn production event-driven patterns. The decoupling and durability are the genuine wins; I wouldn't add Kafka to a true single-consumer toy, but I wanted to build the pattern correctly." That honesty scores better than over-justifying.

### 50. Notification consumer down for an hour — what happens? Could a user get two notifications?
- **While down:** producers keep writing to the topic; messages are **retained durably** (by retention config, e.g. 7 days). Nothing is lost. The consumer group's **committed offset** stays put.
- **On recovery:** the consumer resumes **from its last committed offset** and processes the backlog in order. The user gets a burst of delayed notifications.
- **Could a user get two?** Yes — Kafka is **at-least-once** by default. If the consumer processed a message but crashed *before committing the offset*, on restart it reprocesses it → duplicate. 
- **Fix:** **consumer idempotency** — dedupe on a key (event id / transfer id). Before sending a notification, check "have I already handled event X?" (e.g. a processed-ids set in Redis/DB). At-least-once delivery + idempotent consumer = effectively exactly-once *processing*, which is the realistic target.

### 51. Partition key? Why does per-account ordering matter for audit logs?
**Partition key = account id.** Kafka only guarantees ordering **within a partition**, and all messages with the same key go to the same partition. So keying by account id means **all events for one account are strictly ordered**.

**Why it matters for audit:** for one account, the sequence "debit ₹500 → credit ₹200 → debit ₹100" must be replayed in that exact order to reconstruct correct state and a sensible audit trail. If those landed on different partitions they could be consumed out of order. Cross-account ordering doesn't matter, so partitioning by account also gives **parallelism** (different accounts process concurrently) while preserving the ordering that counts.

### 52. What's a DLQ and when does a message land in yours?
A **Dead Letter Queue** is a separate topic where messages go after they **fail processing repeatedly**. Flow: consumer tries to process → fails → retry (often via a retry topic with backoff) → after N attempts, publish to the DLQ instead of blocking the partition forever.

**When a message lands there:** a **poison message** — malformed payload, a referenced entity that doesn't exist, a deserialization error, or a persistent downstream failure. Without a DLQ, one bad message stuck at the head of a partition blocks every message behind it (head-of-line blocking). The DLQ lets the main flow continue while you inspect, fix, and replay the dead messages.

### 53. A balance changes — walk cache invalidation. Race window? Fix?
**Cache-aside invalidation:** on a balance change I write to the DB, then **delete the cache key** (not update it). Next read misses, loads fresh from DB, repopulates.

**The race window:**
```
T1 (writer): commit DB (balance=200)
T2 (reader): cache miss → reads OLD DB? no — reads NEW=200 → about to set cache
T1 (writer): DELETE cache key
T2 (reader): SET cache = 200   ← but if T2 read happened BEFORE T1 commit,
                                  it writes a STALE value AFTER the delete
```
The classic dangerous interleaving: a reader reads the **old** value, then the writer commits + deletes, then the slow reader **sets the stale value back** → cache now holds stale data until TTL.

**How bad / fixes:**
- **Delete *after* commit** (not before) so you never cache a pre-commit value — I do this.
- **Short TTL** as a safety net so any stale value self-heals quickly.
- **Delete-after-write + small delay double-delete**, or **versioned keys** (key includes a version that bumps on write, so stale writes target a dead key).
- For strong needs, **transactional outbox → invalidate** or read-through with locking.
The pragmatic combo: delete-after-commit + short TTL.

### 54. Why cache-aside not write-through? TTL choice?
- **Cache-aside:** app manages the cache — read: check cache, miss → load DB → populate; write: update DB, invalidate cache. Simple, resilient (cache down ≠ writes fail), and only caches what's actually read.
- **Write-through:** every write goes through the cache to the DB synchronously. Keeps cache always warm but adds write latency and caches data that may never be read.

I chose **cache-aside** because reads dominate for balances, I want writes to stay simple and not depend on the cache, and I don't want to cache cold data. **TTL:** a short-ish TTL (e.g. 30–60s) — long enough to absorb read bursts, short enough that any missed invalidation self-corrects quickly. The TTL is a *correctness safety net*, not the primary invalidation mechanism.

### 55. Cache stampede — what is it, mitigation?
**Stampede (a.k.a. dogpile):** a popular key expires (or the cache restarts) and **many concurrent requests miss simultaneously**, all hammering the DB to recompute the same value at once — a thundering herd that can overwhelm the database.

**Mitigations:**
- **Locking / single-flight:** the first miss acquires a lock and recomputes; others wait for the result instead of all hitting the DB.
- **Early/probabilistic recomputation:** refresh the value *before* it expires (jittered) so it rarely expires under load.
- **Stale-while-revalidate:** serve the old value while one request refreshes in the background.
- **Jittered TTLs:** add randomness so many keys don't expire at the same instant (also mitigates *avalanche*).

### 56. p95 180ms→70ms — how measured? What load? Why p95 not average?
> "I measured it under **load testing** — I ran [e.g. JMeter/k6/Gatling] against the endpoint at a sustained request rate, and read the latency percentiles from the load tool and from my metrics (Micrometer → Prometheus → Grafana). The 180ms→70ms improvement came after [adding the index + caching hot reads]. The load was [N concurrent users / R req/s] against the transaction-history/balance endpoint."

**Why p95 not average:** averages **hide tail latency**. If 95% of requests are 50ms but 5% are 3s, the average looks fine (~200ms) but 1-in-20 users has a terrible experience. p95/p99 describe what your *slowest real users* feel, which is what actually drives complaints and timeouts. "Averages lie because latency distributions are long-tailed." Always quote a percentile + the load it was measured under.

### 57. What's on your Grafana dashboard? Which metric pages you at 3am, at what threshold?
**Dashboard (RED method for the service):**
- **Rate** — requests/sec per endpoint.
- **Errors** — error rate / 5xx %.
- **Duration** — p50/p95/p99 latency.
- Plus resources: JVM heap & GC pauses, DB connection-pool usage, Kafka **consumer lag**, cache hit ratio, CPU/memory.

**What pages me at 3am:** the **error rate** (e.g. 5xx > 5% for 5 minutes) and **p99 latency breaching SLO** (e.g. p99 > 1s sustained) — these mean users are actively impacted. Also **Kafka consumer lag growing unbounded** (notifications silently falling behind) and **DB connection pool exhausted**. The threshold philosophy: alert on **symptoms users feel** (errors, latency), page only when it's sustained (avoid flapping), and make every alert actionable.

### Testing & deployment

### 58. Unit vs integration test? Why Testcontainers over H2?
- **Unit tests:** business logic in isolation — service methods with mocked repositories (Mockito). Fast, no Spring context. E.g. "transfer rejects when balance insufficient."
- **Integration tests:** the real wiring — controller → service → repository → **real PostgreSQL**, JPA mappings, transactions, SQL. E.g. the actual `FOR UPDATE` locking behaviour.

**Why Testcontainers (real Postgres in Docker) over H2:** **H2 is not PostgreSQL.** It differs in SQL dialect, data types, and crucially **locking and concurrency semantics**. A test that passes on H2 can lie about production behaviour. Concrete example: `SELECT … FOR UPDATE` row-locking and Postgres-specific functions (`generate_series`, JSONB) behave differently or aren't supported on H2 — so my **pessimistic-lock / double-spend tests would be meaningless on H2**. Testcontainers spins up the *real* database, so integration tests exercise real behaviour. Cost: slower startup — mitigated by reusing the container across the suite.

### 59. How do you test the double-spend scenario?
Deterministically force concurrency and assert exactly one transfer wins:

```java
@Test
void concurrentTransfers_onlyOneSucceeds() {
  // account X balance = 1000
  var pool = Executors.newFixedThreadPool(2);
  var latch = new CountDownLatch(1);           // release both at once
  Callable<Result> a = () -> { latch.await(); return transfer(X, Y, 800); };
  Callable<Result> b = () -> { latch.await(); return transfer(X, Z, 700); };
  var fa = pool.submit(a); var fb = pool.submit(b);
  latch.countDown();                            // fire simultaneously
  // exactly one succeeds, one fails with InsufficientFunds
  assertThat(successes(fa, fb)).isEqualTo(1);
  // and final balance is consistent (never negative)
  assertThat(balanceOf(X)).isGreaterThanOrEqualTo(0);
}
```

Structure: real DB (Testcontainers), two threads released by a `CountDownLatch` to maximise overlap, assert that **exactly one** succeeds and the **balance invariant** (never negative, debits=credits) holds. Run it many times to shake out races.

### 60. Walk through your GitHub Actions pipeline. Where do secrets live? What stops a broken build reaching EC2?
**Stages:**
```
on: push/PR
1. checkout
2. set up JDK 17 + cache Maven/Gradle deps
3. build + run unit tests        ← fails here = pipeline stops
4. run integration tests (Testcontainers)
5. static analysis / coverage gate
6. build Docker image (multi-stage)
7. push image to registry (ECR/Docker Hub)
8. deploy to EC2  ← only runs on main, only if all above passed
```
**Secrets:** in **GitHub Actions encrypted secrets** (repo/environment level), injected as env vars at runtime — never committed, masked in logs. For AWS I prefer **OIDC** (short-lived federated credentials) over long-lived access keys.

**What stops a broken build reaching EC2:** the deploy job **depends on** the test/build jobs (`needs:`) and only runs on the `main` branch after they pass. A failing unit or integration test fails the pipeline and the deploy step never executes — the broken artifact is never produced or pushed. Branch protection (PR + green CI required to merge) is the upstream gate.

### 61. Multi-stage Dockerfile — why? Image size before/after?
**Multi-stage** separates the *build* environment from the *runtime* environment:

```dockerfile
# Stage 1: build (has JDK, Maven, source)
FROM maven:3.9-eclipse-temurin-17 AS build
WORKDIR /app
COPY pom.xml . 
RUN mvn dependency:go-offline      # cached layer
COPY src ./src
RUN mvn package -DskipTests

# Stage 2: runtime (only JRE + the jar)
FROM eclipse-temurin:17-jre
COPY --from=build /app/target/app.jar app.jar
ENTRYPOINT ["java","-jar","/app.jar"]
```

**Why:** the final image contains **only the JRE + the jar**, not the JDK, Maven, or source code — smaller, fewer packages = smaller attack surface, faster pulls. **Before/after:** a single-stage image with full JDK + Maven can be ~600–800MB+; multi-stage with a JRE base drops it to ~200MB (or far less with `jlink`/distroless/Alpine). The `COPY pom.xml` then `dependency:go-offline` *before* copying source is a layer-caching trick so dependency download is cached unless `pom.xml` changes.

### 62. Your EC2 box dies. What's lost? Recovery time? What would you add?
**Honest answer:** on a single EC2 with the DB/app on it, if the box dies I lose the running app and anything not persisted off-box — and recovery is **manual**: launch a new instance, install, redeploy, restore data. That could be tens of minutes to hours, and it's a single point of failure.

**What I'd add (shows maturity):**
- **Managed DB (RDS, multi-AZ)** so data isn't on the app box and survives instance loss.
- **Infrastructure as Code (Terraform)** + a baked **AMI** so a replacement is reproducible in minutes.
- **Auto Scaling Group behind an ALB** across AZs so a dead instance is automatically replaced and traffic reroutes — no manual step.
- **Off-site backups** (automated RDS snapshots, S3).
The point: I know the current setup's limits and the concrete path to resilience.

### 63. Zero-downtime deployment on a single EC2?
Even on one box you can avoid downtime:
- **Run two app instances on different ports + a reverse proxy (Nginx)** doing blue-green: start the new version on the idle port, health-check it, then flip Nginx upstream to it, then stop the old one. No request hits a dead process.
- Or **rolling with a load balancer** if you add an ALB + a second instance.
- **Graceful shutdown:** let in-flight requests drain (Spring Boot graceful shutdown) before stopping the old process, and use **health checks/readiness** so traffic only goes to a ready instance.
- DB changes must be **backward-compatible** (expand/contract) so old and new versions run simultaneously during the flip.
The cleanest real answer: move to an ALB + ASG; on a literal single box, blue-green behind local Nginx.

## 3. Video Streaming Platform deep-dive

> Same honesty rule as NeoBank: describe what you actually built. The #1 trap here is bluffing transcoding — answer #66 carefully.

### 64. Why microservices for this project? Services and boundaries?
Streaming has parts with **very different scaling and failure profiles**, which is the legitimate reason to separate them:
- **Upload service** — accepts uploads, stores to S3, writes metadata. Bursty, IO-heavy.
- **Processing service** — picks up uploaded files and processes them (validation/transcoding/thumbnailing). CPU-heavy, can be slow, must scale independently.
- **Catalog/metadata service** — serves video metadata, search, listings. Read-heavy.
- **Streaming/playback service** — issues playback URLs / serves manifests. High request rate.
- (Plus **user/auth**.)

**Boundaries** are drawn so each can **scale and fail independently**: processing can be slow or crash without blocking uploads; playback read traffic doesn't compete with upload write traffic. They communicate via Kafka events. *Be honest about whether you actually deployed them separately or built it modularly* — the reasoning about boundaries is what's being tested.

### 65. Walk an upload: client → S3 → processing → streamable. Where's Kafka?
```
1. Client requests upload → Upload service returns a presigned S3 PUT URL
2. Client uploads file DIRECTLY to S3 (bypasses app servers → no proxy bottleneck)
3. S3 upload completes → Upload service writes metadata (status=UPLOADED)
   and PUBLISHES "video.uploaded" {videoId, s3Key} to Kafka
4. Processing service CONSUMES "video.uploaded" → downloads/streams from S3,
   processes, writes outputs back to S3
5. Processing PUBLISHES "video.processed" {videoId, status=READY, renditions}
6. Catalog service CONSUMES it → marks video available; playback can now serve it
```
**Kafka sits between upload and processing** (and between processing and catalog) as the async, durable hand-off. The win: the user's upload returns immediately; heavy processing happens out-of-band; if processing is down, the `video.uploaded` events wait in the topic.

### 66. Did you implement transcoding? To what formats?
**Answer with precision — do not bluff.** Two honest paths:

- **If you used a tool:** "Yes — the processing service shells out to **FFmpeg**. I transcode the source into multiple **renditions** (e.g. 1080p/720p/480p) and segment them into **HLS** (`.m3u8` manifest + `.ts`/fMP4 segments) so the client can adapt bitrate. I did *not* write a codec — I orchestrate FFmpeg."

- **If you did NOT transcode:** say exactly what the processing step *does*: "I didn't implement real transcoding. The processing step **validates** the file (format/duration/size), generates a **thumbnail**, extracts **metadata**, and marks it ready. Streaming serves the original file via presigned URLs / range requests. I know true adaptive streaming needs FFmpeg-based transcoding to HLS/DASH, and I can describe that pipeline, but I'm honest that I built the orchestration, not the transcoding."

Interviewers respect "here's exactly what I built" far more than a vague "yes we transcoded" that collapses on follow-up.

### 67. How does streaming reach the user — presigned URLs, CDN, range requests, HLS?
The layered options, and what *you* built:
- **Presigned S3 URLs:** the playback service issues a short-lived signed URL; the client fetches bytes directly from S3. Simple, offloads bandwidth from your servers. (Most likely what you built.)
- **HTTP range requests:** the player requests byte ranges (`Range: bytes=0-…`) so it can seek and stream progressively without downloading the whole file. S3 supports this natively.
- **HLS:** the server returns an `.m3u8` manifest pointing at small segments at multiple bitrates; the player downloads segments and **adapts bitrate** to bandwidth. Needs the transcoding from #66.
- **CDN (CloudFront):** put a CDN in front of S3 so segments are cached at edge locations near users — lower latency, less origin load, essential at scale.

Say plainly: "I built [presigned URLs + range requests]; HLS+CDN is the production-scale extension I can describe."

### 68. Why MySQL AND MongoDB? What lives where? Consistency issues?
- **MySQL (relational):** structured, relational data needing integrity and transactions — **users, accounts, subscriptions, relationships**. Things with clear schemas and foreign keys.
- **MongoDB (document):** flexible, nested, evolving **video metadata** — tags, descriptions, encoding details, per-video attributes that vary and don't need cross-entity transactions. Document model fits "one video = one document" reads well.

**Consistency issues from the split:** there's **no cross-database transaction** — if a write must touch both (create user-owned video record in MySQL *and* metadata doc in Mongo), you can't make it atomic. You get **dual-write** problems: one succeeds, one fails → inconsistency. You handle it with eventual consistency (events/outbox, retries, reconciliation) and by designing so each store owns a clear slice that rarely needs to be written together.

### 69. What does Redis cache here, and hit rate?
Redis caches **hot, read-heavy, expensive-to-recompute** data:
- Video **metadata** for popular/trending videos (avoids hitting Mongo on every view).
- **Listings / homepage / trending** results.
- Maybe **session/auth** data and **view counters**.

**Hit rate:** be honest with a measured or estimated figure — "for hot metadata the hit rate was high, around [X]%, because access is heavily skewed (a small set of popular videos gets most views — a power-law distribution), which is exactly the case where caching pays off." If you didn't measure it, say so and explain *why* you'd expect a high hit rate (skewed access).

### 70. Processing crashing — what does the user experience? Prove "uploads stay available."
Because upload and processing are **decoupled via Kafka**, the user's **upload still succeeds** — the file is in S3 and the metadata says `UPLOADED`/`PROCESSING`. What the user *doesn't* get is the video becoming **playable** until processing recovers. The events sit durably in the topic; when the processing service comes back, it drains the backlog and the videos transition to `READY`.

**Proof it works:** the upload path never calls the processing service synchronously — it only writes to S3 + DB and emits an event. There's no code path where a processing crash can fail an upload. The user sees "your video is uploaded and processing," not an error. That's the bullet, demonstrated by the architecture rather than asserted.

### 71. What breaks first at 10x traffic? What would you fix?
Reason about the **bottleneck order**:
1. **Processing throughput** likely saturates first — it's CPU-heavy and slow; consumer lag grows. Fix: scale processing consumers horizontally (more partitions + more consumer instances), offload to a worker fleet / batch jobs.
2. **Database read load** (Mongo/MySQL) on metadata/listing. Fix: more aggressive Redis caching, read replicas, CDN for content.
3. **Origin bandwidth** if not behind a CDN. Fix: CloudFront so S3 isn't serving every byte.
4. **Single points** (one Redis, one DB primary). Fix: clustering/replication.
Lead with "I'd find the actual bottleneck with metrics, but my hypothesis is processing throughput first because it's the slowest, most resource-intensive stage."

### 72. What did ELK give you that grepping logs didn't? Debug one bug with Kibana.
**ELK (Elasticsearch + Logstash + Kibana)** centralises logs from **all services into one searchable, structured place.** Grepping fails across microservices because logs are scattered across many hosts/containers and you can't correlate a single request across services.

What ELK adds: **centralised aggregation, full-text + structured search, time-range filtering, dashboards, and correlation by a request/trace id** across services.

**Walkthrough:** "A user reported an upload that never became playable. In Kibana I searched the `videoId` (or correlation id) across all services in the relevant time window. I saw the `video.uploaded` event logged by the upload service, but **no corresponding `video.processed`** from the processing service — and a stack trace in processing showing [an FFmpeg/parse error]. Without ELK I'd have had to SSH into each box and grep separate files and manually line up timestamps; with one correlated query I found the failing stage and the exception in seconds."

## 4. Core Java

### Language & OOP

### 73. `==` vs `equals()`. The equals/hashCode contract. What breaks in a HashMap?
- **`==`** compares **references** for objects (do these two variables point to the same object?) and **values** for primitives.
- **`equals()`** compares **logical equality** as defined by the class. Default `Object.equals` is just `==`; you override it for value semantics (two `Money(100,"INR")` are equal).

**The contract** (must hold when you override `equals`):
1. If `a.equals(b)` is true, then `a.hashCode() == b.hashCode()` **must** be true.
2. Consistent: equal objects always return equal hashCodes.
3. (Unequal objects *may* share a hashCode — collisions are allowed.)
4. `equals` must be reflexive, symmetric, transitive, consistent.

**What breaks in a HashMap if you violate it:** a HashMap finds an entry by (a) hashing the key to a bucket, then (b) `equals` within the bucket. If you override `equals` but **not** `hashCode`, two "equal" keys can hash to **different buckets** — so `map.get(key)` lands in the wrong bucket and returns `null` even though the key is "in" the map. You can `put` a key and never find it again. That's why you **always override both together**.

### 74. Why are Strings immutable? String pool? String vs StringBuilder vs StringBuffer
**Why immutable:**
- **Security** — Strings hold sensitive args (file paths, URLs, credentials); immutability stops them being changed after a security check (TOCTOU).
- **Thread safety** — immutable objects are inherently safe to share without locks.
- **Caching/interning** — the string pool can safely share one instance for equal literals.
- **Hashcode caching** — a String caches its hashcode (safe because it never changes), making it a great HashMap key.

**String pool:** a special area where string **literals** are interned — `"a"` and another `"a"` literal point to the **same** object. `new String("a")` forces a *new* heap object (not pooled) unless you `.intern()` it. This saves memory for the many duplicate literals in a program.

**The three:**
| Type | Mutable? | Thread-safe? | Use |
|---|---|---|---|
| `String` | No | Yes (immutable) | constants, keys, anything shared |
| `StringBuilder` | Yes | No | building strings in one thread (the common case) |
| `StringBuffer` | Yes | Yes (synchronized) | legacy; rarely needed — sync overhead |

Concatenating in a loop with `+` creates a new String each iteration (O(n²)); use `StringBuilder` (O(n)).

### 75. Abstract class vs interface (post-Java-8). When each?
| | Abstract class | Interface |
|---|---|---|
| Inheritance | single (extends one) | multiple (implements many) |
| State | can have instance fields | only constants (+ since Java 8, default/static methods; Java 9 private methods) |
| Constructor | yes | no |
| Purpose | shared base + partial implementation ("is-a") | capability/contract ("can-do") |

**When abstract class:** you have **shared state and behaviour** across closely related types and want a common base (e.g. `AbstractAccount` with shared fields + template methods).
**When interface:** you're defining a **capability** that unrelated types can have, or you need **multiple inheritance of type** (e.g. `Comparable`, `InterestStrategy`). Default methods let interfaces evolve without breaking implementers. Modern guidance: **prefer interfaces** for flexibility; use an abstract class only when shared state/implementation truly belongs in a base.

### 76. Checked vs unchecked exceptions. Philosophy. try-with-resources / AutoCloseable
- **Checked** (extends `Exception`): the compiler forces you to handle or declare them. For **recoverable, expected** conditions outside your control (file missing, network failure).
- **Unchecked** (extends `RuntimeException`): not enforced. For **programming errors** (NPE, illegal argument, illegal state) you generally can't recover from at runtime.

**My philosophy (NeoBank):** use **unchecked, domain-specific exceptions** (`InsufficientFundsException`, `AccountNotFoundException`) thrown from the service, caught centrally by `@RestControllerAdvice` and mapped to HTTP statuses. This keeps method signatures clean and centralises error→response translation. I avoid checked exceptions for business rules because they pollute every signature up the stack. (Also note: Spring rolls back on **unchecked** by default, not checked — see Q115.)

**try-with-resources:** any resource implementing **`AutoCloseable`** is auto-closed at the end of the block (in reverse order), even on exception — no leaked connections/streams, no verbose `finally`:
```java
try (var conn = dataSource.getConnection();
     var ps = conn.prepareStatement(sql)) {
    ...
} // conn.close() and ps.close() called automatically
```

### 77. final / finally / finalize. Override a static method? Method hiding vs overriding
- **`final`** — a modifier: `final` variable (can't reassign), `final` method (can't override), `final` class (can't extend).
- **`finally`** — a block after try/catch that **always runs** (cleanup), except `System.exit` / JVM kill.
- **`finalize()`** — a (deprecated, removed) `Object` method the GC *might* call before reclaiming an object. Unreliable, don't use it; use try-with-resources / `Cleaner` instead.

**Can you override a static method? No.** Statics belong to the **class**, not instances, so they're **hidden**, not overridden. If a subclass declares a static method with the same signature, that's **method hiding**:
- **Overriding** (instance methods): resolved at **runtime** by the object's actual type (polymorphism).
- **Hiding** (static methods): resolved at **compile time** by the **reference type**.
```java
Parent p = new Child();
p.staticMethod();   // calls Parent's — hiding, uses reference type
p.instanceMethod(); // calls Child's — overriding, uses object type
```

### 78. Composition vs inheritance — example where you chose composition
**Inheritance ("is-a")** couples you tightly to a base class and exposes its internals; **composition ("has-a")** assembles behaviour from parts you hold as fields. **"Favor composition over inheritance"** because it's more flexible, avoids fragile-base-class problems, and enables runtime swapping.

**Example from my code:** the `TransferService` **has-a** `InterestStrategy` / `LedgerRepository` / `NotificationPublisher` (composition via constructor injection) rather than *extending* some base service. This lets me swap a strategy, mock a dependency in tests, and change behaviour without touching a class hierarchy. Strategy pattern itself is composition: the context **holds** a strategy rather than subclassing per behaviour.

### 79. How do you make a class immutable? Why does it matter for concurrency?
**Recipe:**
1. `final` class (can't be subclassed to add mutability).
2. All fields `private final`.
3. No setters; set everything in the constructor.
4. **Defensive copies** of mutable inputs/outputs (don't store or return the caller's mutable array/collection/date directly).
5. Don't leak `this` during construction.

```java
public final class Money {
    private final BigDecimal amount;
    private final String currency;
    public Money(BigDecimal a, String c){ this.amount=a; this.currency=c; }
    // getters only
}
```
(Or use a **record** — immutable by design.)

**Why it matters for concurrency:** an immutable object **can't change state**, so it's **inherently thread-safe** — multiple threads can share it with **no locks, no visibility issues, no race conditions**. There's nothing to corrupt. This is why `String`, `BigDecimal`, and value objects are safe to share freely.

### 80. Pass-by-value in Java — what's copied when you pass an object?
**Java is always pass-by-value.** For objects, the **value that's copied is the reference** (the pointer), not the object.

So inside the method you have a *copy of the reference* pointing at the *same object*:
- **Mutating** the object through it **is** visible to the caller (`list.add(x)` affects the caller's list).
- **Reassigning** the parameter (`list = new ArrayList<>()`) only changes the local copy — the caller's reference is unaffected.

```java
void f(StringBuilder sb){ sb.append("x");      // visible to caller
                          sb = new StringBuilder("y"); } // NOT visible
```
This is the #1 confusion: "Java passes object references by value." It is *not* pass-by-reference (you can't swap the caller's two variables inside a method).

### 81. Records? Sealed classes? `var` — when and when not?
- **Records** (Java 16): concise **immutable data carriers** — `record Point(int x, int y){}` auto-generates constructor, accessors, `equals`/`hashCode`/`toString`. Use for DTOs, value objects, multiple-return tuples. Can't extend classes; can implement interfaces; can add validation in a compact constructor.
- **Sealed classes** (Java 17): restrict *who* can extend/implement — `sealed interface Shape permits Circle, Square`. Gives you a **closed, exhaustive** type hierarchy, which pairs with pattern-matching `switch` (no `default` needed, compiler checks all cases). Great for modelling a fixed set of variants (e.g. event types, result types).
- **`var`** (Java 10): local-variable type inference. **Use it** when the type is obvious from the right side (`var users = new ArrayList<User>()`, `var entry : map.entrySet()`). **Avoid it** when it hurts readability — when the RHS doesn't reveal the type (`var x = service.process();`), for `var` on numeric literals where the type matters, or in public-ish code where explicitness aids the reader. It's local-only — no fields, params, or return types.

### 82. Generics: type erasure? `<? extends>` vs `<? super>` (PECS)
**Type erasure:** generics are a **compile-time** feature. The compiler checks types, then **erases** them — `List<String>` and `List<Integer>` are both just `List` at runtime. Consequences: you can't do `new T[]`, can't `instanceof List<String>`, can't have two methods differing only by generic type (same erasure), and generics give no runtime type info (hence `Class<T>` tokens).

**PECS — "Producer Extends, Consumer Super":**
- `List<? extends Number>` — a **producer** you read *from*. You can read elements as `Number`, but **can't add** (you don't know the exact subtype). Use when the collection *gives you* values.
- `List<? super Integer>` — a **consumer** you write *to*. You can **add** `Integer`s, but reading gives only `Object`. Use when the collection *receives* values.
```java
void copy(List<? super T> dest, List<? extends T> src) // dest consumes, src produces
```
Mnemonic: if a structure **produces** T → `extends`; if it **consumes** T → `super`.

### Collections

### 83. HashMap internals: hashing, buckets, collisions, treeification, resize. Java 8 changes
**Structure:** an **array of buckets**. A key's `hashCode()` is spread (Java applies `h ^ (h >>> 16)` to mix high bits) and mapped to an index via `(n-1) & hash` (n is a power of two, so this is a fast modulo).

**Put:** compute index → if bucket empty, place node → else **collision**: walk the chain, use `equals` to find an existing key (replace) or append.

**Collisions:** stored as a **linked list** in the bucket. **Java 8 change:** when a single bucket's chain exceeds **8** nodes (and table size ≥ 64), it **treeifies** into a **red-black tree**, turning worst-case lookup in that bucket from O(n) to O(log n) — this hardens against hash-collision DoS. It untreeifies back to a list below 6.

**Resize:** when `size > capacity × loadFactor` (default **0.75**), capacity **doubles** and entries are **rehashed** into the bigger table. 0.75 balances space vs collision rate. Java 8 also made resizing preserve order within split buckets and fixed the infinite-loop-under-concurrency bug of Java 7 (but HashMap is still **not** thread-safe — use ConcurrentHashMap).

```
buckets[]:  [0]→null
            [1]→(k1,v1)→(k2,v2)         ← collision chain (list)
            [2]→ red-black tree         ← treeified after >8 in bucket
            ...
index = (capacity-1) & spread(key.hashCode())
```

### 84. ArrayList vs LinkedList — real trade-offs; why ArrayList usually wins
| Op | ArrayList | LinkedList |
|---|---|---|
| get(i) | **O(1)** | O(n) (walk nodes) |
| add(end) | amortized O(1) | O(1) |
| add/remove(middle) | O(n) (shift) | O(1) *if you already have the node*, but O(n) to reach it |
| memory | compact array | per-node object + 2 pointers (heavy) |

**Why ArrayList nearly always wins in practice:** **cache locality.** An ArrayList is a contiguous block, so iteration and access stream through CPU cache efficiently. A LinkedList scatters nodes across the heap → constant cache misses chasing pointers, plus per-node memory overhead. Even LinkedList's "O(1) insert" requires an O(n) traversal to find the position first, and you rarely hold the node. So unless you're doing lots of head insertions/deque ops (and even then, `ArrayDeque` beats `LinkedList`), ArrayList is the default.

### 85. HashMap vs ConcurrentHashMap vs Hashtable vs synchronizedMap. CHM in Java 8+?
- **HashMap** — not synchronized; fastest single-threaded; corrupts under concurrent writes.
- **Hashtable** — legacy; synchronizes **every method** on the whole map (one big lock) → slow; no nulls.
- **Collections.synchronizedMap(map)** — wraps a map with a single lock around each method; better than nothing but still one global lock, and you must manually synchronize during iteration.
- **ConcurrentHashMap** — built for concurrency; **no locking on reads**, fine-grained locking on writes; doesn't allow null keys/values.

**How CHM achieves concurrency in Java 8+:** it dropped Java 7's **segment** (lock-striping) design. Now it locks at the **individual bucket (bin) level**: reads are lock-free (volatile reads), and writes use **CAS** to place the first node in an empty bin, falling back to **`synchronized` on just that bin's head node** when there's contention/a chain. So different buckets can be written concurrently, and reads never block. Treeification applies as in HashMap. Result: high read/write concurrency without a global lock.

### 86. fail-fast vs fail-safe iterators. ConcurrentModificationException single-threaded?
- **Fail-fast** (ArrayList, HashMap): the iterator tracks a `modCount`; if the collection is structurally modified during iteration (except via the iterator's own `remove`), it throws **`ConcurrentModificationException`** immediately. It's a bug-detection mechanism, not a guarantee.
- **Fail-safe** (CopyOnWriteArrayList, ConcurrentHashMap): iterate over a snapshot / tolerate concurrent modification — no CME, but you may not see the latest changes.

**Single-threaded CME:** yes! The classic case — modifying a collection while iterating with a for-each (which uses an iterator):
```java
for (String s : list) {
    if (s.equals("x")) list.remove(s);   // CME, single thread
}
```
Fix: use `iterator.remove()`, or `list.removeIf(...)`, or collect-then-remove. The "Concurrent" in the exception name is misleading — it really means "concurrent modification relative to the iterator," which one thread can cause.

### 87. HashSet internals. TreeMap vs HashMap vs LinkedHashMap. LRU cache
- **HashSet** is a **HashMap** under the hood — elements are keys, values are a shared dummy `PRESENT` object. So it inherits O(1) average add/contains and no ordering.

| Map | Ordering | Complexity | Backed by |
|---|---|---|---|
| HashMap | none | O(1) avg | hash table |
| LinkedHashMap | **insertion** (or access) order | O(1) avg | hash table + doubly-linked list |
| TreeMap | **sorted** by key (Comparable/Comparator) | O(log n) | red-black tree |

**LRU cache two ways:**
- **LinkedHashMap trick:** access-order mode + override `removeEldestEntry`:
```java
new LinkedHashMap<K,V>(cap, 0.75f, true) {  // true = access order
    protected boolean removeEldestEntry(Map.Entry<K,V> e){ return size() > cap; }
};
```
On each access the entry moves to the end; when size exceeds capacity the eldest (least recently used) is evicted.
- **From scratch:** `HashMap<K, Node>` for O(1) lookup + a **doubly-linked list** for recency order. `get`: move node to head. `put`: add to head; if over capacity, remove tail. Both O(1).

### 88. Comparable vs Comparator. Inconsistent-with-equals comparator in TreeMap?
- **Comparable** — *natural ordering*, the class implements `compareTo` (one ordering, intrinsic). E.g. `String`, `Integer`.
- **Comparator** — an *external* ordering object; lets you sort the same type many ways without changing it (`Comparator.comparing(User::age).thenComparing(User::name)`).

**Inconsistent with equals in a TreeMap:** `TreeMap` (and `TreeSet`) determine equality using **`compareTo`/`compare` returning 0**, *not* `equals`. So if your comparator says two distinct objects are "equal" (returns 0) but `equals` says they differ, the TreeMap treats them as the **same key** — a `put` of the "second" one **overwrites** the first, and `containsKey` may behave surprisingly. This violates the `SortedMap` contract ("consistent with equals" is strongly recommended). Concretely: comparing users by name only would collapse two different users named "Sam" into one entry.

### 89. PriorityQueue internals. Iterating in sorted order?
**PriorityQueue is a binary heap** (a min-heap by default) stored in an **array**. The smallest element (by natural order or comparator) is always at the root → `peek()` is O(1); `offer`/`poll` are O(log n) (sift up/down). It's **not** a fully sorted structure — only the head ordering is guaranteed.

**Iterating it in sorted order — no, it doesn't work.** The `iterator()` traverses the **underlying array in heap order**, which is *not* sorted (only the heap invariant holds: parent ≤ children). To get elements in sorted order you must **repeatedly `poll()`** (which destroys the queue) or copy and sort. A common gotcha: printing a PriorityQueue shows heap-array order, not sorted order.

### Streams & functional

### 90. map vs flatMap. Intermediate vs terminal. Lazy evaluation
- **`map`** transforms each element 1→1: `Stream<T>` → `Stream<R>`.
- **`flatMap`** transforms each element into a **stream** and **flattens** them 1→many into one stream: `Stream<List<T>>` → `Stream<T>`. Use it to flatten nested structures (`orders.flatMap(o -> o.items().stream())`).

```
map:     [a,b]      → [f(a), f(b)]
flatMap: [[1,2],[3]] → [1,2,3]
```

- **Intermediate operations** (`map`, `filter`, `sorted`, `limit`) return a new stream and are **lazy** — they don't run until a terminal op is invoked.
- **Terminal operations** (`collect`, `forEach`, `reduce`, `count`, `findFirst`) trigger execution and produce a result/side-effect; after one, the stream is consumed.

**Lazy evaluation:** nothing happens until the terminal op. Then elements flow **one at a time through the whole pipeline** (not stage-by-stage over the whole collection), enabling **short-circuiting** — `findFirst`/`limit` can stop early without processing everything. E.g. `stream.filter(...).findFirst()` stops at the first match.

### 91. Collectors.groupingBy with downstream — group transactions by type, sum amounts
```java
Map<TxnType, BigDecimal> sums = txns.stream()
    .collect(Collectors.groupingBy(
        Txn::getType,                                   // classifier
        Collectors.reducing(BigDecimal.ZERO,            // downstream collector
                            Txn::getAmount,
                            BigDecimal::add)));
```
`groupingBy(classifier, downstream)` first partitions elements by the classifier key, then applies the **downstream collector** to each group. Other downstreams: `counting()`, `summingInt()`, `mapping(...)`, `averagingDouble()`, `toList()`. (For `int`/`double` you'd use `summingInt`; for `BigDecimal` money use `reducing` with `BigDecimal::add` to stay precise.)

### 92. Optional — correct usage; why `get()` is a smell; orElse vs orElseGet
**Purpose:** express "a value might be absent" in the type system, mainly as a **return type**, to avoid NPEs and make absence explicit. Don't use it for fields or parameters.

**Why `Optional.get()` without a check is a smell:** it throws `NoSuchElementException` if empty — you've just reintroduced the null-pointer problem with extra steps. Use the safe combinators instead: `map`, `filter`, `orElse`, `orElseGet`, `orElseThrow`, `ifPresent`.

**orElse vs orElseGet:**
- `orElse(x)` — `x` is **always evaluated**, even when the Optional has a value.
- `orElseGet(() -> x)` — the supplier runs **only when empty** (lazy).
```java
opt.orElse(expensiveDefault());     // expensiveDefault() ALWAYS runs — wasteful/buggy if it has side effects
opt.orElseGet(() -> expensiveDefault()); // runs only if empty — prefer this for costly defaults
```

### 93. When is parallelStream() a bad idea?
Almost always, unless you've measured a clear win. Bad when:
- **IO-bound work** — parallel streams use the shared **common ForkJoinPool**; blocking IO tasks starve it and hurt the whole app. Use an `ExecutorService`/async IO instead.
- **Small datasets** — splitting/merging overhead exceeds the gain.
- **Shared mutable state** — leads to race conditions; stream ops must be stateless and side-effect-free.
- **Ordering-sensitive / cheap-per-element** operations — coordination cost dominates.
- **In a request-handling server** — the shared common pool is global; one heavy parallel stream can degrade unrelated requests.

Good only for **CPU-bound, large, independent, stateless** computations — and even then, benchmark. Default to sequential.

### Concurrency

### 94. Process vs thread. Thread vs Runnable vs Callable vs ExecutorService
- **Process:** an independent program with its **own memory space**; isolation, heavier, IPC to communicate.
- **Thread:** a unit of execution **within** a process, **sharing the process's heap/memory**; lightweight, but sharing means you need synchronization.

**Ways to run tasks:**
- **`extends Thread`** — couples your task to the Thread class (uses up your single inheritance); discouraged.
- **`implements Runnable`** — a task with `run()`, no return value, can't throw checked exceptions; decoupled from threading.
- **`implements Callable<V>`** — like Runnable but **returns a value** and can **throw checked exceptions**; returns a `Future`.
- **`ExecutorService`** — a managed **thread pool**. You submit Runnables/Callables; it reuses threads.

**Why ExecutorService wins:** creating a thread per task is expensive and unbounded (you can OOM by spawning thousands). A pool **reuses** threads, **bounds** concurrency, provides queuing, `Future`s, scheduling, and graceful shutdown. You separate *what* runs from *how* it's scheduled. Never `new Thread()` per task in real systems.

### 95. synchronized on method / block / static — what's the lock object?
`synchronized` acquires a **monitor lock** on an object; only one thread holds it at a time.

| Form | Lock object |
|---|---|
| `synchronized` instance method | **`this`** (the instance) |
| `synchronized` static method | the **`Class`** object (`ClassName.class`) |
| `synchronized(obj){}` block | **`obj`** (whatever you specify) |

Key consequence: an instance-method lock and a static-method lock are **different monitors**, so they don't exclude each other. Two threads can run a `synchronized` instance method on **different instances** concurrently (different `this`). Best practice: lock on a **private final** dedicated lock object to avoid external code locking on your `this` and causing surprises.

### 96. volatile — guarantees? Why isn't count++ atomic? Fix 3 ways
**`volatile` guarantees:**
1. **Visibility** — a write is immediately visible to other threads (reads/writes go to main memory, not a cached copy).
2. **Ordering** — prevents certain reorderings (establishes happens-before on the volatile access).
It does **NOT** guarantee **atomicity** of compound operations.

**Why `count++` isn't atomic even with volatile:** `count++` is **three operations** — read, increment, write. Two threads can both read the same value, both increment, both write → one increment lost. `volatile` makes each read/write visible but doesn't make the read-modify-write a single indivisible step.

**Three fixes:**
```java
// 1. synchronized — mutual exclusion over the whole RMW
synchronized void inc(){ count++; }

// 2. AtomicInteger — lock-free CAS
AtomicInteger count = new AtomicInteger();
count.incrementAndGet();

// 3. explicit Lock
lock.lock(); try { count++; } finally { lock.unlock(); }
```
For a simple counter, `AtomicInteger` (CAS-based, non-blocking) is best.

### 97. Deadlock: four conditions, code one, prevent it
**Four (Coffman) conditions — all must hold:**
1. **Mutual exclusion** — resources held exclusively.
2. **Hold and wait** — hold one resource while waiting for another.
3. **No preemption** — can't forcibly take a resource away.
4. **Circular wait** — a cycle of threads each waiting on the next.

**Code one:**
```java
// Thread 1: lock A then B   |  Thread 2: lock B then A
synchronized(A){ synchronized(B){ ... } }   // T1
synchronized(B){ synchronized(A){ ... } }   // T2  → circular wait → deadlock
```

**Prevent it — break a condition, usually circular wait via lock ordering:** always acquire locks in a **global consistent order**. This is **exactly my NeoBank transfer**: when locking two accounts I lock them in **ascending account id** order, so no two transfers can form a cycle (one waits for the other but never vice versa). Other techniques: `tryLock` with timeout (break hold-and-wait), lock-free structures, single coarse lock.

### 98. ReentrantLock vs synchronized
Both are reentrant mutual-exclusion locks. `ReentrantLock` adds capabilities `synchronized` lacks:
- **`tryLock()`** — attempt without blocking; `tryLock(timeout)` — give up after a wait → avoids deadlock/lets you fail fast.
- **Interruptible** — `lockInterruptibly()` lets a waiting thread be interrupted.
- **Fairness** — optional FIFO ordering (`new ReentrantLock(true)`) so threads don't starve (synchronized is unfair).
- **Multiple condition variables** — `newCondition()` for fine-grained wait/signal (e.g. notFull/notEmpty separately).

**Cost:** you **must** `unlock()` in a `finally` (synchronized auto-releases). Use `synchronized` for simple cases (cleaner, JVM-optimized); use `ReentrantLock` when you need tryLock, fairness, interruptibility, or multiple conditions.

### 99. Producer-consumer: wait/notify AND BlockingQueue
**With wait/notify (low-level):**
```java
class Buffer {
  private final Queue<Integer> q = new LinkedList<>();
  private final int cap = 10;
  synchronized void produce(int x) throws InterruptedException {
    while (q.size() == cap) wait();      // wait in a loop (guard against spurious wakeups)
    q.add(x); notifyAll();               // signal consumers
  }
  synchronized int consume() throws InterruptedException {
    while (q.isEmpty()) wait();
    int x = q.poll(); notifyAll(); return x;
  }
}
```
Key points: **always `wait()` in a `while` loop** (spurious wakeups + re-check condition), call inside `synchronized`, prefer `notifyAll`.

**With BlockingQueue (preferred):**
```java
BlockingQueue<Integer> q = new ArrayBlockingQueue<>(10);
// producer:
q.put(x);     // blocks if full
// consumer:
int x = q.take(); // blocks if empty
```
The `BlockingQueue` handles all the locking/waiting internally — far less error-prone. This is what you use in real code; wait/notify is for understanding the mechanism.

### 100. Thread pool sizing. corePoolSize/maxPoolSize/queue/rejection. Unbounded queue danger
**Sizing formulas:**
- **CPU-bound:** threads ≈ number of cores (+1). More threads just context-switch without more throughput.
- **IO-bound:** threads ≈ cores × (1 + waitTime/computeTime). IO-bound tasks spend time blocked, so more threads keep the CPU busy. (e.g. cores × 2..N depending on wait ratio.)

**ThreadPoolExecutor params:**
- **corePoolSize** — threads kept alive even when idle.
- **maxPoolSize** — max threads allowed.
- **workQueue** — holds tasks when all core threads are busy.
- **rejection policy** — what happens when queue is full AND maxPool reached: `AbortPolicy` (throw), `CallerRunsPolicy` (caller executes it → backpressure), `DiscardPolicy`, `DiscardOldestPolicy`.

**Order of behaviour:** fill core threads → queue tasks → if queue full, grow to maxPool → if still over, reject.

**Danger of an unbounded queue** (e.g. `Executors.newFixedThreadPool` uses a `LinkedBlockingQueue` with no bound): the pool **never grows past core** (queue never "fills"), and under overload the queue grows without limit → **memory exhaustion / OOM**, and latency balloons silently. Use a **bounded queue + a sensible rejection policy** so overload is visible and handled (backpressure), not hidden until you crash.

### 101. CompletableFuture: compose two async calls, handle exceptions. supplyAsync vs runAsync
```java
CompletableFuture<User> userF   = CompletableFuture.supplyAsync(() -> userService.get(id));
CompletableFuture<Account> acctF = userF.thenCompose(u ->                 // chain dependent async call
        CompletableFuture.supplyAsync(() -> acctService.forUser(u)));
CompletableFuture<String> result = acctF
        .thenApply(a -> "Balance: " + a.balance())                       // transform
        .exceptionally(ex -> "Failed: " + ex.getMessage());              // handle errors
```
- **`thenApply`** — transform the result (sync function).
- **`thenCompose`** — chain another CF (flatMap; avoids nested `CF<CF<T>>`).
- **`thenCombine`** — combine two **independent** CFs when both complete.
- **`exceptionally` / `handle`** — recover from exceptions (`handle` sees both result and exception).
- **`supplyAsync`** runs a task that **returns a value** (`Supplier`); **`runAsync`** runs a `Runnable` (**no return**, for side effects). Both run on the common ForkJoinPool unless you pass an Executor — **pass your own executor** for IO-bound work.

### 102. ThreadLocal — use case and leak danger in pools
**ThreadLocal** gives each thread its **own copy** of a variable — no sharing, no synchronization. **Use case:** propagating per-request context without passing it through every method — **correlation/trace IDs**, the current user/security context, or a non-thread-safe object like `SimpleDateFormat` per thread (MDC in logging uses ThreadLocal).

**Leak danger in thread pools:** pool threads are **long-lived and reused**, so a value set in one request **persists into the next task on the same thread** unless cleared — causing (a) **data leakage** between requests (you read the previous request's user!) and (b) **memory leaks** (the value is never GC'd because the thread holds it). **Fix:** always `threadLocal.remove()` in a `finally` at the end of the request (filters/interceptors do this). The entry's key is a weak reference but the value isn't, so failing to remove leaks the value.

### 103. happens-before. Double-checked locking — why volatile?
**Happens-before** is the JMM's ordering guarantee: if action A *happens-before* B, then A's effects are **visible** to B. Examples: unlock happens-before a later lock of the same monitor; a volatile write happens-before a later volatile read of that field; thread `start()` happens-before the thread's actions; thread actions happen-before another thread's `join()`. It's the formal rule for "when is a write guaranteed visible to another thread."

**Double-checked locking (lazy singleton):**
```java
class Singleton {
  private static volatile Singleton instance;   // volatile is REQUIRED
  static Singleton get(){
    if (instance == null) {                      // 1st check (no lock)
      synchronized (Singleton.class) {
        if (instance == null)                    // 2nd check (locked)
          instance = new Singleton();
      }
    }
    return instance;
  }
}
```
**Why volatile:** `instance = new Singleton()` is **not atomic** — it's (1) allocate memory, (2) run constructor, (3) assign reference. Without `volatile`, the JIT/CPU may **reorder** so the reference is assigned **before** the constructor finishes. Another thread doing the first (unlocked) check could then see a **non-null but partially constructed** object and use it → broken. `volatile` forbids that reordering (and ensures visibility), making the publication safe.

### 104. CountDownLatch vs CyclicBarrier vs Semaphore — one use case each
- **CountDownLatch** — a one-shot "wait for N things." Initialise to N; threads `countDown()`; waiters `await()` until it hits 0. **Use:** main thread waits for several worker tasks to finish before continuing (or hold workers until a "start" signal). **Not reusable.**
- **CyclicBarrier** — N threads wait for **each other** at a barrier point, then all proceed together; **resets** for reuse. **Use:** iterative/phased parallel computation where all threads must finish phase k before any starts phase k+1.
- **Semaphore** — maintains a set of **permits** to limit concurrent access. `acquire()`/`release()`. **Use:** limit concurrency to a resource — e.g. allow at most 5 threads to hit a connection-limited service at once (a throttle/pool gate).

Key distinction: latch = wait for events to count down (one-time); barrier = threads rendezvous (reusable); semaphore = permit-based throttling.

### JVM

### 105. Heap vs stack vs metaspace. Where for `User u = new User()`?
- **Heap** — shared across threads; holds **all objects** and their instance fields; GC-managed.
- **Stack** — per-thread; holds **frames** for method calls: local variables, parameters, partial results, return addresses. Primitives locals and **object references** live here. LIFO, freed when the method returns.
- **Metaspace** (replaced PermGen in Java 8) — **class metadata**: class definitions, method bytecode, static fields, the runtime constant pool. Grows in **native** memory (not heap).

**For `User u = new User()` inside a method:**
- The **`User` object** is allocated on the **heap**.
- The **reference `u`** (a pointer to that object) lives on the **stack** in the current frame.
- The **`User` class metadata** (and its static fields) live in **metaspace**.
(Escape analysis may sometimes stack-allocate or scalar-replace, but conceptually: object→heap, reference→stack, class→metaspace.)

### 106. GC basics: generations, minor vs major, G1. OOM heap vs metaspace
**Generational hypothesis:** most objects die young. So the heap is split:
- **Young gen** (Eden + 2 Survivor spaces) — new objects. A **minor GC** collects it: surviving objects are copied between survivor spaces and aged.
- **Old gen** — objects that survived enough minor GCs ("tenured"). A **major/full GC** collects it — more expensive, longer pauses.

**G1 (Garbage First, default since Java 9):** divides the heap into many equal **regions** rather than fixed contiguous generations. It tracks which regions have the most garbage and collects **those first** (hence the name) to meet a **pause-time target**. It does most work concurrently and compacts incrementally, giving more predictable pauses than the old CMS/Parallel collectors. (Newer: ZGC/Shenandoah for ultra-low pause.)

**OutOfMemoryError types:**
- **Heap OOM** (`Java heap space`) — too many live objects / a leak; heap can't satisfy an allocation after GC. Fix: find the leak (heap dump) or raise `-Xmx`.
- **Metaspace OOM** (`Metaspace`) — too many loaded classes (e.g. classloader leaks, lots of dynamic proxies/redeploys). Fix: cap with `-XX:MaxMetaspaceSize`, fix classloader leaks.
They're different memory areas with different causes.

### 107. Diagnose a memory leak in deployed NeoBank
**Workflow:**
1. **Confirm it's a leak:** watch heap usage over time (Grafana/JVM metrics). A leak shows a **sawtooth that climbs** — after each GC the baseline rises, eventually OOM. (Steady sawtooth = healthy.)
2. **Capture a heap dump:** `jmap -dump:live,format=b,file=heap.hprof <pid>`, or `-XX:+HeapDumpOnOutOfMemoryError` to auto-dump on OOM.
3. **Analyse** with **Eclipse MAT** (or VisualVM): look at the **dominator tree** and "leak suspects" to find which objects retain the most memory and **what's keeping them alive** (the GC roots / retention path).
4. **Common leak sources to check:** ever-growing **static collections / caches** without eviction, **ThreadLocal** not removed in pooled threads, **unclosed resources** (connections/streams), listeners/callbacks never deregistered, classloader leaks (dynamic class generation).
5. **Fix and verify** the heap stabilises under the same load.

### 108. JIT in one minute. Why does the JVM "warm up"?
Java compiles source to **bytecode**, which the JVM first **interprets**. The **JIT (Just-In-Time) compiler** watches which methods/loops run often ("hot spots") and **compiles them to optimized native machine code** at runtime, applying profile-guided optimizations (inlining, loop unrolling, escape analysis, dead-code elimination) based on *actual* runtime behaviour — sometimes beating static compilation.

**Why warm-up:** when the app starts, code runs **interpreted (slow)**. Only after methods are called enough to cross the compilation threshold does the JIT optimize them. There's also **tiered compilation** (C1 quick, then C2 aggressive) and **deoptimization** if an assumption breaks. So early requests are slower until the hot paths are JIT-compiled — which is why benchmarks must **warm up** before measuring, and why latency-sensitive services pre-warm.

### 109. Strong vs soft vs weak references — where does a cache fit?
- **Strong** — the normal reference; object is **never GC'd** while reachable. Default.
- **Soft** — GC'd **only when memory is low** (just before OOM). Ideal for **memory-sensitive caches** — keep data while there's room, drop it under pressure.
- **Weak** — GC'd at the **next GC** if no strong refs remain. Used for **canonicalizing maps / metadata** keyed by objects — `WeakHashMap` entries vanish when the key is otherwise unreachable (avoids leaks).
- **Phantom** — enqueued after finalization; for precise cleanup scheduling (advanced).

**A cache fits SoftReference** if you want it to shrink under memory pressure, or **WeakReference** if entries should disappear when keys are no longer used elsewhere. In practice, though, prefer a **bounded cache with explicit eviction** (Caffeine/Guava with size+TTL) over relying on reference types — reference-based caches are unpredictable and interact poorly with GC tuning.

## 5. Spring & Spring Boot

### 110. IoC/DI — what problem? Constructor vs field injection?
**IoC (Inversion of Control):** instead of your code creating its own dependencies (`new EmailService()`), the **framework** creates and wires them and hands them to you. Control of object creation is inverted to the container.

**DI (Dependency Injection)** is how IoC is implemented — dependencies are *injected* (via constructor/setter/field).

**Problem it solves:** **tight coupling.** Without DI, a class hard-codes its collaborators, so you can't swap implementations or test in isolation. With DI you depend on **interfaces**, and the container injects the concrete one — easy to swap (real vs mock), test, and configure. It centralises wiring and lifecycle.

**Constructor vs field injection — constructor is preferred:**
| | Constructor | Field (`@Autowired` on field) |
|---|---|---|
| Immutability | fields can be `final` | can't be `final` |
| Mandatory deps | enforced at construction | object can exist half-wired |
| Testability | `new Service(mock)` — no Spring needed | needs reflection/Spring to inject |
| Hidden deps | visible in signature | hidden, easy to accumulate too many |
| Circular deps | **fails fast** at startup | silently allowed (a smell) |
Constructor injection makes dependencies explicit, mandatory, final, and testable without the container.

### 111. Bean scopes. Prototype injected into singleton?
**Scopes:** `singleton` (default — one instance per container), `prototype` (new instance every time it's requested), and web scopes `request`, `session`, `application`, `websocket`.

**Prototype into singleton — the gotcha:** the singleton is created **once**, so its prototype dependency is injected **once** too — you get the **same prototype instance** for the singleton's whole life, defeating the "new every time" intent. 

**Fixes:** inject an `ObjectProvider<T>`/`Provider<T>` and call `.get()` each time you need a fresh one, use `@Lookup` method injection, or `@Scope(proxyMode = TARGET_CLASS)` so a proxy fetches a new instance per call. The lesson: scope mismatch needs a lookup mechanism, not plain injection.

### 112. Bean lifecycle. @PostConstruct/@PreDestroy/BeanPostProcessor. Circular deps?
**Lifecycle:** instantiate → populate dependencies → `BeanPostProcessor.postProcessBeforeInitialization` → `@PostConstruct` → `InitializingBean.afterPropertiesSet` / init-method → `postProcessAfterInitialization` (where AOP proxies are often created) → **bean ready** → on shutdown `@PreDestroy` → `DisposableBean.destroy`.
- **`@PostConstruct`** — run init logic after dependencies are wired (e.g. warm a cache).
- **`@PreDestroy`** — cleanup before the bean is destroyed.
- **`BeanPostProcessor`** — a hook that can inspect/wrap **every** bean during init (this is how `@Transactional`/AOP proxies and `@Autowired` resolution are applied).

**Circular dependencies:** A needs B, B needs A. With **setter/field** injection Spring can resolve it via **early references** (it exposes a half-built A to B). With **constructor** injection on both sides it **can't** (neither can be constructed first) → `BeanCurrentlyInCreationException` at startup. Fixes: redesign to remove the cycle (best), use setter injection on one side, `@Lazy`, or an `ObjectProvider`. A circular dependency is usually a **design smell** signalling responsibilities are tangled.

### 113. How does Spring Boot auto-configuration work? How to override?
**Mechanism:** `@SpringBootApplication` includes `@EnableAutoConfiguration`. At startup Spring reads auto-configuration classes listed in each jar's `META-INF/spring/org.springframework.boot.autoconfigure.AutoConfiguration.imports` (the `spring.factories` mechanism pre-Boot 2.7). Each auto-config class is guarded by **`@Conditional`** annotations:
- `@ConditionalOnClass` — only if a class is on the classpath (e.g. configure DataSource only if a JDBC driver is present).
- `@ConditionalOnMissingBean` — only if **you** haven't defined that bean yourself.
- `@ConditionalOnProperty`, `@ConditionalOnBean`, etc.

So Boot says "if the library is present and you didn't configure it, here's a sensible default." **"Convention over configuration."**

**How to override:** 
- **Define your own bean** — `@ConditionalOnMissingBean` means your bean wins.
- **Set properties** in `application.yml` to tune the defaults.
- **Exclude** an auto-config: `@SpringBootApplication(exclude = DataSourceAutoConfiguration.class)`.
Use the **`--debug` / `ConditionEvaluationReport`** to see which auto-configs matched and why.

### 114. @Component vs @Service vs @Repository vs @Controller — real difference?
All are **`@Component`** specializations → all become Spring beans via component scanning. Mostly they're **semantic markers** (intent/readability). Real differences:
- **`@Repository`** — adds **exception translation**: Spring wraps persistence exceptions (JDBC `SQLException`, JPA exceptions) into Spring's consistent `DataAccessException` hierarchy via a `PersistenceExceptionTranslationPostProcessor`. This is a genuine behavioural difference.
- **`@Controller` / `@RestController`** — picked up by Spring MVC for request mapping; `@RestController` = `@Controller` + `@ResponseBody`.
- **`@Service`** — purely semantic (business layer), no extra behaviour today.

So: `@Repository` and `@Controller` carry real framework behaviour; `@Service` vs `@Component` is just intent.

### 115. How does @Transactional work? Why no rollback on checked exceptions?
**Under the hood:** Spring creates a **proxy** around the bean (JDK dynamic proxy or CGLIB). When you call a `@Transactional` method, the proxy **intercepts** the call and, via `TransactionInterceptor`:
1. Gets a connection, **begins** a transaction (sets autocommit off), binds it to the thread (`ThreadLocal` via `TransactionSynchronizationManager`).
2. Calls your method.
3. On normal return → **commit**. On a rollback-triggering exception → **rollback**.
4. Restores the connection.

```
caller → [proxy] → begin tx → yourMethod() → commit/rollback → return
```

**Why no rollback on checked exceptions by default:** Spring follows the EJB-era convention that **checked exceptions are "business" outcomes** you might want to recover from (and keep the work), while **unchecked (RuntimeException) and Error** signal **unexpected failure** → rollback. So by default it rolls back on `RuntimeException`/`Error` only. You can change it: `@Transactional(rollbackFor = Exception.class)`. (This ties to Q76: I throw unchecked domain exceptions so rollback "just works.")

### 116. JDK dynamic proxy vs CGLIB — when which? Why final matters?
- **JDK dynamic proxy** — creates a proxy that implements the target's **interfaces**. Used when the bean **implements an interface**. Works via `java.lang.reflect.Proxy`.
- **CGLIB** — generates a **subclass** of the target at runtime, overriding methods to add the advice. Used when there's **no interface** (proxy by subclassing). Spring Boot defaults to CGLIB even for interfaces in some configs.

**Why `final` matters:** CGLIB works by **subclassing and overriding**, so it **cannot proxy `final` classes or `final`/`private`/`static` methods** — there's nothing to override. So a `@Transactional` annotation on a `final` method (or in a `final` class) is **silently ignored** under CGLIB. This (plus self-invocation, Q33) is a common "why isn't my transaction working?" bug.

### 117. Filter vs Interceptor vs AOP aspect — order for one request
Three interception layers at different depths:
```
Request
  → [Servlet Filter]        (servlet container level, before Spring MVC; e.g. security, CORS, logging)
     → DispatcherServlet
        → [HandlerInterceptor] preHandle  (Spring MVC level, knows the handler)
           → [AOP Aspect]     (@Around advice on the service/controller bean method)
              → Controller/Service method
           ← AOP after
        ← HandlerInterceptor postHandle / afterCompletion
     ← DispatcherServlet
  ← [Filter] (on the way out)
Response
```
- **Filter** — servlet-level, sees raw `ServletRequest/Response`, runs outside Spring MVC; use for cross-cutting infra (auth, CORS, compression, request logging). The JWT filter lives here.
- **Interceptor** (`HandlerInterceptor`) — Spring MVC-level, knows the chosen handler/controller; `preHandle`/`postHandle`/`afterCompletion`. Use for MVC-aware concerns.
- **AOP Aspect** — method-level, around any Spring bean method; use for transactions, `@Cacheable`, custom annotations, fine-grained logging.

### 118. DispatcherServlet flow request → JSON
```
1. Request hits DispatcherServlet (the front controller).
2. HandlerMapping finds the @RequestMapping method for the URL+verb.
3. HandlerAdapter invokes it; argument resolvers bind path/query/body
   (@RequestBody → HttpMessageConverter deserializes JSON → DTO; @Valid validates).
4. Controller returns an object (or ResponseEntity).
5. For @ResponseBody/@RestController, an HttpMessageConverter (Jackson)
   serializes the return value → JSON, sets Content-Type.
6. Response written back. (If an exception was thrown, HandlerExceptionResolver /
   @ControllerAdvice handles it.)
```
Front-controller pattern: one servlet dispatches to many handlers; `HttpMessageConverter`s do the JSON↔object conversion both ways.

### 119. @ControllerAdvice vs @ExceptionHandler ordering; custom validation error
- **`@ExceptionHandler`** on a controller handles exceptions **for that controller only**.
- **`@ControllerAdvice`/`@RestControllerAdvice`** applies `@ExceptionHandler`s **globally** across all controllers.

**Ordering/resolution:** a local `@ExceptionHandler` in the controller takes precedence over a global `@ControllerAdvice`; among matching handlers, Spring picks the **most specific exception type**. Multiple `@ControllerAdvice` beans can be ordered with `@Order`.

**Custom validation error:** handle `MethodArgumentNotValidException` (body validation) / `ConstraintViolationException` (param validation), extract field errors, and return your `ApiError` with **400**:
```java
@RestControllerAdvice
class ApiExceptionHandler {
  @ExceptionHandler(MethodArgumentNotValidException.class)
  ResponseEntity<ApiError> handle(MethodArgumentNotValidException ex){
    var fields = ex.getBindingResult().getFieldErrors().stream()
        .map(f -> new FieldError(f.getField(), f.getDefaultMessage())).toList();
    return ResponseEntity.badRequest().body(new ApiError(400, "Validation failed", fields));
  }
}
```

### 120. application.yml profiles — dev vs prod. Where do secrets go?
**Profiles:** keep environment-specific config in profile files — `application.yml` (common) + `application-dev.yml`, `application-prod.yml`. Activate with `spring.profiles.active=prod` (env var/JVM arg). `@Profile("prod")` can conditionally register beans.

**Secrets — where they go (and don't):**
- **Never** commit secrets to `application.yml` in git.
- Inject via **environment variables** (`${DB_PASSWORD}`), or a **secrets manager** (AWS Secrets Manager / Parameter Store, Vault), or Kubernetes Secrets. The config references a placeholder; the value is supplied at runtime.
- In banking especially: secrets in a managed vault, rotated, access-audited — never in source or plain config.

### 121. Actuator — expose what in prod, lock down what?
Actuator exposes operational endpoints. In prod:
- **Expose:** `/health` (for load balancer/k8s liveness/readiness — often a limited view), `/info`, `/prometheus` or `/metrics` (for scraping) — and put them behind auth or on a **separate management port** not publicly reachable.
- **Lock down / don't expose publicly:** `/env`, `/configprops` (leak config/secrets), `/heapdump`, `/threaddump`, `/loggers` (can change log levels), `/shutdown` (disabled by default — keep it disabled or secured), `/beans`, `/mappings`.
Default: `management.endpoints.web.exposure.include` minimally, secure with Spring Security, expose details only to authenticated ops.

### 122. Spring Boot 2 → 3 migration: what changed?
Major changes:
- **Jakarta EE namespace:** `javax.*` → `jakarta.*` (e.g. `javax.persistence` → `jakarta.persistence`, `javax.servlet` → `jakarta.servlet`). This is the biggest breaking change — every import and dependency must move.
- **Java 17 baseline** — Spring Boot 3 requires Java 17+.
- **Spring Framework 6** under the hood.
- **Observability** revamp — Micrometer Observation API + Micrometer Tracing (replacing Spring Cloud Sleuth).
- Updated third-party minimums (Hibernate 6, Jakarta Servlet 6), some config property renames, native image (GraalVM) support improvements.
Migration: move to Java 17, update imports to `jakarta.*`, bump dependencies, run the migration with the Spring Boot migration guide / OpenRewrite recipes.

## 6. JPA / Hibernate

### 123. Entity states. What does the persistence context do?
**Four states:**
- **Transient** — a `new` object, never associated with a session, no DB identity. (`new Account()`)
- **Managed (persistent)** — attached to the persistence context; Hibernate tracks it and will flush changes to the DB. (after `persist`/`find`)
- **Detached** — was managed, but the session closed / it was evicted; changes are **not** tracked anymore.
- **Removed** — marked for deletion; will be `DELETE`d on flush.

```
new → [persist] → MANAGED → [commit/clear/close] → DETACHED
                    │  ↑ [merge]
                    │
                  [remove] → REMOVED
```

**Persistence context (the L1 cache / "session"):** a per-transaction map of managed entities. It provides:
- **Identity guarantee** — one row = one object instance within the context (`==`).
- **Dirty checking** — it snapshots loaded entities and auto-generates `UPDATE`s for changed ones at flush, so you don't call `save`.
- **Write-behind** — batches and orders SQL, flushing at commit/query time.
- **First-level cache** — repeated `find` of the same id returns the cached instance, no extra query.

### 124. The N+1 problem: produce, detect, fix three ways
**Produce it:** load N accounts, then access each account's transactions lazily:
```java
List<Account> accounts = accountRepo.findAll();      // 1 query
for (Account a : accounts) a.getTransactions().size(); // N queries (one per account!)
```
→ **1 + N** queries instead of 1 or 2. With 1000 accounts that's 1001 queries.

**Detect it:** turn on `spring.jpa.show-sql` / Hibernate statistics / a tool like datasource-proxy or Hypersistence — you see the same `SELECT … FROM transactions WHERE account_id = ?` fired repeatedly.

**Fix three ways:**
1. **JOIN FETCH** (JPQL) — one query with a join:
```java
@Query("select a from Account a join fetch a.transactions")
```
2. **`@EntityGraph`** — declaratively fetch the association on a repository method:
```java
@EntityGraph(attributePaths = "transactions")
List<Account> findAll();
```
3. **Batch fetching** — `@BatchSize(size = 50)` (or `hibernate.default_batch_fetch_size`) so Hibernate loads associations in batches with `WHERE account_id IN (?,?,…)` → 1 + N/batch queries.
(Caveat: `JOIN FETCH` on multiple collections / with pagination causes cartesian products — use `@EntityGraph`/batch or fetch in steps.)

### 125. LazyInitializationException — why, good vs bad fixes
**Why:** a lazy association is a **proxy** that loads on first access — but only **while the persistence context (session) is open**. If you access it **after** the transaction/session closed (e.g. in the controller or during JSON serialization), there's no session to run the query → `LazyInitializationException`.

**Good fixes:**
- **Fetch what you need inside the transaction** — `JOIN FETCH` / `@EntityGraph` so the data is loaded before the session closes.
- **Map to a DTO inside the service/transaction** — so you never serialize a lazy entity.
- Use a DTO **projection** query that selects exactly the fields.

**Bad "fix" (the trap):** **Open-Session-In-View (OSIV)** — keeping the session open through the view-rendering layer. Spring Boot enables it by default. It *hides* the exception but causes **lazy queries to fire during serialization**, reintroducing N+1, holds DB connections longer (connection-pool pressure), and blurs the transaction boundary. Disable it (`spring.jpa.open-in-view=false`) and fetch explicitly. Also bad: `EAGER` everything (loads huge graphs always) or `Hibernate.initialize` scattered everywhere.

### 126. get vs load (find vs getReference). save vs saveAndFlush. When does Hibernate flush?
- **`find` (JPA) / `get` (Hibernate)** — hits the DB **immediately**, returns the entity or **null** if absent.
- **`getReference` (JPA) / `load` (Hibernate)** — returns a **lazy proxy** without hitting the DB; the query fires on first property access. If the row doesn't exist, you get `EntityNotFoundException` *later*. Use it when you only need a reference (e.g. to set a foreign key) and don't need to read its fields.
- **`save`/`persist`** — schedules the insert; it may not hit the DB until flush.
- **`saveAndFlush`** — forces an immediate flush (SQL sent now), useful when you need the generated id or to surface a constraint violation right away.

**When does Hibernate flush?** (sends pending SQL to the DB, without committing):
1. **Before transaction commit** (always).
2. **Before a query** that might be affected by pending changes (default `AUTO` flush mode), so the query sees your changes.
3. **Explicitly** via `flush()`/`saveAndFlush`.
Flush ≠ commit — flush sends SQL; commit makes it durable.

### 127. Dirty checking — how does Hibernate know an entity changed?
When an entity becomes managed, Hibernate stores a **snapshot** of its loaded state in the persistence context. At **flush time**, it **compares the current field values against the snapshot**; for any entity whose state differs, it auto-generates an `UPDATE` with the changed columns. This is why you can just modify a managed entity's fields and the change persists **without calling `save`** — within an active transaction. (Cost: the comparison and snapshot memory; for read-only loads use `@Transactional(readOnly=true)` or DTO projections to skip it.)

### 128. @OneToMany: owning side, mappedBy, equals/hashCode
- **Owning side** — the side that owns the **foreign key**. In a bidirectional `@OneToMany`/`@ManyToOne`, the **`@ManyToOne`** (the "many" side, e.g. `Transaction.account`) is the owning side because the FK column lives on its table.
- **`mappedBy`** — goes on the **inverse** (`@OneToMany`) side and says "the relationship is owned by the `account` field on the other entity." Without it, Hibernate thinks there are **two** relationships and creates a join table / extra updates. Only the owning side's changes are persisted, so you must set both sides in a helper (`addTransaction` sets `txn.setAccount(this)`).

**Why bidirectional needs careful equals/hashCode:** entities often go into a `Set`. If `equals`/`hashCode` use the **mutable id** (null before persist) or **all fields** (including the back-reference), you get broken sets, infinite recursion in `toString`/`hashCode` (A→B→A), or entities "disappearing" from sets when their id is assigned. Best practice: base `equals`/`hashCode` on a **business key** or a stable UUID, never on the auto-generated id alone, and never include the back-reference.

### 129. Optimistic locking with @Version
Add a `@Version` field (int/timestamp). On every update Hibernate includes the version in the `WHERE` and bumps it:
```sql
UPDATE account SET balance=?, version=version+1 WHERE id=? AND version=?
```
If another transaction updated the row first, the version no longer matches → **0 rows affected** → Hibernate throws **`OptimisticLockException`** (Spring: `ObjectOptimisticLockingFailureException`). You **handle it by retrying** the operation (re-read, re-apply, re-save) or surfacing a 409 to the client. It's "lock-free" — no DB lock held; conflict detected at write time. Great for low-contention edits (Q27).

### 130. First-level vs second-level cache. When is L2 dangerous?
- **L1 cache** — the **persistence context**, scoped to a single session/transaction. Always on. Gives identity + avoids duplicate selects within the transaction.
- **L2 cache** — a **shared, cross-session** cache (Ehcache, Hazelcast, Infinispan, Redis) holding entities across transactions/requests for the whole application.

**When L2 is dangerous: multi-instance deployments.** If you run several app instances each with its own local L2 cache, and one instance updates a row, the **others hold stale copies** — they don't know about the change unless you use a **distributed/clustered** cache with invalidation. So a naive local L2 cache across a cluster causes stale reads. Also risky for **frequently-updated** data (cache churn) and data needing strong consistency. Use L2 only for **rarely-changing reference data**, and use a distributed cache or proper invalidation in a cluster.

### 131. Native query? Pageable SQL?
**Drop to native SQL when:** you need DB-specific features JPQL can't express — window functions, CTEs, `generate_series`, vendor hints, complex reporting/aggregations, bulk operations, or hand-tuned performance. Use `@Query(value="…", nativeQuery=true)` or a projection.

**Pagination with `Pageable`:** Spring Data translates `Pageable(page, size, sort)` into SQL `LIMIT size OFFSET page*size` (Postgres) plus the `ORDER BY` from the sort. A `Page<T>` return also fires a **second `COUNT(*)` query** to compute total pages — which can be expensive on large tables; use `Slice<T>` (no count) or keyset pagination (Q36) to avoid it.

### 132. Cascade types & orphanRemoval. Danger of CascadeType.REMOVE on a large collection?
**Cascade** propagates operations from parent to children: `PERSIST`, `MERGE`, `REMOVE`, `REFRESH`, `DETACH`, `ALL`. **`orphanRemoval=true`** deletes a child when it's **removed from the collection** (not just when the parent is deleted) — for true parent-owned lifecycles.

**Danger of `CascadeType.REMOVE` on a large collection:** deleting one parent cascades to **every child**, and Hibernate often does this by **loading the whole collection into memory and issuing one `DELETE` per child row** (N deletes), not a single bulk `DELETE`. On a parent with thousands of children this means loading thousands of entities + thousands of round-trips → huge memory + slow. It can also cascade further down the graph unexpectedly. For large/bulk deletes, prefer a **bulk `DELETE` query** (`DELETE FROM child WHERE parent_id=?`) or DB-level `ON DELETE CASCADE`, not entity-cascade.

## 7. SQL & database internals

### Write these queries live

### 133. Second-highest salary (3 ways)
```sql
-- 1. Subquery (max below the max)
SELECT MAX(salary) FROM emp WHERE salary < (SELECT MAX(salary) FROM emp);

-- 2. Window function (handles ties via DENSE_RANK)
SELECT DISTINCT salary FROM (
  SELECT salary, DENSE_RANK() OVER (ORDER BY salary DESC) rk FROM emp
) t WHERE rk = 2;

-- 3. LIMIT/OFFSET (no ties handling)
SELECT DISTINCT salary FROM emp ORDER BY salary DESC LIMIT 1 OFFSET 1;
```
Mention the **edge cases**: ties (two people share the top salary — `DENSE_RANK` is the safe one), and "what if there's no second salary?" (subquery returns NULL gracefully; LIMIT returns no row).

### 134. Department-wise top-3; ROW_NUMBER vs RANK vs DENSE_RANK
```sql
SELECT * FROM (
  SELECT e.*, DENSE_RANK() OVER (PARTITION BY dept_id ORDER BY salary DESC) rk
  FROM emp e
) t WHERE rk <= 3;
```
**The three ranking functions, given salaries 100, 100, 90, 80:**
| function | result | meaning |
|---|---|---|
| `ROW_NUMBER` | 1,2,3,4 | unique sequential, ties broken arbitrarily |
| `RANK` | 1,1,3,4 | ties share rank, **gaps** after |
| `DENSE_RANK` | 1,1,2,3 | ties share rank, **no gaps** |
For "top 3 salaries" you usually want `DENSE_RANK` (include all ties, no gaps). `PARTITION BY` restarts the numbering per department.

### 135. Find/delete duplicate emails keeping lowest id
```sql
-- find
SELECT email, COUNT(*) FROM users GROUP BY email HAVING COUNT(*) > 1;

-- delete duplicates, keep lowest id
DELETE FROM users a USING users b
WHERE a.email = b.email AND a.id > b.id;     -- Postgres

-- portable version
DELETE FROM users WHERE id NOT IN (
  SELECT MIN(id) FROM users GROUP BY email
);
```

### 136. Employees earning more than their manager (self-join)
```sql
SELECT e.name AS employee, e.salary, m.name AS manager, m.salary AS mgr_salary
FROM emp e
JOIN emp m ON e.manager_id = m.id
WHERE e.salary > m.salary;
```
A **self-join**: the same table aliased twice — `e` for employee, `m` for their manager via `manager_id`.

### 137. Running balance per account (window SUM)
```sql
SELECT account_id, created_at, amount,
       SUM(amount) OVER (PARTITION BY account_id
                         ORDER BY created_at, id
                         ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS running_balance
FROM ledger_entry;
```
This is **literally my ledger**: a windowed cumulative sum per account, ordered by time. Treat debits as negative and credits as positive (or `SUM(CASE WHEN direction='CR' THEN amount ELSE -amount END)`). The `ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW` frame makes it cumulative; including `id` in `ORDER BY` makes it deterministic on ties.

### 138. Customers with no transactions in last 30 days (LEFT JOIN IS NULL vs NOT EXISTS)
```sql
-- LEFT JOIN ... IS NULL
SELECT c.* FROM customer c
LEFT JOIN txn t ON t.customer_id = c.id AND t.created_at >= NOW() - INTERVAL '30 days'
WHERE t.id IS NULL;

-- NOT EXISTS (usually clearer and often faster)
SELECT c.* FROM customer c
WHERE NOT EXISTS (
  SELECT 1 FROM txn t
  WHERE t.customer_id = c.id AND t.created_at >= NOW() - INTERVAL '30 days'
);
```
**Which is faster?** Usually **`NOT EXISTS`** — it can **short-circuit** (stop at the first matching txn) and the optimizer handles it well, especially with an index on `(customer_id, created_at)`. `LEFT JOIN … IS NULL` may materialize the join then filter. **Avoid `NOT IN`** with a subquery that can return NULLs — it silently returns no rows if any value is NULL (3-valued logic trap).

### 139. Monthly volume including zero months (generate_series)
```sql
SELECT m.month,
       COUNT(t.id) AS txn_count,
       COALESCE(SUM(t.amount), 0) AS total
FROM generate_series(date_trunc('month', NOW()) - INTERVAL '11 months',
                     date_trunc('month', NOW()), INTERVAL '1 month') AS m(month)
LEFT JOIN txn t ON date_trunc('month', t.created_at) = m.month
GROUP BY m.month
ORDER BY m.month;
```
The trick: a **calendar/series of months** (`generate_series`) **LEFT JOIN**ed to transactions, so months with no transactions still appear with `COUNT=0`/`SUM=0` (via `COALESCE`). Without the series, empty months simply vanish from a `GROUP BY`.

### 140. From your ledger: current balance; top 5 by outflow this month
```sql
-- current balance of an account (computed from ledger)
SELECT account_id,
       SUM(CASE WHEN direction='CR' THEN amount ELSE -amount END) AS balance
FROM ledger_entry WHERE account_id = :id GROUP BY account_id;

-- top 5 accounts by outflow this month
SELECT account_id, SUM(amount) AS outflow
FROM ledger_entry
WHERE direction = 'DR'
  AND created_at >= date_trunc('month', NOW())
GROUP BY account_id
ORDER BY outflow DESC
LIMIT 5;
```

### Theory

### 141. Isolation levels + anomalies. Postgres default? Phantom read concretely
**Read anomalies (worse → better):**
| Level | Dirty read | Non-repeatable read | Phantom read |
|---|---|---|---|
| READ UNCOMMITTED | possible | possible | possible |
| READ COMMITTED | no | possible | possible |
| REPEATABLE READ | no | no | possible* |
| SERIALIZABLE | no | no | no |

- **Dirty read** — read another transaction's **uncommitted** change.
- **Non-repeatable read** — re-read the **same row**, get a different value (someone updated+committed in between).
- **Phantom read** — re-run the **same query**, get **new/different rows** (someone inserted+committed matching rows).

**PostgreSQL default: READ COMMITTED.** (*Note: Postgres's REPEATABLE READ uses snapshot isolation and actually prevents phantoms too; its SERIALIZABLE adds true serializable-snapshot-isolation.)

**Phantom in the loans table, concretely:** in one transaction you run `SELECT COUNT(*) FROM loans WHERE customer_id=5 AND status='ACTIVE'` → 3, you make a decision (e.g. "under the limit, approve another"), then re-run the count → now **4** because another transaction inserted a new active loan and committed. The new "phantom" row appeared mid-transaction, breaking your invariant. Prevent with SERIALIZABLE or a range/predicate lock.

### 142. How does a B-tree index work? Why does UPPER(email) skip it? Function-based index
**B-tree:** a balanced tree where each node holds sorted keys and pointers. Searching walks from root to leaf in **O(log n)** comparisons; leaves are linked for **range scans** (`BETWEEN`, `>`, `ORDER BY`). It keeps keys **sorted**, which is why it serves equality, ranges, and ordering — but not arbitrary functions of the column.

**Why `WHERE UPPER(email) = 'X'` skips the index on `email`:** the index stores the **raw** `email` values, sorted by their actual text. `UPPER(email)` is a **computed** value the index doesn't contain, so the planner can't use the sorted structure — it must compute `UPPER` for **every row** (a sequential scan). Any function/expression on the indexed column (or implicit type cast) defeats the plain index.

**Fix — function-based (expression) index:**
```sql
CREATE INDEX idx_email_upper ON users (UPPER(email));
-- now WHERE UPPER(email) = 'X' uses it
```
Or store/normalize the column in a canonical case. Same principle: index the **exact expression** you query.

### 143. Composite index (a,b,c): which WHERE clauses use it?
**Leftmost-prefix rule** — the index is sorted by a, then b, then c. It can be used when your predicates form a **prefix**, optionally ending in a range:
- `a=?` ✅ · `a=? AND b=?` ✅ · `a=? AND b=? AND c=?` ✅
- `a=? AND b range` ✅ (uses a + b, c can't be used for seeking after the range)
- `b=?` alone ❌ (skips the leading column) · `c=?` alone ❌
- `a=? AND c=?` → uses **a only** (b is skipped, so c can't be used for seek; c becomes a filter)
Rule: equality columns first, then one range column; everything left of the range is usable for seeking.

### 144. Covering index / index-only scan. Why not index everything?
**Covering index:** an index that contains **all columns a query needs** (in the key or via `INCLUDE`), so the database answers the query **from the index alone** — an **index-only scan**, never touching the table heap. Hugely faster for hot read paths.
```sql
CREATE INDEX idx ON ledger (account_id, created_at) INCLUDE (amount);
-- SELECT amount ... WHERE account_id=? ORDER BY created_at → index-only
```
**Why not index everything:** indexes aren't free —
- **Write amplification:** every `INSERT`/`UPDATE`/`DELETE` must update **every** index on the table → slower writes.
- **Storage:** indexes take disk and memory (cache).
- The optimizer can be confused/slowed by too many choices, and unused indexes are pure overhead.
So index for your **actual query patterns**, not speculatively. It's a read-speed vs write-cost trade-off.

### 145. MVCC in PostgreSQL — readers vs writers. VACUUM?
**MVCC (Multi-Version Concurrency Control):** instead of locking rows for reads, Postgres keeps **multiple versions** of a row. Each transaction sees a **snapshot** consistent with its start (each row version is tagged with the transaction ids that created/deleted it — `xmin`/`xmax`). So:
- **Readers don't block writers, writers don't block readers** — a reader sees the old version while a writer creates a new one.
- An `UPDATE` is really "insert a new row version + mark the old one dead"; a `DELETE` marks the row dead.

**What VACUUM is for:** those dead row versions ("dead tuples") accumulate and waste space/slow scans. **VACUUM** reclaims them, making space reusable; **autovacuum** does it automatically. It also updates the **visibility map** (enabling index-only scans) and prevents **transaction-id wraparound** (a correctness issue if the 32-bit xid counter overflows). `VACUUM ANALYZE` also refreshes planner statistics. Bloat from skipped vacuuming is a classic Postgres performance problem.

### 146. WHERE vs HAVING. INNER vs LEFT vs FULL. UNION vs UNION ALL
- **WHERE** filters **rows before** grouping/aggregation; **HAVING** filters **groups after** aggregation. `WHERE amount>0` then `GROUP BY` then `HAVING SUM(amount)>1000`. You can't put an aggregate in WHERE.
- **Joins** (left table 5 rows, right 3 matching):
  - **INNER** — only matching rows from both.
  - **LEFT** — all left rows + matched right (NULLs where no match).
  - **FULL** — all rows from both, NULLs where no match either side.
  Row-count intuition: INNER ≤ either side; LEFT ≥ left side count; FULL ≥ both.
- **UNION** removes duplicates (does a sort/hash to dedupe → slower); **UNION ALL** keeps everything (faster). Use `UNION ALL` unless you specifically need dedup.

### 147. Normalization 1NF→3NF→BCNF using NeoBank. One denormalization
- **1NF** — atomic values, no repeating groups. (No "phone1, phone2, phone3" column; no comma-lists.) Each cell is a single value.
- **2NF** — 1NF + no **partial dependency** on part of a composite key. Every non-key attribute depends on the *whole* key. (If a table keyed by `(account_id, txn_id)` stored `account_owner_name`, that depends only on `account_id` → split it out.)
- **3NF** — 2NF + no **transitive dependency** (non-key attribute depending on another non-key). E.g. don't store `branch_city` on `account` if it's determined by `branch_id`; put it on a `branch` table. In NeoBank, `customer` details live on `customer`, not duplicated on `account`.
- **BCNF** — a stricter 3NF: **every** determinant must be a candidate key. Handles edge cases where a non-key attribute determines part of a key.

**Deliberate denormalization:** the maintained **`balance` column** on `account` (derivable from the ledger). Justification: balance is read constantly; recomputing `SUM` over a million-row ledger per read is too slow. I keep the snapshot updated in the same transaction and reconcile periodically. Trade controlled redundancy for read performance.

### 148. Sharding vs partitioning vs replication. Shard the ledger by what?
- **Partitioning** — split **one table** into pieces **within one database** (e.g. by date range or hash). Transparent to queries; eases maintenance and lets the planner prune partitions.
- **Sharding** — split data across **multiple independent databases/servers**; each shard holds a subset. Scales writes/storage horizontally but the app/router must route queries.
- **Replication** — **copies** of the same data on multiple servers (primary + replicas). Scales **reads** and gives HA, but replicas can lag (Q149).

**Shard the ledger by `account_id` (hash):** all of an account's entries land on one shard, so per-account queries (balance, history — the common case) stay on a single shard and per-account ordering is preserved. **What becomes painful:** queries that **span accounts** — e.g. "total system outflow this month" or a transfer between accounts on **different shards** now needs cross-shard aggregation / distributed transactions (saga). You optimize for the dominant access pattern (per-account) and accept that cross-shard analytics get harder.

### 149. Read replica lag: transfer then check balance — what goes wrong? Fix?
**The problem:** the write (transfer) goes to the **primary**; the immediate balance read is routed to a **replica** that hasn't yet received the replicated change (replication is async, lagging milliseconds to seconds). The user sees their **old balance** right after a successful transfer → "where's my money?!" This violates **read-your-own-writes** consistency.

**Fixes:**
- **Read-your-writes routing:** for a short window after a user's write, route *that user's* reads to the **primary** (sticky/"read from primary after write").
- **Read from primary** for critical balance-after-transfer reads specifically.
- **Wait for replication** — track the write's log position (LSN) and only read from a replica that has caught up to it.
- **Session/causal consistency** tokens.
The pragmatic banking answer: balance-affecting reads right after a write go to the primary; eventually-consistent reads (analytics, lists) can use replicas.

### 150. When MongoDB over PostgreSQL? Embedding vs referencing? Streaming metadata choice
**MongoDB over Postgres when:**
- **Flexible/evolving schema** — documents vary in shape; you don't want migrations for every new field.
- **Hierarchical/nested data** read together as a unit (a document).
- **Horizontal scale-out** with built-in sharding for huge volumes.
- You **don't need** multi-document ACID transactions / complex joins as the norm.
Choose **Postgres** when you need strong relational integrity, joins, transactions, complex queries — like money.

**Embedding vs referencing:**
- **Embed** related data **inside** the document when it's read together and bounded (a video + its tags/encodings) → one read, no join, atomic per-document.
- **Reference** (store an id, look up separately) when data is large, shared across documents, unbounded, or independently updated (avoids huge documents and duplication).

**Streaming metadata-in-Mongo justification:** video metadata is **semi-structured and evolving** (different videos have different attributes, encodings, tags), read as a whole document per video, and doesn't need cross-entity transactions — a perfect document-model fit. Relational user/subscription data stayed in MySQL where integrity and transactions matter.

## 8. Kafka & Redis

### 151. Kafka architecture: brokers, topics, partitions, offsets, consumer groups, RF, ISR
```
Topic "transfers" (replication-factor=3)
 ├ Partition 0  [m0 m1 m2 m3 ...]   leader on Broker1, replicas on B2,B3
 ├ Partition 1  [m0 m1 m2 ...]      leader on Broker2, replicas on B1,B3
 └ Partition 2  [m0 m1 ...]         leader on Broker3, replicas on B1,B2

Consumer Group "notifier" (2 consumers)
  Consumer A → reads partitions 0,1
  Consumer B → reads partition 2
```
- **Broker** — a Kafka server; a cluster is many brokers.
- **Topic** — a named stream of messages, split into partitions.
- **Partition** — an **ordered, append-only log**; the unit of parallelism and ordering. Each message has an **offset** (its position in the partition).
- **Offset** — a monotonically increasing id per partition; consumers track "how far I've read" by committing offsets.
- **Consumer group** — a set of consumers sharing the work: **each partition is consumed by exactly one consumer in the group**, so adding consumers (up to #partitions) scales throughput. Different groups each get all messages (pub/sub).
- **Replication factor** — how many copies of each partition exist across brokers (fault tolerance). One replica is **leader** (handles reads/writes), others are **followers**.
- **ISR (In-Sync Replicas)** — the set of replicas fully caught up with the leader. A write with `acks=all` is acknowledged only once all ISR have it; leader election picks a new leader from the ISR. `min.insync.replicas` controls the durability floor.

### 152. How does Kafka guarantee ordering?
**Only within a partition.** A partition is a strict append-only log, so messages in one partition are consumed in offset order. There is **no global ordering** across partitions. To get ordering for a logical entity, you send all its messages to the **same partition** using a **partition key** (Kafka hashes the key → partition).

**My partition key = account id**, which guarantees **per-account ordering** of events — exactly what audit/ledger correctness needs (Q51) — while still parallelizing across accounts. So the ordering I get is "all events for a given account are strictly ordered"; events for different accounts may interleave, which is fine.

### 153. At-most/at-least/exactly-once. Configs. Why most settle for at-least-once + idempotent
- **At-most-once:** commit offset **before** processing. If you crash after commit but before processing → message **lost**, never duplicated. (acks=0/1, auto-commit early.)
- **At-least-once (default, most common):** commit offset **after** processing. If you crash after processing but before commit → message **reprocessed** → possible **duplicate**, never lost. (acks=all, manual commit after work.)
- **Exactly-once (EOS):** no loss, no duplicates. Needs the **idempotent producer** (`enable.idempotence=true`, dedupes producer retries) **+ transactions** (`transactional.id`, atomic "consume-process-produce" via `read_committed`). Real but with overhead and constraints (works cleanly for Kafka-to-Kafka).

**Why most settle for at-least-once + idempotent consumers:** true end-to-end exactly-once across external systems (DB, email) is hard/expensive — the side effect (sending an email, debiting) isn't part of Kafka's transaction. So the pragmatic pattern is **at-least-once delivery + make the consumer idempotent** (dedupe on an event/business key), which yields exactly-once *processing effects* without the cost. (This is exactly my notification consumer, Q50.)

### 154. Consumer group rebalancing. In-flight messages? When to commit offsets?
**Rebalance:** partitions are reassigned among the group's consumers. **Triggers:** a consumer joins/leaves/crashes (misses heartbeats / exceeds `max.poll.interval.ms`), partitions added, or subscription changes.

**What happens to in-flight messages:** during a rebalance consumers **stop consuming** ("stop-the-world" with the eager protocol; cooperative/incremental rebalancing reduces this). Partitions move to other consumers, which resume from the **last committed offset** — so any work done but **not yet committed** is **reprocessed** by the new owner → duplicates (hence idempotency). Frequent rebalances ("rebalance storm") kill throughput.

**When to commit offsets:**
- **Auto-commit** (`enable.auto.commit=true`) — periodic, convenient but risky: can commit **before** you finish processing → message loss on crash. Avoid for important work.
- **Manual commit after successful processing** — at-least-once; commit only once the work is durably done. This is the safe default.
- Commit **before** processing → at-most-once.
Rule: **commit after the side effect is complete** for at-least-once + idempotency.

### 155. Producer acks=0/1/all. Which combo loses messages?
- **acks=0** — fire-and-forget; producer doesn't wait. **Fastest, loses messages** if the broker is down / packet dropped.
- **acks=1** — leader acknowledges after writing to its log, **before** replication. **Can lose messages** if the leader crashes before followers replicate (the un-replicated tail is gone).
- **acks=all** (with `min.insync.replicas ≥ 2`) — all in-sync replicas must acknowledge → **no loss** as long as one ISR survives. Slowest, safest.

**Message-loss combos:** `acks=0` (always at risk), and `acks=1` + leader failover. For durability use **`acks=all` + `min.insync.replicas=2` + RF=3 + idempotent producer + retries**.

### 156. Kafka vs RabbitMQ vs SQS — pick for task queue / event log / fan-out
- **Kafka** — a **distributed, replayable log**; high throughput, retention, ordered partitions, multiple independent consumer groups. Best for **event log / event streaming / fan-out to many consumers / replay**.
- **RabbitMQ** — a traditional **message broker** with rich routing (exchanges, queues), per-message ack, priorities, easy **task queues** with competing workers. Best for **task queue / complex routing / request-reply**.
- **SQS** — fully managed AWS queue; dead-simple, scales automatically, at-least-once (FIFO option), no infra. Best for **simple decoupling on AWS** without running brokers.

**Choices:** task queue → **RabbitMQ** (or SQS for managed); event log → **Kafka**; fan-out notifications → **Kafka** (multiple consumer groups each get all events) or SNS+SQS on AWS.

### 157. Poison message handling — retry topic + DLQ
A **poison message** keeps failing (bad data, deserialization error). Naively it blocks the partition forever (head-of-line blocking). Design:
```
main topic → consumer fails → retry topic (with backoff delay)
   → retry consumer tries again → still fails after N attempts → DLQ
```
- **Retry topic(s)** with increasing backoff (e.g. retry-5s, retry-1m) give transient failures time to recover without blocking the main flow.
- **DLQ** captures permanently-failing messages for inspection/replay.
- Track an attempt count in headers; cap retries; **alert** on DLQ arrivals.
- Also: skip-and-log for non-retriable errors, and make processing idempotent so retries are safe.

### 158. Why is Kafka fast?
- **Sequential disk IO** — Kafka appends to a log file sequentially, which is nearly as fast as memory and far faster than random IO; it leans on the OS **page cache** instead of an in-JVM cache.
- **Zero-copy** (`sendfile`) — data goes from page cache straight to the network socket without copying through user space → minimal CPU.
- **Batching & compression** — producers batch many messages per request and compress them, amortizing overhead and network cost.
- **Partitioning** — horizontal parallelism across brokers/consumers.
- **No per-message broker bookkeeping** — consumers track their own offsets; the broker just serves ranges of a log.

### 159. Why is single-threaded Redis fast? Data structures + a use each. Rate limiter structure?
**Why single-threaded is fast:**
- Everything is **in-memory** → no disk latency on the hot path.
- **Single-threaded command execution** → **no locks, no context switches, no race conditions**; commands are atomic by nature.
- **IO multiplexing** (epoll) handles thousands of connections in one thread efficiently.
- Highly optimized C + simple protocol. (Redis 6+ adds threaded *IO* for the network layer, but command execution stays effectively serialized.)

**Data structures + a real use:**
| Structure | Use |
|---|---|
| String | cache values, counters (`INCR`), simple locks (`SETNX`) |
| Hash | store an object's fields (user profile) |
| List | queues / recent-items feed |
| Set | unique membership (tags, "seen" ids) |
| Sorted Set (ZSet) | leaderboards, **sliding-window rate limiting**, priority/scheduling by score |
| Bitmap / HyperLogLog | presence flags / approximate unique counts |
| Streams | lightweight event log / consumer groups |

**My rate limiter structure:** for a **token bucket** I use a **String counter + EXPIRE** (with a Lua script for atomic check-decrement-refill), keyed per user. For a **sliding-window** limiter I'd use a **Sorted Set** of request timestamps (`ZADD` now, `ZREMRANGEBYSCORE` to drop old, `ZCARD` to count in-window). Both keep state in Redis so the limit holds across app instances (Q46).

### 160. Eviction policies — which for your cache? maxmemory hit at peak?
When `maxmemory` is reached, Redis evicts per policy:
- **noeviction** — reject writes (errors). Good when Redis is a **datastore**, bad for a cache.
- **allkeys-lru** — evict least-recently-used across all keys. **My choice for a cache** — keeps hot data.
- **allkeys-lfu** — least-frequently-used; even better when popularity is stable.
- **volatile-lru/ttl/random** — only evict keys **with a TTL** set.

For a pure cache I use **allkeys-lru** (or **allkeys-lfu**) so cold data is dropped automatically. **What happens at maxmemory during peak:** with an `allkeys-*` policy Redis evicts to make room (cache hit rate may dip as working set exceeds memory); with **noeviction**, new writes **fail** — which would break caching. So a cache must use an eviction policy, not noeviction. Mitigate by sizing memory to the working set + monitoring `evicted_keys`.

### 161. Cache-aside vs read-through vs write-through vs write-behind. Invalidation race + fix
- **Cache-aside (lazy):** app checks cache → miss → load DB → populate. App also invalidates on write. Most common; resilient. (My choice.)
- **Read-through:** the cache library loads from DB on a miss (app only talks to the cache).
- **Write-through:** writes go through the cache to the DB **synchronously** — cache always fresh, higher write latency.
- **Write-behind (write-back):** write to cache, **async** flush to DB later — fast writes, risk of data loss if cache dies before flush.

**Invalidation race (cache-aside) + fix** — same as Q53: a reader loads the **old** value, the writer commits + deletes the key, then the slow reader **writes the stale value back** → stale cache until TTL. Fixes:
- **Delete-after-commit** (never cache a pre-commit value),
- **short TTL** safety net so staleness self-heals,
- **versioned keys** (key embeds a version that bumps on write → stale writes hit a dead key),
- for stronger guarantees, single-flight locking or transactional invalidation.

### 162. Hot key. Penetration vs stampede vs avalanche
- **Hot key problem:** one key is so popular it overwhelms a single Redis shard/node. Fixes: **local in-process cache** in front of Redis, **replicate/duplicate** the key across nodes (key suffixes), or client-side caching.
- **Cache penetration:** queries for keys that **don't exist** (often malicious) always miss → every request hammers the DB. Fix: cache the **negative result** (null with short TTL), or a **Bloom filter** to reject non-existent keys before the DB.
- **Cache stampede (dogpile):** a **hot key expires** → many concurrent misses recompute it at once. Fix: **locking/single-flight**, early recompute, stale-while-revalidate (Q55).
- **Cache avalanche:** **many keys expire at the same time** (or Redis restarts) → mass misses crush the DB. Fix: **jittered/randomized TTLs**, staggered warming, high availability for Redis, circuit breaker.

### 163. Redis persistence (RDB vs AOF). Does your cache need it? Distributed lock — why naive SETNX risky?
**Persistence:**
- **RDB** — periodic point-in-time **snapshots**; compact, fast restart, but can lose data since the last snapshot.
- **AOF** — **append-only log** of every write; more durable (fsync policies), larger, slower restart, replays the log.
- You can use both.

**Does a cache need it?** Generally **no** — a cache is rebuildable from the source of truth, so persistence adds overhead for little benefit. (You *might* keep light RDB to avoid a cold cache after restart.) If Redis is a **primary datastore**, then yes, use AOF.

**Redis as a distributed lock — why naive `SETNX` is risky:**
- **No expiry → deadlock:** if you `SETNX lock` and the holder **crashes** before releasing, the lock is stuck forever. Fix: set with expiry atomically (`SET key val NX PX 30000`).
- **Expiry vs crash race:** if the lock **expires while the holder is still working** (it was slow/GC-paused), another client acquires it → **two holders** → the original then **deletes someone else's lock** on release. Fixes: store a **unique token** and delete only if it matches (Lua compare-and-delete); use **fencing tokens** (a monotonically increasing number the protected resource checks, so a stale holder's writes are rejected); for stronger guarantees, **Redlock** (with known caveats) or a real coordination service (ZooKeeper/etcd). The deep point: a lock with a timeout can't guarantee mutual exclusion under arbitrary pauses without fencing.

## 9. REST API design

### 164. Design the REST API for accounts and transfers
**Resources are nouns, verbs are HTTP methods:**
```
GET    /api/v1/accounts                 list (paginated, filterable)
POST   /api/v1/accounts                 create account            → 201
GET    /api/v1/accounts/{id}            fetch one                 → 200/404
GET    /api/v1/accounts/{id}/transactions   account history (paginated)
POST   /api/v1/transfers                create a transfer         → 201/202
GET    /api/v1/transfers/{id}           fetch transfer status     → 200
```
- **Status codes:** 200 OK, 201 Created (+`Location` header), 202 Accepted (async), 400 validation, 401 unauthenticated, 403 forbidden, 404 not found, 409 conflict (duplicate idempotency key), 422 business rule (insufficient funds), 429 rate limited.
- **Error shape (consistent):**
```json
{ "timestamp":"...", "status":422, "error":"INSUFFICIENT_FUNDS",
  "message":"Balance too low", "path":"/api/v1/transfers", "traceId":"abc123" }
```
- **Pagination:** cursor-based — `?limit=20&cursor=...`, response includes `nextCursor`.
- **Filtering/sorting:** `?status=ACTIVE&sort=-createdAt`.
- **Versioning:** `/v1/` in the path.
- **Idempotency:** `Idempotency-Key` header on `POST /transfers` (Q165).
Lead with: resources, then operations, then cross-cutting (auth, errors, pagination, versioning, idempotency, rate limits).

### 165. PUT vs PATCH vs POST. Idempotent by spec? Make POST /transfers idempotent
- **POST** — create / non-idempotent action; each call may create a new resource. **Not idempotent.**
- **PUT** — full replace of a resource at a known URI. **Idempotent** — same PUT N times = same end state.
- **PATCH** — partial update. **Not guaranteed idempotent** by spec (depends on the patch; e.g. "increment" isn't), though many PATCHes are.
- **GET/HEAD/DELETE** — idempotent by spec (DELETE twice → still deleted; second may 404).

**Make `POST /transfers` idempotent — the Idempotency-Key pattern (Stripe's `Idempotency-Key` header):** the client generates a unique key per logical transfer and sends it in the **`Idempotency-Key`** header. The server stores the key + result; a retry with the same key **returns the original result** instead of executing again. (Full design in Q30: key stored in the same DB transaction, unique constraint guards concurrent retries, replay returns the stored response.) This turns a non-idempotent POST into a safely retryable one — essential because networks make clients retry.

### 166. Status codes precisely
- **2xx:** **200** OK (success with body) · **201** Created (new resource, +`Location`) · **202** Accepted (async, processing later) · **204** No Content (success, empty body — e.g. DELETE).
- **4xx (client error):** **400** Bad Request (malformed/validation) · **401** Unauthorized (not authenticated — wrong/missing creds) · **403** Forbidden (authenticated but not allowed) · **404** Not Found · **409** Conflict (state conflict, e.g. duplicate, version mismatch) · **422** Unprocessable Entity (syntactically fine but semantically invalid — business rule, e.g. insufficient funds) · **429** Too Many Requests (rate limit).
- **5xx (server error):** **500** Internal · **502** Bad Gateway (upstream returned an invalid response) · **503** Service Unavailable (overloaded/down/maintenance — retry later) · **504** Gateway Timeout (upstream didn't respond in time).
Key distinctions: **401 vs 403** (who you are vs what you may do), **400 vs 422** (malformed vs valid-but-unprocessable), **502 vs 503 vs 504** (bad upstream response vs unavailable vs upstream timeout).

### 167. Paginate a collection — offset vs cursor. Response envelope
- **Offset** (`?page=2&size=20`) — simple, allows jumping to any page, but **slow at deep pages** (Q36) and can **skip/duplicate** rows if data changes between pages.
- **Cursor/keyset** (`?limit=20&cursor=<opaque>`) — fast and stable for large/changing datasets (infinite scroll, feeds, transaction history); can't jump to arbitrary page.

**Envelope:**
```json
{
  "data": [ ... ],
  "pagination": {
    "limit": 20,
    "nextCursor": "eyJpZCI6MTIzfQ==",   // null when no more
    "hasMore": true
  }
}
```
For offset style you'd include `page`, `size`, `totalElements`, `totalPages`. Prefer cursor for scale; offset for small admin tables needing page numbers.

### 168. API versioning strategies. Deprecate a field without breaking clients
- **URL path** (`/v1/`) — explicit, visible, easy to route/cache. Most common. Downside: not "pure REST."
- **Header / custom version** (`X-API-Version: 2`) — clean URLs, less visible/testable.
- **Content negotiation** (`Accept: application/vnd.api.v2+json`) — RESTful, but awkward to test in a browser.
Trade-off: URL = simplicity/visibility; header/content-type = URL purity at the cost of discoverability.

**Deprecate a field without breaking clients:**
1. **Keep returning it** alongside the new one (additive — old clients keep working).
2. **Announce** via docs + `Deprecation` / `Sunset` response headers + warnings.
3. Give a **migration window**.
4. **Remove** only in the next **major version**; old version stays during deprecation.
Never repurpose or change a field's meaning in place — that silently breaks clients.

### 169. Webhook delivery for transaction notifications
Design for **unreliable consumers**:
- **Retries with exponential backoff + jitter** — consumers' endpoints fail; retry a few times over increasing intervals, then move to a DLQ / mark failed and expose a re-delivery API.
- **Signatures** — sign the payload (HMAC with a shared secret) in a header (`X-Signature`) so the consumer verifies authenticity and integrity; include a timestamp to prevent **replay attacks**.
- **Ordering** — webhooks may arrive out of order; include a **sequence number / event timestamp** so consumers can order or discard stale events. Don't promise strict ordering.
- **Consumer idempotency** — include a unique **event id**; since you retry (at-least-once), the consumer must **dedupe** on event id (same lesson as Kafka, Q50).
- **At-least-once delivery**, ack on 2xx, timeout handling, and an events log the consumer can reconcile against.

### 170. Rate-limit response design
- **Status:** **429 Too Many Requests** when over the limit.
- **Headers:**
  - `X-RateLimit-Limit` — the cap in the window.
  - `X-RateLimit-Remaining` — requests left.
  - `X-RateLimit-Reset` — when the window resets (epoch/seconds).
  - `Retry-After` — how long to wait before retrying (seconds or HTTP date) — most important for clients to back off correctly.
- Return these on **both** allowed and rejected responses so clients can self-throttle proactively. Document whether limits are per-user/IP/API-key and the window type (Q46).

### 171. HATEOAS — what is it; do real APIs use it? Richardson maturity model
**HATEOAS** (Hypermedia As The Engine Of Application State): responses include **links** to related actions/resources, so the client discovers what it can do next from the response rather than hard-coding URLs.
```json
{ "id": 1, "balance": 500,
  "_links": { "self": {"href":"/accounts/1"},
              "transfer": {"href":"/transfers"} } }
```
**Do real APIs use it? Mostly no** — it adds complexity and most clients hard-code endpoints anyway. It shines for evolvable, long-lived hypermedia APIs but is rare in practice.

**Richardson Maturity Model (levels of REST):**
- **L0** — single endpoint, RPC-style (one URI, POST everything).
- **L1** — **resources** (multiple URIs) but verbs misused.
- **L2** — proper **HTTP verbs + status codes** (where most "REST" APIs actually sit — and that's fine).
- **L3** — **HATEOAS** (hypermedia controls). The "glory of REST," rarely reached.

### 172. Long-running operations over REST
Don't make the client block on a slow operation. Two patterns:
- **202 + status polling:** `POST /jobs` returns **202 Accepted** with a `Location: /jobs/{id}` and the operation runs async. The client **polls** `GET /jobs/{id}` which returns status (`PENDING`/`RUNNING`/`DONE` + result or a link to the result). Simple, works everywhere.
- **Callbacks/webhooks:** the client provides a callback URL; the server notifies it on completion (Q169). Avoids polling but needs the client to host an endpoint.
(Also: WebSockets/SSE for live progress.) For a transfer that's processed async, return **202** with a transfer id, and the client polls `GET /transfers/{id}` for status.

### 173. Why REST at all — when gRPC or GraphQL instead?
**REST** wins for **public-facing, resource-oriented APIs**: simple, cacheable (HTTP caching), universally supported, human-readable (JSON), great tooling, stateless.

**Choose gRPC when:** **internal service-to-service** communication where you want **high performance** — binary **Protobuf** (smaller/faster than JSON), **HTTP/2** multiplexing, **streaming** (bi-directional), strongly-typed contracts and codegen, low latency. Downside: not browser-native (needs a proxy), less human-readable.

**Choose GraphQL when:** clients need **flexible queries** over a complex graph and you want to avoid **over-/under-fetching** and endpoint proliferation — the client asks for exactly the fields it needs in one round trip. Great for varied frontends (mobile vs web). Downsides: caching is harder, can enable expensive queries (need depth/complexity limits), N+1 on the resolver side.

**Rule of thumb:** REST for public/resource APIs, **gRPC for internal microservice calls**, **GraphQL for flexible client-driven data needs / aggregating many sources**.

## 10. DevOps, cloud, Linux

### 174. Explain your GitHub Actions YAML. Stop secrets leaking. OIDC vs long-lived keys
**Stages** (see Q60 for the full list): trigger → checkout → JDK setup + dependency cache → build + unit tests → integration tests (Testcontainers) → coverage/static analysis gate → build & push Docker image → deploy (only on main, only if prior jobs pass).

**Stop secrets leaking into logs:**
- Store secrets in **GitHub encrypted secrets** (repo/org/environment scoped); reference as `${{ secrets.X }}`.
- GitHub **auto-masks** registered secret values in logs — never `echo` a secret or pass it on a command line where it could print.
- Use **environment protection rules** (required reviewers for prod), and least-privilege scopes.

**OIDC vs long-lived AWS keys:**
- **Long-lived keys** (`AWS_ACCESS_KEY_ID`/`SECRET`) stored as secrets are a **standing liability** — if leaked they work until rotated, and people forget to rotate.
- **OIDC** lets the GitHub Actions runner exchange a short-lived **signed identity token** for **temporary AWS credentials** by assuming an IAM role (trust policy scoped to your repo/branch). **No long-lived secret stored**, credentials expire in minutes, and access is scoped/auditable. Strongly preferred for CI→cloud auth.

### 175. Docker: image vs container; layer; COPY ordering; multi-stage
- **Image** — an immutable, layered **template** (filesystem + metadata). **Container** — a **running instance** of an image (image + a writable layer + isolated process). Image:container :: class:object.
- **Layer** — each Dockerfile instruction (`FROM`, `RUN`, `COPY`) creates a **cached, content-addressed layer**. Layers are shared/reused across images and builds.
- **Why COPY source *after* dependency install speeds builds:** Docker caches layers and **invalidates everything after the first changed layer**. If you `COPY pom.xml` + `RUN mvn dependency:go-offline` **before** `COPY src`, then changing your source code only invalidates the (fast) source-copy and build layers — the **dependency download layer stays cached**. If you copied everything first, any code change would re-download all dependencies. Order from **least- to most-frequently-changing**.
- **Multi-stage** — Q61: build stage (JDK+Maven) produces the jar; runtime stage (JRE only) copies just the jar → small, secure final image.

### 176. CMD vs ENTRYPOINT? EXPOSE vs -p?
- **ENTRYPOINT** — the **fixed executable** the container runs; not easily overridden by `docker run` args (they become *arguments* to it). **CMD** — **default arguments** (or default command) that are **easily overridden** at `docker run`. Common pattern: `ENTRYPOINT ["java","-jar","app.jar"]` + `CMD ["--spring.profiles.active=prod"]` so the profile can be overridden. If only CMD is set, `docker run image bash` replaces it entirely.
- **EXPOSE** — **documentation/metadata** declaring which port the app listens on; it does **not** publish anything. **`-p 8080:8080`** (or `--publish`) at `docker run` is what **actually maps** the container port to the host. EXPOSE informs; `-p` opens.

### 177. docker-compose networking — reach postgres by name?
Docker Compose creates a **default user-defined bridge network** for the project and attaches every service to it. On that network, Docker runs an **embedded DNS server** that resolves each **service name** to its container IP. So the app connects to `jdbc:postgresql://postgres:5432/db` where **`postgres`** is the service name in `docker-compose.yml` — Docker's DNS resolves it to the database container. No hard-coded IPs (which change). `depends_on` controls start order (but use healthchecks to wait for readiness, since "started" ≠ "ready").

### 178. Blue-green vs rolling vs canary. Which does your pipeline do?
- **Rolling** — replace instances **gradually**, a few at a time, until all run the new version. No extra full environment; brief mixed-version state; slower rollback. (Default for k8s/ASG.)
- **Blue-green** — run **two full environments** (blue=current, green=new); test green, then **switch all traffic** at once (LB/DNS). Instant rollback (switch back), but double the resources during deploy.
- **Canary** — route a **small % of traffic** to the new version, watch metrics, then **gradually ramp** to 100% (or roll back). Safest for catching real-world issues; needs traffic splitting + good metrics/automation.

**My pipeline:** be honest — on a single EC2 it's effectively a **rolling/recreate** (or blue-green via local Nginx, Q63). **What canary would need:** a load balancer / service mesh that can **split traffic by percentage**, per-version metrics + automated analysis, and automated rollback on SLO breach.

### 179. Ansible: idempotent task? Inventory/playbook/handlers. One playbook at TCS
- **Idempotent task** — running it repeatedly yields the **same end state** with no unintended changes. Ansible modules are mostly **declarative** (`state: present`, `service: started`) — they check current state and **act only if needed**, so re-runs are safe and report "changed" only when something actually changed. (Avoid raw `command`/`shell` unless you add `creates:`/`changed_when:` to keep them idempotent.)
- **Inventory** — the list of hosts/groups (`[web]`, `[db]`) Ansible manages.
- **Playbook** — a YAML file of **plays** mapping hosts → ordered **tasks** (each task calls a module).
- **Handlers** — special tasks triggered by `notify` that run **once at the end** if notified (e.g. "restart nginx" only if its config changed).

**One playbook I run (template):** "a deployment playbook that pulls the new artifact, updates config from templates, and **notifies a handler to restart the service** — idempotent so re-running on an already-updated host changes nothing." Adapt to your real TCS task.

### 180. AWS: SG vs NACL; VPC mental model; EC2 dies recovery; RDS multi-AZ vs read replica
- **Security Group vs NACL:**
  - **Security Group** — a **stateful** firewall at the **instance/ENI** level. Return traffic is auto-allowed; **allow rules only**. Your first line of defense per instance.
  - **NACL** — a **stateless** firewall at the **subnet** level. Evaluates allow **and deny** rules, in order; must allow **both** directions explicitly (return traffic too). Coarser, used for subnet-wide guardrails.
- **VPC mental model:** a VPC is your private network (a CIDR block) → split into **subnets** (public = route to an **Internet Gateway**; private = no direct internet, egress via a **NAT Gateway**) → **route tables** control traffic → SGs/NACLs filter it. App servers in private subnets, load balancer in public, DB in private — least exposure.
- **EC2 dies — recovery story:** Q62 — currently manual relaunch + redeploy; the resilient design is **ASG behind an ALB across AZs** (auto-replace) + **IaC/AMI** for fast rebuild + data on **RDS**, not the box.
- **RDS Multi-AZ vs Read Replica:**
  - **Multi-AZ** — a **synchronous standby** in another AZ for **high availability**; auto-failover if the primary dies. **Not** for scaling reads (standby isn't served).
  - **Read Replica** — **asynchronous** copies for **scaling read traffic** (and optional cross-region). Can lag (Q149); not automatic failover (though can be promoted).
  You use Multi-AZ for HA, Read Replicas for read scaling — often both.

### 181. S3: storage classes, presigned URLs, bucket policy vs IAM policy
- **Storage classes** (cost vs access trade-off): **Standard** (frequent access) · **Standard-IA / One Zone-IA** (infrequent, cheaper storage, retrieval fee) · **Intelligent-Tiering** (auto-moves by access pattern) · **Glacier / Glacier Deep Archive** (cheap archival, slow retrieval). Pick by access frequency + retrieval latency tolerance.
- **Presigned URLs** (my streaming project): a time-limited, signed URL that grants temporary `GET`/`PUT` to a specific object **without** the client having AWS credentials. The client uploads/downloads **directly to/from S3** (offloading your servers). Used for uploads (presigned PUT) and playback (presigned GET).
- **Bucket policy vs IAM policy:** both are JSON policies but attached differently. **IAM policy** is attached to a **user/role/group** — "what can this identity do across AWS." **Bucket policy** is **resource-based**, attached to the **bucket** — "who can access this bucket" (including cross-account or public access). Use IAM for "what my app's role may do," bucket policy for "who may touch this bucket." Effective permission = union, minus any explicit deny.

### 182. IAM: role vs user vs policy. Why EC2 uses a role not keys
- **User** — a permanent identity for a **person/app** with long-lived credentials (password/access keys).
- **Role** — an identity with **no permanent credentials** that can be **assumed temporarily**; it vends **short-lived** credentials. For services, cross-account access, and federation.
- **Policy** — the JSON document of permissions (allow/deny on actions/resources) attached to users/roles/groups/resources.

**Why EC2 uses a role, not embedded keys:** attach an **instance profile (role)** to the EC2 instance; the app gets **automatically-rotated, short-lived** credentials from the instance metadata service. **No secrets on disk or in code** → nothing to leak, nothing to rotate manually, scoped to least privilege. Embedding access keys is a top cause of breaches (keys end up in git/logs/AMIs). Same principle as OIDC in CI (Q174): prefer temporary, role-based credentials over long-lived keys.

### 183. Linux quick-fire
- **Process eating CPU:** `top` / `htop` (press `P` to sort by CPU), or `ps aux --sort=-%cpu | head`. For a Java app, then take a thread dump (`jstack <pid>`) to find the hot thread (Q225).
- **What's listening on port 8080:** `ss -ltnp | grep 8080` (or `netstat -tlnp | grep 8080`, `lsof -i :8080`).
- **Tail a log for a pattern:** `tail -f app.log | grep ERROR` (follow live), or `grep -n "txn-123" app.log`.
- **Disk full — biggest directories:** `du -sh * | sort -rh | head`, or `df -h` to see which mount is full, then `du`.
- **Zombie process:** a process that has **finished** but whose parent hasn't `wait()`ed to read its exit status, so it lingers as a `<defunct>` entry in the process table. It uses no resources except a PID; reaped when the parent waits or when re-parented to init. You can't `kill` a zombie (it's already dead) — fix the parent.
- **Permissions 754:** owner=7 (rwx), group=5 (r-x), others=4 (r--). Read=4, write=2, execute=1, summed per class (owner/group/other).
- **`kill -9` vs `kill -15`:** `-15` (**SIGTERM**) politely asks the process to terminate — it can **clean up** (flush, close files, finish requests); this is the default and **preferred**. `-9` (**SIGKILL**) is **uncatchable** — the kernel kills the process immediately with **no cleanup**, risking corruption/leaked resources. Try `-15` first; use `-9` only if it won't die.

### 184. systemd: jar as a service that restarts on crash
Create a unit file `/etc/systemd/system/neobank.service`:
```ini
[Unit]
Description=NeoBank API
After=network.target

[Service]
User=appuser
ExecStart=/usr/bin/java -jar /opt/neobank/app.jar
SuccessExitStatus=143          # graceful shutdown exit code
Restart=on-failure             # auto-restart on crash
RestartSec=5

[Install]
WantedBy=multi-user.target
```
Then `sudo systemctl daemon-reload && sudo systemctl enable --now neobank`. **`Restart=on-failure`** (or `always`) makes systemd **auto-restart** the jar if it crashes; `enable` makes it start on boot; `journalctl -u neobank` views logs. This turns a bare jar into a managed, self-healing service.

### 185. What happens during `ssh user@host`?
High level:
1. **TCP connect** to the host on port 22.
2. **Protocol/version negotiation**, then **key exchange** (e.g. Diffie-Hellman) to derive a shared **session key** → all further traffic is **encrypted**.
3. **Server authentication:** the server presents its **host key**; your client checks it against `known_hosts` (the "authenticity of host can't be established" prompt on first connect) to prevent man-in-the-middle.
4. **Client authentication:** by **public key** (your private key signs a challenge; server checks your public key in `authorized_keys`) or password.
5. On success, the server starts a **shell/session** over the encrypted channel; your keystrokes and its output flow through it. (Can also tunnel ports, run a single command, copy files via scp/sftp.)

## 11. Testing & observability

### 186. Unit vs integration vs e2e — what each catches
**The testing pyramid** (many fast unit tests at the base, fewer integration, very few e2e at the top):
- **Unit** — one class/method **in isolation**, dependencies **mocked**. Fast, no Spring/DB. Catches **logic bugs** (does the transfer reject insufficient funds?). Misses: wiring, SQL, real integration behaviour.
- **Integration** — multiple real components together (controller→service→repository→**real Postgres via Testcontainers**, Spring context). Catches **wiring, JPA mapping, SQL, transaction/locking** bugs. Misses: full cross-system flows.
- **e2e** — the whole system from the outside (real API, real dependencies). Catches **end-to-end flow/config/deployment** issues. Slow, brittle, few of them.

**In NeoBank:** unit tests for service business rules (mocked repos), integration tests for the repository/locking/idempotency against real Postgres, a few e2e/API tests for the happy-path transfer flow. Each layer catches what the others can't: unit = logic, integration = real DB behaviour (e.g. the `FOR UPDATE` path H2 would lie about), e2e = the whole flow wired together.

### 187. Mockito: @Mock vs @Spy vs @MockBean; when/thenReturn vs doReturn; ArgumentCaptor
- **`@Mock`** — a full **fake**: all methods return defaults (null/0/empty) until stubbed. Use for pure unit tests.
- **`@Spy`** — wraps a **real object**; real methods run unless stubbed (partial mock). Use when you want mostly-real behaviour but override one method.
- **`@MockBean`** (Spring) — replaces a bean **in the Spring context** with a mock; for `@SpringBootTest`/slice tests where you want the wiring but a faked collaborator.
- **`when(x).thenReturn(y)` vs `doReturn(y).when(x)`:** `when/thenReturn` actually **calls** the method while stubbing — bad for **spies** (triggers real side effects) and **void** methods. `doReturn().when()` (and `doThrow`, `doNothing`) **doesn't call** the real method — use it for **spies, void methods, and to avoid side effects**.
- **`verify` + `ArgumentCaptor`:** assert a method was called and **capture the argument** to inspect it:
```java
verify(ledgerRepo).save(captor.capture());
assertThat(captor.getValue().getAmount()).isEqualByComparingTo("800");
```
My real usage: verify the notification publisher was called with the right event, capture the saved ledger entries to assert debit/credit amounts.

### 188. Testcontainers over H2? Cost? Keep suite fast?
**Why (Q58):** H2 ≠ Postgres — different SQL dialect, types, and **locking/concurrency** semantics, so a green H2 test can hide a production bug (e.g. my `FOR UPDATE` pessimistic-lock and Postgres-only features behave differently/unsupported on H2). Testcontainers runs the **real Postgres** in Docker → tests exercise real behaviour.

**Cost:** Docker must be available (CI + local), and container startup adds **seconds** of overhead.

**Keep it fast anyway:**
- **Reuse one container** across the whole suite (singleton container / `@Testcontainers` with static container) instead of per-test.
- Use **`@DataJpaTest` slices** where you don't need the full context.
- **Roll back** each test's transaction (or truncate) instead of recreating the schema.
- Keep most tests as **fast unit tests**; only repository/integration tests touch the container.
- Run integration tests in **parallel** where safe; reuse with Testcontainers' reuse flag locally.

### 189. Test code using current time? Random? Kafka producers?
- **Current time:** never call `LocalDateTime.now()` directly in logic — inject a **`Clock`** (`Clock.systemUTC()` in prod, `Clock.fixed(...)` in tests). Then time is deterministic and you can assert exact timestamps.
- **Random values:** inject the source of randomness (a `Random`/`RandomGenerator` or an id generator) so tests can supply a seeded/fixed instance, or assert on properties rather than exact values.
- **Kafka producers:** unit-test by **mocking** the `KafkaTemplate`/producer and `verify`ing the publish + payload (ArgumentCaptor). For integration, use an **embedded Kafka** (`@EmbeddedKafka`) or a Kafka **Testcontainer** and assert the consumer received the message. The principle throughout: **inject non-deterministic/external dependencies** so tests control them.

### 190. Flaky test? Causes/fixes. Deterministic pessimistic-lock test
**Flaky test:** passes sometimes, fails other times **without code changes** — it erodes trust in the suite (people start ignoring failures). **Causes & fixes:**
- **Timing/`Thread.sleep`** → use latches/awaitility/deterministic synchronization, not sleeps.
- **Test ordering / shared state** → isolate state, reset between tests, no inter-test dependencies.
- **Real time/random** → inject `Clock`/seed (Q189).
- **Concurrency races** → control thread scheduling (latches), assert invariants not exact interleavings.
- **External services/network** → mock or use containers; avoid hitting live systems.

**Deterministic pessimistic-lock test (Q59):** real Postgres (Testcontainers), two threads released **simultaneously** by a `CountDownLatch` to force contention, then assert the **invariant** ("exactly one transfer succeeds, balance never negative, debits=credits") rather than a specific timing. Run it repeatedly. You make it deterministic by asserting the **guaranteed outcome**, not a particular race result.

### 191. TDD — did you use it? When it helps / slows you
**Honest answer:** "I use TDD **selectively**, not religiously. For well-specified logic with clear inputs/outputs — like the transfer rules, balance validation, idempotency — I write the test first; it clarifies the spec and gives a safety net. For exploratory work where I'm still discovering the design (wiring, integrations, UI), I prototype first then add tests, because writing tests against a design I'm still changing wastes effort."

**Helps:** clarifies requirements, drives testable design, catches regressions early, gives confidence to refactor, prevents over-engineering (write only what passes the test).
**Slows you down:** when the design is uncertain/changing, for throwaway spikes, for hard-to-test boundaries (true integration), or when it leads to over-mocking that tests implementation not behaviour.

### 192. Metrics vs logs vs traces. p50/95/99 — why averages lie. RED vs USE
**Three pillars of observability:**
- **Metrics** — numeric, **aggregated** time-series (request rate, error %, latency, CPU). Cheap to store, great for dashboards/alerts. Tell you **something is wrong**.
- **Logs** — discrete, **timestamped events** with detail (an error + stack trace). Tell you **what happened** at a point.
- **Traces** — the path of **one request across services**, with timing per span (correlation/trace id). Tell you **where** the time/failure was in a distributed flow.
You use them together: a metric **alerts**, a trace **localizes**, logs give the **detail**.

**Percentiles — why averages lie:** latency is **long-tailed**. If 99 requests are 10ms and one is 5s, the **average is ~60ms** (looks fine) but a real user waited 5s. **p50** (median) = typical experience, **p95/p99** = the tail your unhappiest users feel. Average hides the tail; SLOs are written on percentiles. (Mention: average can be dominated by outliers *and* hide them depending on shape — either way it misleads.)

**RED vs USE (two dashboard philosophies):**
- **RED** (for **services/requests**): **Rate** (req/s), **Errors** (failed/s), **Duration** (latency distribution). My service dashboard (Q57).
- **USE** (for **resources**): **Utilization**, **Saturation** (queue/waiting), **Errors** — for CPU, memory, disk, network. 
Use RED for request-driven services, USE for the underlying resources.

### 193. Prometheus scraping (pull). Counter vs gauge vs histogram — which is latency?
**Pull model:** Prometheus **scrapes** (HTTP GET) a `/metrics` endpoint on each target at a fixed interval; targets just **expose** their current metrics, they don't push. Targets are found via **service discovery** or static config. Benefits: Prometheus controls load/timing, easy to tell if a target is **down** (scrape fails), no clients overwhelming a push gateway. (Short-lived jobs use a Pushgateway as the exception.)

**Metric types:**
- **Counter** — monotonically **increasing** value (total requests, total errors). You query its **rate** (`rate(...)`). Resets to 0 on restart.
- **Gauge** — a value that **goes up and down** (current memory, active connections, queue depth, temperature).
- **Histogram** — samples observations into **buckets** + a sum + count; lets you compute **percentiles** server-side (`histogram_quantile`). **Request latency is a histogram** (you want p95/p99 from it). (Summary is similar but computes quantiles client-side and can't be aggregated across instances — histogram is usually preferred.)

### 194. Design 3 alerts for NeoBank
Alert on **symptoms users feel**, sustained (avoid flapping), each **actionable**:
1. **High error rate** — `5xx rate > 5% over 5 min`. Why: users are getting failures right now; highest-priority page. Catches bad deploys, downstream outages.
2. **High latency (SLO breach)** — `p99 latency > 1s over 5 min`. Why: the app is degrading even if not erroring; users experience slowness/timeouts. Catches DB slowdowns, GC pauses, contention.
3. **Resource/dependency saturation** — pick the one that precedes outage: **DB connection pool exhausted** (e.g. `active/max > 90%`) or **Kafka consumer lag growing unbounded**. Why: a leading indicator that lets you act *before* users are impacted (notifications silently falling behind, or requests about to queue).
(Plus infra: host down, disk > 85%.) Philosophy: few, high-signal, symptom-based, with runbooks.

### 195. Failed transfer at 14:32 yesterday — find it across logs/metrics/traces
The **correlation-ID story:**
1. **Start from what you know:** the user/account id and time (14:32). Look up the **transfer id / correlation id** from the user's request (every request gets a correlation id propagated via MDC into logs and as a trace id).
2. **Metrics first** — check the dashboard around 14:32: was there an error spike, latency spike, a deploy, a dependency blip? Establishes context (isolated vs systemic).
3. **Logs** — search the **correlation id** in ELK/Kibana across services for that time window. Find the exact exception/stack trace and which component failed (e.g. `InsufficientFundsException`, a DB timeout, a lock wait).
4. **Trace** — pull the **distributed trace** for that id to see the request's path and **which span** failed/was slow (controller → service → DB → Kafka).
5. **Confirm root cause** and whether it's one user or a class of failures.
The whole thing hinges on a **correlation id threaded through logs + traces** so one query reconstructs a single request end to end (this is exactly what ELK gave me over grep, Q72).

## 12. System design & LLD

> **HLD framework to use every time:** (1) clarify functional + non-functional requirements, (2) estimate scale (QPS, storage), (3) define the API, (4) high-level architecture/data flow, (5) data model + storage choice, (6) deep-dive the hard part, (7) scale it (cache, shard, replicate, queue), (8) discuss trade-offs/bottlenecks. Don't jump to the diagram before requirements.

### HLD

### 196. Design a payment/wallet system
**Requirements:** transfer money between wallets; check balance; transaction history; **no double-spend, no lost money**; idempotent operations; auditable. Non-functional: **consistency > availability** (a bank prefers to reject than to be wrong), durability, reconciliation.

**Core design (this is NeoBank at scale):**
- **Double-entry ledger** — every movement = a debit row + a credit row in one transaction; balance derived/maintained from the ledger (Q31). Source of truth is the immutable ledger.
- **Atomicity** — debit + credit + idempotency record in **one DB transaction** → can't half-commit (Q29).
- **Concurrency** — **pessimistic row locks with deterministic lock ordering** to prevent overdraft and deadlock (Q26).
- **Idempotency** — `Idempotency-Key` stored in the same DB, replay returns the original result (Q30) — payments **will** be retried.
- **Consistency over availability** — choose CP: prefer to reject during partitions rather than risk inconsistent balances.
- **Reconciliation** — periodically recompute balances from the ledger and compare to snapshots; reconcile against external payment processors; alert on any mismatch.
- **Scale:** shard the ledger by account id (Q148); read replicas for history (with read-your-writes for balance, Q149); async notifications via Kafka + outbox.
```
API → Transfer Service (tx: idempotency → lock accounts (ordered) →
       validate balance → write ledger DR+CR → update balance → commit)
   → outbox → Kafka → notifications / analytics
Reconciliation job: SUM(ledger) vs balance snapshot → alert on drift
```

### 197. Design a URL shortener
**Requirements:** `POST /shorten {longUrl}` → short code; `GET /{code}` → redirect. Scale: **read-heavy** (far more redirects than creations), low latency, billions of URLs.

- **Encoding:** map a unique id to a short code via **base62** (`[a-zA-Z0-9]`) — 7 chars ≈ 3.5 trillion combos. Two id strategies: a **global counter / id-generator** (e.g. a ranged ticket server or Snowflake-like id) base62-encoded → no collisions; or **hash (MD5/SHA) + take N chars** → must **handle collisions** (retry with more chars / check-and-set).
- **Collisions:** with a counter, none. With hashing, on insert collision, regenerate. Use the DB unique constraint as the guard.
- **301 vs 302:** **301 (permanent)** is cached by browsers/proxies → fewer hits to your service but you **lose click analytics** and can't change the target. **302 (temporary)** routes every click through you → enables analytics + editable targets, at higher load. Most shorteners use **302** for analytics.
- **Storage:** a key-value store (`code → longUrl`) — fits NoSQL/KV well; reads dominate.
- **Cache:** Redis in front for hot codes (the popularity is heavily skewed) → most redirects served from cache.
- **Scale reads:** CDN/edge cache for popular links, read replicas, KV store that scales horizontally.

### 198. Design a distributed rate limiter as a service
**From in-process to distributed:** the limit must hold across **all app instances**, so state lives in **Redis** (shared, atomic).
- **Algorithm:** **token bucket** (allows bursts, smooth average) or **sliding-window log/counter** (precise). Token bucket: store `tokens` + `lastRefill` per key; on each request, refill based on elapsed time, decrement if available.
- **Race conditions:** the read-modify-write of the bucket must be **atomic** — do it in a **Redis Lua script** (or `INCR`+`EXPIRE` for fixed window) so concurrent requests across instances can't double-spend tokens.
- **Fail-open vs fail-closed:** if **Redis is down**, do you allow or block? **Fail-open** (allow) protects availability — preferred for non-critical limits so a limiter outage doesn't take down the app. **Fail-closed** (block) for security-critical limits (e.g. login). State the choice explicitly.
- **Keying:** per user / API key / IP; return **429 + Retry-After + X-RateLimit-*** headers (Q170).
- **Scale:** Redis cluster, local in-process pre-check to reduce Redis hits for the hottest keys, sharded counters for hot keys.

### 199. Design a notification service
**Requirements:** send notifications (push/email/SMS) reliably; multiple channels; user preferences; dedup; retries; priorities. (Maps to my Kafka consumers.)
- **Ingest → queue:** producers publish notification events to **Kafka**; the service consumes asynchronously (decouples senders from delivery).
- **Fan-out:** one event → multiple channels based on user **preferences** (a preferences store: which channels, quiet hours, opt-outs).
- **Channel workers:** separate consumers per channel (email/SMS/push) that call providers; scale independently.
- **Priorities:** separate topics/queues for high vs low priority (OTP vs marketing) so urgent ones aren't stuck behind bulk.
- **Dedup / idempotency:** each notification has an **event id**; consumers dedupe (at-least-once delivery, Q50) so a user doesn't get the same alert twice.
- **Retries + DLQ:** transient provider failures → retry with backoff (retry topic); permanent failures → **DLQ** + alert (Q157).
- **Templating, rate limiting per user, delivery tracking/status.**

### 200. Design video streaming end to end (100x scale)
**Requirements:** upload, process to adaptive formats, stream globally with low latency, resume watching, metadata/search. (My streaming project scaled.)
- **Upload:** client gets a **presigned S3 URL**, uploads **directly to S3** (chunked/multipart for large files) → no app-server bottleneck (Q65). Emit `video.uploaded` to Kafka.
- **Transcoding pipeline:** a fleet of workers (FFmpeg) consume upload events, transcode to **multiple bitrates** and segment into **HLS/DASH** (manifest + segments), write back to S3. CPU-heavy → autoscale workers; this is the bottleneck at scale (Q71).
- **Delivery:** **CDN (CloudFront)** in front of S3 serves segments from **edge locations** near users → low latency, offloads origin. Player does **adaptive bitrate** (picks rendition by bandwidth).
- **Metadata:** document store (Mongo) for video metadata, relational for users/subscriptions; **Redis** caches hot/trending metadata (Q68/69).
- **Resume watching:** store per-user playback position keyed by (user, video); update periodically; read on play.
- **Scale:** CDN for read bandwidth, sharded metadata, async processing via Kafka, search via Elasticsearch, multi-region.

### 201. Design WhatsApp/chat
- **Connections:** **WebSockets** (persistent, bidirectional) for real-time delivery; clients hold a connection to a gateway server. A **presence/connection registry** (which user is on which server) routes messages.
- **Message flow:** sender → gateway → **message service** persists the message → routes to recipient's gateway (or stores if offline) → push when they reconnect.
- **Delivery receipts:** sent → delivered (reached device) → read; track per-message status, update sender.
- **Online status (presence):** heartbeats; store last-seen; publish presence changes (careful with the fan-out cost).
- **Message ordering:** per-conversation ordering via a **sequence number / logical timestamp** per chat (not wall-clock); client orders by it.
- **Offline:** store-and-forward — persist undelivered messages, deliver on reconnect.
- **Scale:** partition by conversation/user, a queue/stream for fan-out (group chats), push-notification service for offline users.

### 202. Design a news feed
- **Push (fan-out on write):** when a user posts, write it into all followers' precomputed feeds (fast reads, expensive writes). 
- **Pull (fan-out on read):** build the feed at read time by querying followees (cheap writes, expensive reads).
- **Hybrid (the real answer):** push for most users, **pull for celebrities** — the **celebrity problem** is that fanning a celeb's post to 100M followers on write is infeasible, so their posts are pulled and merged at read time. 
- **Ranking:** chronological vs ML-ranked (engagement signals); compute a score, sort.
- **Caching:** Redis for hot feeds; precompute top-N; paginate with cursors.
- **Storage:** posts in a scalable store, a feed/timeline service, a graph of follows.

### 203. Design BookMyShow / ticket booking
**The crux is seat locking — reuses my pessimistic-locking knowledge.**
- **Flow:** browse shows → select seats → **hold/lock** seats temporarily → pay → confirm.
- **Seat locking:** when a user selects seats, **lock** them (status `HELD` with a **short TTL**, e.g. 5–10 min) so no one else can grab them. Implement via a DB row lock / status + expiry, or a Redis lock with TTL. On payment success → `BOOKED`; on timeout/abandon → auto-release back to `AVAILABLE`.
- **No double-booking:** the lock + a **unique constraint** on (show, seat) status ensures two users can't book the same seat — exactly the concurrency control from NeoBank (`SELECT … FOR UPDATE` on the seat rows, or atomic compare-and-set in Redis).
- **Consistency:** prefer rejecting a double-book over allowing it (CP).
- **Scale:** partition by show/venue; the contention is per-show (a hot release) → handle the hot partition (queue users, virtual waiting room).

### 204. Building blocks to explain cold
- **Consistent hashing:** map nodes and keys onto a hash ring; a key goes to the next node clockwise. **Adding/removing a node only remaps ~1/N of keys** (not everything, as plain `hash % N` would). **Virtual nodes** smooth out load imbalance. Used for sharding/caches/DHTs.
- **CAP:** during a **network partition** you must choose **Consistency** (reject/wait to stay correct — CP) or **Availability** (serve possibly-stale data — AP). It's really about **behaviour during partitions**; when there's no partition you can have both C and A. "CP vs AP" describes what the system does when the network splits.
- **Quorum reads/writes:** with N replicas, require W writes + R reads such that **W + R > N** → read and write sets overlap → you read the latest write. Tunable consistency (Dynamo-style).
- **Leader election (concept):** replicas agree on one **leader** to coordinate writes; if it dies, the rest elect a new one (via consensus — Raft/Paxos/ZooKeeper). Avoids split-brain.
- **Bloom filter:** a probabilistic set with **no false negatives, possible false positives** — "definitely not present" or "maybe present." Used to avoid expensive lookups (cache penetration, DB existence checks).
- **CDC / outbox:** **Change Data Capture** streams DB changes (from the WAL) to other systems. **Outbox** writes events to a table in the same transaction as the business change, then relays them — solves the **dual-write** problem (Q34) for reliable event publishing.
- **Backpressure:** when a consumer can't keep up, signal upstream to **slow down** (bounded queues, rejection, flow control) instead of buffering unboundedly until OOM (ties to Q100's bounded queue).

### LLD / OOD

### 205. Design a parking lot
**Entities:** `ParkingLot` → `Level`s → `ParkingSpot`s (with `SpotType`: compact/large/handicap/EV). `Vehicle` (abstract) → `Car`/`Bike`/`Truck` (with size). `Ticket` (entry time, spot). `ParkingLot` assigns a spot to a vehicle.
**Key OOD choices:**
- **Polymorphism:** `Vehicle` hierarchy; a spot `canFit(vehicle)`.
- **Strategy for pricing/spot-assignment** (extensibility requirement): `PricingStrategy` interface (hourly, flat, daypass) and `SpotAssignmentStrategy` (nearest, by type) so new pricing/assignment rules are **new classes**, not edits (Open/Closed).
- **Concurrency:** assigning a spot must be thread-safe (two cars, one spot) — synchronize/lock the spot selection.
```
ParkingLot{ park(v): spot = assignmentStrategy.find(v); ticket = new Ticket(v, spot); }
           { unpark(ticket): fee = pricingStrategy.price(ticket); free(spot); }
PricingStrategy ← HourlyPricing, FlatPricing
Vehicle ← Car, Bike, Truck
```

### 206. Splitwise / elevator / vending machine / Snake & Ladder
- **Splitwise:** model **balances as a graph** (who owes whom). `User`, `Expense` (payer, participants, split strategy — equal/exact/percentage → **Strategy pattern**), and a **debt simplification** algorithm that nets out cycles (minimize transactions) — e.g. compute each person's net balance, then greedily settle creditors against debtors.
- **Elevator:** a **state machine** (`IDLE`, `MOVING_UP`, `MOVING_DOWN`, `DOORS_OPEN`) + a **scheduling strategy** (SCAN/LOOK — serve requests in the current direction first). `Elevator`, `Request`, `Controller` dispatching among multiple elevators.
- **Vending machine:** classic **State pattern** — `NoCoinState`, `HasCoinState`, `DispensingState`, `SoldOutState`; each state handles `insertCoin`/`selectProduct`/`dispense` differently and transitions to the next. Cleaner than giant if/else on a status field.
- **Snake & Ladder:** `Board` with snakes/ladders as a map `position → newPosition`, `Player`s, `Dice`, a game loop advancing players and applying jumps; first to 100 wins.

### 207. SOLID — definition + a violation you fixed, per letter
- **S — Single Responsibility:** a class has one reason to change. *Fix:* I had a service doing business logic **and** building HTTP responses; I split response/DTO mapping out so each changes independently.
- **O — Open/Closed:** open for extension, closed for modification. *Fix:* interest calculation was an `if/else` on account type; I replaced it with the **Strategy** interface so a new type adds a class, not an edit (Q22).
- **L — Liskov Substitution:** subtypes must be usable wherever the base is, without breaking behaviour. *Fix:* a subclass that threw on an inherited method (violating the contract); I redesigned the hierarchy (or used composition) so substitutes honour the base contract.
- **I — Interface Segregation:** many small interfaces beat one fat one. *Fix:* a bloated `Repository` interface forced implementers to stub unused methods; I split it into focused interfaces.
- **D — Dependency Inversion:** depend on abstractions, not concretions. *Fix:* a service `new`-ed a concrete `EmailSender`; I injected a `NotificationSender` **interface** (DI) so it's swappable/testable.

### 208. Design patterns + where they exist in Spring/Kafka/your code
- **Strategy** — interchangeable algorithms behind an interface. *Where:* my interest calculation; Spring's `Resource`/`PlatformTransactionManager` strategies.
- **Builder** — step-wise construction of complex/immutable objects. *Where:* my `Transaction.builder()`; `UriComponentsBuilder`, Lombok `@Builder`, Stream `Collectors`.
- **Factory** — encapsulate object creation. *Where:* Spring **`BeanFactory`/`ApplicationContext`** create beans; `Calendar.getInstance()`.
- **Singleton** — one instance. *Where:* Spring beans are **singleton-scoped** by default (container-managed singletons).
- **Observer** — subscribers react to events. *Where:* Spring **`ApplicationEvent`/`@EventListener`**; **Kafka consumers** reacting to published events.
- **Adapter** — make incompatible interfaces work together. *Where:* Spring MVC **`HandlerAdapter`**; `HandlerInterceptorAdapter`.
- **Decorator** — wrap to add behaviour without changing the class. *Where:* `@Transactional`/AOP **proxies** decorate beans; Java IO (`BufferedReader` wraps `Reader`).
- **Proxy** — a stand-in controlling access. *Where:* Spring AOP / `@Transactional` / `@Cacheable` use **JDK/CGLIB proxies** (Q116).

### 209. Thread-safe Singleton; why enum is better; why DI made singletons obsolete
**Thread-safe Singleton (best classic forms):**
```java
// 1. Bill Pugh / holder idiom — lazy, thread-safe, no synchronization cost
class Singleton {
  private Singleton(){}
  private static class Holder { static final Singleton INSTANCE = new Singleton(); }
  static Singleton get(){ return Holder.INSTANCE; }   // class loaded lazily, JVM guarantees safety
}
// 2. Double-checked locking with volatile (Q103) — if you need runtime params
```
**Why enum singleton is better** (Effective Java): `enum Singleton { INSTANCE; }` is **inherently thread-safe** (JVM guarantees single instantiation), **serialization-safe** for free (ordinary singletons can be duplicated via deserialization unless you handle `readResolve`), and **reflection-proof** (you can't reflectively instantiate an enum). Concise and bulletproof.

**Why DI made singletons mostly obsolete:** the classic Singleton pattern (a global static `getInstance()`) introduces **global state, hidden dependencies, and hard-to-test code** (you can't substitute it). With **dependency injection**, the container creates **one instance and injects it** wherever needed — you get the "one instance" benefit **without** the global static, with explicit dependencies and easy mocking in tests. So in Spring you almost never write the Singleton pattern by hand; you declare a singleton-scoped **bean**.

## 13. Behavioral & scenario

> **STAR** = **S**ituation (context) → **T**ask (your responsibility) → **A**ction (what *you* did, "I" not "we") → **R**esult (outcome, ideally with a number + what you learned). Keep each story to ~90 seconds. The scenario/debugging answers below are technical and *can* be given fully; the behavioral ones need *your* real stories — use the structure.

### Universal

### 210. Tell me about yourself (90 seconds)
Same as Q1 but tighter, ending on **why this company**:
> "I'm a backend engineer who started in frontend during my internship, deliberately moved to backend because I'm drawn to how systems handle data, concurrency, and reliability. At TCS I build Java/Spring services for the Barclays account, where I learned production discipline in a regulated environment. To go deeper I built NeoBank — a banking backend with a double-entry ledger, pessimistic-locked transfers, idempotency, and Kafka/Redis — which is where my depth in transactions and concurrency comes from. I'm interested in [company] because [specific: the scale of payments you handle / your engineering culture / the problems your team owns]."

### 211. Why leaving TCS / why our company?
**Why leaving** (pull, not push, Q9): want deeper hands-on backend ownership and the specific problems this team works on. **Why this company** — research it: name a concrete product/engineering trait. *Stripe:* "your API design and developer experience are the gold standard, and idempotency — which I implemented in NeoBank — is literally your invention." *JPMC/Goldman/Barclays:* "I already work in banking tech and want to go deeper at a firm where engineering is core." *Amazon:* "the ownership culture and scale." Always one company-specific sentence — never reusable boilerplate.

### 212. A deployment that went wrong — what did you do?
**STAR template (use your real incident):**
> **S:** "During a release of [service], we noticed [errors/latency] right after deploy." **T:** "I was [part of the on-call/the deployer] and needed to restore service fast." **A:** "First I checked whether to **roll back or investigate** — since users were impacted, I rolled back to the last good version to stop the bleeding, *then* investigated. The root cause was [config mismatch / missing migration / bad query]. I fixed it, re-tested, and redeployed." **R:** "Service was restored in [time]; afterward I added [a test/guardrail/alert] so that class of failure can't reach prod again." 
Key signals: **mitigate first, investigate second**, calm under pressure, and a **preventive follow-up**.

### 213. Hardest bug you've debugged
Pick one with a **root-cause twist** + a measurement. Examples to adapt: an **N+1** that only showed under load (found via slow query log → fixed with JOIN FETCH, latency dropped); a **memory leak** climbing to OOM every few hours (heap dump → static collection → fixed); a **race condition** in concurrent transfers (reproduced deterministically with a latch → lock ordering fix). Structure: symptom → how you narrowed it → the non-obvious root cause → fix → verification.

### 214. Disagreed with a senior / a time you were wrong
**Disagreement:** show you disagree **with data, respectfully, then commit.** "I thought approach X was riskier; I raised it with evidence [a benchmark/a failure mode], we discussed, and [we adjusted / I deferred to their context and it worked out]." **Were wrong:** show humility + learning. "I pushed [a change] confident it was fine; it caused [issue]. I owned it immediately, fixed it, and learned to [add a test / check assumptions]." Both test **ego vs. team** — admitting wrong scores points.

### 215. Learned something fast
**Your frontend→backend pivot is the gift here.** "I had a frontend background but needed to deliver backend work. I structured my learning — built NeoBank to force myself through real problems (transactions, concurrency, JPA), read deeply, and applied it immediately. Within [time] I was productive on Spring services at TCS." Shows self-direction + ability to ramp.

### 216. Automated something nobody asked you to
Tie to the resume's deployment automation: "Deployments involved manual steps nobody owned; I wasn't asked to fix it, but I built a pipeline stage that automated [the build/deploy], which cut effort and removed a class of human error." Signals **ownership / bias for action**.

### 217. Prioritize when everything is urgent / missed a deadline
**Prioritize:** "I rank by **impact and blast radius** — what's breaking for users or blocking others goes first; I communicate trade-offs to stakeholders rather than silently dropping things." **Missed deadline:** own it honestly — "I underestimated [X]; as soon as I saw the slip I flagged it early with a revised estimate and a plan, rather than surprising people at the deadline. I learned to break work down and surface risk sooner."

### 218. 3 years / salary expectations
**3 years:** "Growing into a strong senior backend engineer — deep ownership of services, mentoring, and contributing to design decisions, ideally in [domain]." **Salary (early rounds):** deflect politely — "I'd like to learn more about the role and scope first; I'm confident we can find a fair number aligned with market and my experience. Do you have a band for this level?" Research bands beforehand; don't anchor low in round one.

### Amazon LP mapping

### 219. Two stories per principle
Map your real experiences to each LP — have **two** each:
- **Ownership:** "the deployment pipeline wasn't formally my job, but it was hurting the team, so I fixed it" (Q216).
- **Customer Obsession:** a time you pushed back on a decision for the end user's benefit (e.g. insisted on validating an input that would have produced a wrong balance).
- **Dive Deep:** your **EXPLAIN ANALYZE** index investigation and the **p95 measurement** story — show you go to data, not assumptions.
- **Bias for Action:** shipped a fix with imperfect info to stop user pain, then iterated.
- **Learn & Be Curious:** **NeoBank itself** — you built it to learn production patterns nobody assigned.
- **Earn Trust:** admitted a mistake to your team and fixed it (Q214).
- **Deliver Results:** the **2h→15min** pipeline story with numbers.
- **Insist on Highest Standards:** your testing/coverage stance — meaningful tests on critical paths, not vanity coverage (Q13).
Each as a tight STAR; lead with "I," quantify the result.

### Banking-specific

### 220. Why banking/fintech?
**Your Barclays exposure makes this authentic:** "I've worked in banking tech at TCS, so I've seen what makes it different and interesting — the **cost of a wrong transaction** is real money and trust, so correctness, **auditability**, and **change control** matter more than anywhere. I find that constraint motivating, and I deliberately built NeoBank around exactly those hard problems — ledgers, idempotency, consistency. Fintech is where backend rigor actually counts."

### 221. Software for a bank vs a startup?
Speak from TCS experience: "In a bank, **correctness and compliance dominate over speed**. There are **audit trails** for every change, the **four-eyes principle** (changes reviewed/approved by another person), **release windows** and change-control rather than deploy-whenever, strict access controls, and a lower risk appetite. A startup optimizes for speed and iteration and tolerates more risk. Both are valid — banking taught me discipline I'd carry anywhere: think about failure modes, auditability, and rollback *before* shipping."

### 222. Asked to deploy a risky change on Friday by a senior
**Integrity + escalation judgment:** "I'd voice the concern clearly and specifically — *why* I think it's risky and what could go wrong — and propose a safer path (deploy Monday with the team around, add a feature flag, more testing, a rollback plan). If the senior still wants to proceed, I'd make sure the **risk is documented** and, if it's serious enough, **escalate** through the proper channel rather than silently complying or flatly refusing. The goal is to protect the system and customers while respecting the chain — disagree, document, escalate if needed, then follow the agreed decision."

### 223. Integrity probes (approve PR unread / spot a balance data issue)
- **Approve a PR without reading it:** "I wouldn't. An approval is a statement that I reviewed it; rubber-stamping defeats the purpose and could let a bug into a banking system. I'd tell them I'll review it properly and prioritize it — I'm happy to be fast, not happy to be fake."
- **You notice a customer-balance data issue no one else spotted:** "I'd **raise it immediately** through the right channel — it affects customer money, which is the most serious category. I'd document what I found with evidence, not stay quiet because it's awkward or 'not my area.' In banking, surfacing a correctness/customer issue is exactly the behaviour that builds trust." These test whether you'll do the right thing under social pressure — answer with unambiguous integrity.

### Scenario / debugging drills

### 224. p95 jumped 80ms → 2s after a deploy
**State your order out loud:**
1. **Decide rollback vs investigate:** users are impacted → if the deploy is the obvious suspect, **roll back first** to restore service, then investigate with the bad version in a safe environment. (Mitigate, then diagnose.)
2. **Check the deploy diff** — what changed? New query, new dependency, config, a removed index, a new N+1?
3. **Metrics** — is it all endpoints or one? CPU/memory/GC? DB time vs app time? (Localize the layer.)
4. **DB slow-query log** — a new/changed query or a missing index (very common cause).
5. **Thread dump** if CPU-bound or blocked (lock contention, connection-pool exhaustion).
6. **Confirm root cause, fix forward, add a guardrail** (a perf test / alert).
The signal: **mitigate first**, then a **systematic top-down** localization.

### 225. EC2 CPU 100%, requests timing out — diagnose live
**Order: top → thread dump → GC → code.**
1. **`top`/`htop`** — is it the Java process? One core or all? (`top -H -p <pid>` shows per-thread CPU.)
2. **Identify the hot threads** — note the high-CPU thread IDs, convert to hex, take a **`jstack <pid>`** thread dump, find those thread IDs → see exactly what code is spinning (an infinite loop? a hot regex? a busy-wait?).
3. **Check GC** — if CPU is burning in GC, look at **GC logs / `jstat -gcutil`**: constant **full GCs** mean memory pressure (a near-OOM thrashing the collector) → heap dump for a leak (Q107).
4. **Correlate with metrics/recent deploy** — did load spike or did code change?
5. **Fix:** the code path (loop/algorithm), tune GC/heap, or scale out; short-term, restart/roll back to restore service.

### 226. Duplicate debit notifications but balances correct — where look?
**This is the Kafka at-least-once story.** Balances correct ⇒ the **ledger/transaction logic is fine**; the duplication is in the **notification path**. Kafka delivers **at-least-once**, so if the notification consumer processed an event but **crashed before committing the offset** (or a rebalance occurred), it **reprocesses** → duplicate notification, but the idempotent/ledger write didn't double. **Where to look:** consumer offset-commit timing, recent rebalances/restarts, and whether the consumer is **idempotent**. **Fix:** dedupe notifications on the **event id** (a processed-ids set) so reprocessing doesn't re-send (Q50). The tell: the *side effect* (notification) duplicated but the *transactional* state (balance) didn't — classic at-least-once + non-idempotent consumer.

### 227. Fast query now slow; nothing deployed. What changed?
Nothing in code → something in **data or environment**:
- **Data growth past an index tipping point** — the table grew and the planner **flipped from an index scan to a seq scan** (or a join order changed) because the cost crossed a threshold; or a previously-selective filter is now less selective.
- **Stale statistics / plan flip** — autovacuum/ANALYZE hasn't run, so the planner's row estimates are wrong → bad plan. (`ANALYZE` the table; check `EXPLAIN` plan vs before.)
- **Index bloat / missing index maintenance** (Postgres bloat from dead tuples, Q145) → `VACUUM`.
- **Lock contention** — another long transaction holding locks, or more concurrency now.
- **Parameter sniffing / cache** differences, or the working set no longer fits in memory (more disk IO).
**Diagnose:** `EXPLAIN ANALYZE` now vs the expected plan, check table size, last analyze/vacuum, and current locks/load.

### 228. Disk fills on DB server at 2am — what breaks first, what do you do?
**What breaks first:** the **database can't write** — transactions fail (Postgres can't extend files / write WAL), so **writes error out** (and Postgres may refuse new connections or shut down to protect data); the app's write endpoints start failing while reads might limp along briefly. WAL archiving stalls.
**What I do:**
1. **Confirm & locate:** `df -h` to see the full mount, `du -sh *` to find the culprit — usually **WAL/transaction logs**, **runaway query temp files**, or **logs** that grew.
2. **Free space safely:** rotate/compress/delete **old application logs**, clear safe temp files. **Don't** blindly delete WAL — that can corrupt the DB; fix the cause (a stuck replication slot or archiver preventing WAL cleanup is a classic).
3. **Mitigate:** add disk / expand the volume (EBS resize) if available.
4. **Restore service**, then **root-cause** (why did it fill — log rotation off? a replication slot retaining WAL? a huge import?) and **add an alert at 80%** so it never reaches full again (Q194).

### 229. Memory climbs to OOM every ~6 hours — find the leak
**Heap-dump workflow (Q107):**
1. **Confirm it's a leak:** the heap graph shows a **rising sawtooth** — post-GC baseline keeps climbing until OOM at a regular interval ⇒ steady accumulation, not a spike.
2. **Capture a heap dump** near the peak: `jmap -dump:live,format=b,file=heap.hprof <pid>`, and set **`-XX:+HeapDumpOnOutOfMemoryError`** so the next OOM auto-dumps.
3. **Analyze in Eclipse MAT** — dominator tree + "leak suspects": which object type retains the most, and the **GC-root retention path** keeping it alive.
4. **Usual culprits:** an unbounded **static/`@Component` collection or cache** with no eviction, **ThreadLocal** not removed in pooled threads, **unclosed resources/connections**, listeners/sessions never released.
5. **Fix** (bound the cache / remove the ThreadLocal / close resources) and **verify** the heap baseline is now flat under the same load.

### 230. Kafka consumer lag growing unbounded — diagnose
Lag grows when **production rate > consumption rate**. Narrow it:
1. **Is it all partitions or a few?** A few lagging partitions → uneven keys/hot partition or one stuck consumer. All → systemic.
2. **Slow consumer?** Check processing time per message — a slow downstream (DB/external call), GC pauses, or under-provisioned consumers. Fix: optimize processing, increase consumers (up to #partitions), increase partitions, batch.
3. **Poison message?** A message at the head failing and retrying forever blocks the partition (head-of-line) → lag climbs on that partition. Fix: retry topic + **DLQ** (Q157).
4. **Rebalance storm?** Frequent rebalances (consumers exceeding `max.poll.interval.ms`, flapping) mean consumers spend time rebalancing not consuming → check consumer-group logs; tune `max.poll.records`/poll interval, fix long processing.
5. **Did production spike** or a consumer instance die? Check producer rate and consumer health.
**Order:** check lag per partition + consumer health → processing time → poison/DLQ → rebalance frequency → scale.

## 14. Company → round structure (how to prepare per company)

This section is strategy, not Q&A. The table in `interview-questions.md` maps each company to its loop and where its questions concentrate. How to *use* it:

- **Google / Meta / Uber** — **DSA dominates** (and system design for Uber even at junior). Your project/§2 is a quick pitch, not the main event. Spend prep time on data structures & algorithms (arrays, strings, trees, graphs, DP, two-pointers, sliding window) and, for Uber, §12 HLD. Behavioral is lighter (Meta) or bar-raiser style (Uber).

- **Amazon** — **Leadership Principles in every round** + DSA + sometimes LLD. Prepare **2 STAR stories per LP** (Q219) and §12 LLD (parking lot, etc.). Every behavioral answer must map to an LP and use "I."

- **Stripe** — **practical coding** (build a small working thing, tests matter) + a dedicated **API design round** + an integration/debugging round. Your edge: §9 (REST/idempotency — their invention, Q165), §2 idempotency story, §11 testing/debugging. Less whiteboard DSA, more "can you build correct, tested software."

- **JPMC / Goldman / Barclays (banks)** — **Java/Spring/SQL rapid-fire** + project deep-dive + **banking scenario/values**. Goldman goes **deep on concurrency (§4) and live SQL (§7)**. Drill §4–§7 until instant, §2 (NeoBank), and §13 banking/integrity (Q220–223). Barclays adds a values/integrity interview — answer with unambiguous integrity.

- **Microsoft** — balanced **DSA + design + behavioral**, friendlier pace. Cover §4, §12, and the §2 project deep-dive.

- **Accenture/Capgemini-tier** — **MCQ fundamentals + resume walk + HR**. Focus on §1 (resume traps), §4 basics, and flashcards of core definitions. Lower depth, broader fundamentals.

- **Netflix** — effectively senior-only; skip for now.

**Universal prep loop (from the questions file):**
1. **Before any interview:** re-drill **§1 (traps)**, **§2 (NeoBank flagship)**, and the **company's row** above.
2. Practice §12 HLD/LLD **aloud**, 45 min each — talking is a different skill than knowing.
3. Have a friend pick **10 random questions across sections** — real interviews don't go in order.
4. Move every miss into flashcards; the goal is recall under pressure, not recognition.

**The meta-rule for everything in this file:** lead with the one-line answer, then go one level deeper than asked, and tie it to *your* concrete work (NeoBank/TCS/streaming) wherever possible — depth + ownership is what separates "I read this" from "I built this."
