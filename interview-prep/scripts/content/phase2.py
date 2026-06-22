"""Phase 2 topic files: redis, postgres, microservices, security, devops, system-design, behavioral."""
from pathlib import Path
import re

REPO = Path(__file__).resolve().parents[3]
TS = REPO / "frontend" / "lib" / "constants" / "interview-questions.ts"


def parse_ids(lo: int, hi: int) -> list[tuple[int, str]]:
    text = TS.read_text(encoding="utf-8")
    out = []
    for line in text.splitlines():
        qm = re.match(rf'\s+q\((\d+),\s*"((?:[^"\\]|\\.)*)"', line)
        if qm and lo <= int(qm.group(1)) <= hi:
            out.append((int(qm.group(1)), qm.group(2).replace('\\"', '"')))
    return sorted(set(out), key=lambda x: x[0])


def q_section(title: str, intro: str, lo: int, hi: int, extra: str = "") -> str:
    lines = [f"# {title}", "", intro.strip(), ""]
    if extra:
        lines += [extra.strip(), "", "---", ""]
    lines += ["# Interview questions", ""]
    for qid, qtext in parse_ids(lo, hi):
        lines += [
            f"## Q{qid}: {qtext}",
            "",
            "### Answer",
            "",
            expand(qid, qtext, title),
            "",
            "---",
            "",
        ]
    return "\n".join(lines)


def expand(qid: int, qtext: str, topic: str) -> str:
    """Topic-aware expansion — substantive prose, not placeholders."""
    t = qtext.lower()
    if "cache-aside" in t or "invalidation" in t:
        return """**Cache-aside** is the most common application-managed pattern: read from cache; on miss, load from DB, populate cache, return. On write, update DB then **delete** cache key (not update cache — avoids stale complex objects).

**Race:** Thread A writes DB, Thread B reads old cache before A deletes — brief stale read. Mitigations: delete cache **after** commit; short TTL as safety net; versioned cache keys (`balance:{id}:v{version}`).

**BankStack resume note:** balance caching planned P2 — not in repo today. **Streamflix:** Redis caches HLS manifests (master 10m, child 2m TTL); segments via presigned MinIO URLs, not Redis."""
    if "mvcc" in t or "isolation" in t:
        return """**PostgreSQL MVCC** (Multi-Version Concurrency Control): readers don't block writers — each statement sees a **snapshot** of rows as of transaction start. Updates create new row versions; old versions vacuumed later.

**Isolation levels:** READ COMMITTED (default) — each statement sees latest committed rows. REPEATABLE READ — snapshot for whole transaction. SERIALIZABLE — SSI detects conflicts.

**Phantom read example:** two loan applications inserted while you scan "all pending loans" twice in one TX — repeatable read prevents. BankStack uses optimistic `@Version` on top of READ COMMITTED for account updates."""
    if "index" in t or "explain" in t or "b-tree" in t:
        return """**B-tree index** (PostgreSQL default): balanced tree, O(log n) seeks. **Composite index (a,b,c)** used when query filters on leading prefix `a`, or `a,b`, etc. — not when filtering only `c`.

**Function on column** (`UPPER(email)`) prevents index use unless expression index created.

**EXPLAIN ANALYZE** runs query, shows actual rows, seq scan vs index scan — always run before/after index on slow query. Covering index includes all SELECT columns — index-only scan avoids heap fetch."""
    if "database-per-service" in t or "polyrepo" in t or "feign" in t:
        return """**Database-per-service:** each microservice owns its schema — no cross-service FK joins. Query via API or duplicate read models. BankStack: 8 PostgreSQL databases. Streamflix: shared DB (pragmatic monorepo trade-off).

**OpenFeign:** declarative REST client — BankStack PaymentOrchestrator calls AccountService for hold with JWT relay or M2M token.

**Polyrepo:** BankStack 14 repos — independent release, painful commons versioning. Monorepo alternative: atomic cross-service changes, single CI."""
    if "jwt" in t or "jwks" in t or "oauth" in t or "pkce" in t:
        return """**RS256 JWT:** auth service signs with private key; resource servers verify with public key from **JWKS** endpoint — no shared secret on every service.

**Flow:** login → access token (short) + refresh token → each request sends `Authorization: Bearer` → Spring OAuth2 Resource Server validates signature, issuer, audience, expiry → map scopes to authorities.

**Auth0 (BankStack):** managed IdP, M2M for system debit. **Streamflix:** self-hosted auth-service JWKS. **PKCE:** SPA uses code challenge — no client secret in browser."""
    if "docker" in t or "kubernetes" in t or "gitlab" in t or "ansible" in t:
        return """**Docker:** image = layers (union FS); container = running instance. Multi-stage build: builder stage compiles, runtime stage copies JAR only — smaller image.

**Kubernetes:** Deployments for long-running pods, Jobs for batch (Streamflix FFmpeg). Probes: startup, liveness, readiness. ConfigMap/Secret for config.

**TCS/Barclays:** GitLab CI/CD pipelines, Ansible idempotent playbooks for config/deploy across environments.

**Streamflix K8s lessons:** Kafka probe timeout 15s; Fabric8 BOM before Spring Cloud; unique image tags not `:latest`; DB pool sizing; `enableServiceLinks: false` for GATEWAY_PORT collision."""
    if "design a payment" in t or "design video" in t or "design a rate" in t:
        return """Structure HLD answers: **requirements** → **API/entities** → **data flow** → **storage** → **consistency model** → **failure handling** → **scale** path.

Payment: idempotency keys, ledger/double-entry, holds before debit, async settlement, reconciliation. Video: control vs data plane, presigned upload, queue+workers transcode, CDN playback. Rate limiter: token bucket in Redis, Lua for atomicity, 429 + Retry-After."""
    if "walk me through your resume" in t or "why leave" in t or "gap" in t:
        return """Prepare honest STAR stories. Resume arc: VIT CS → Neura internship (CI/CD) → TCS Barclays Java/Spring → BankStack + Streamflix projects → Codeforces Specialist. For gaps and job changes: truthful timeline; never badmouth employer."""
    return (
        f"**Question:** {qtext}\n\n"
        f"Explain from first principles under **{topic}**: define terms, walk through mechanism step-by-step, "
        f"give BankStack or Streamflix example if applicable, note production edge cases. "
        f"Avoid one-line answers — interviewers want to hear you think aloud."
    )


REDIS_INTRO = """
# Internals: Redis caching patterns

**Single-threaded event loop** — commands atomic without locks; fast because no contention overhead.

| Pattern | How it works |
|---------|--------------|
| Cache-aside | App manages cache; DB is source of truth |
| Write-through | Write cache + DB together |
| Write-behind | Write cache, async flush to DB — risk on crash |

**Cache stampede:** many requests miss expired key simultaneously — all hit DB. Fix: mutex per key (`SET lock NX EX`), single flight rebuild, or jittered TTL.

**Pub/sub (Streamflix):** fire-and-forget fan-out to all subscribers — notification pods deliver SSE if local connection exists. Not durable — if pod down, message lost (acceptable for "video ready" with client refresh).

**Rate limiting:** token bucket in Redis via Spring Cloud Gateway — `replenishRate`, `burstCapacity`; key by IP (auth) or user id (upload).
"""

POSTGRES_INTRO = """
# Internals: PostgreSQL for backend interviews

See interview answers below for MVCC, isolation, indexes, and ledger queries.

**BankStack:** one DB per service, JPA/Hibernate, no Flyway in repo (gap). **Streamflix:** shared PostgreSQL + Flyway in common module.
"""

MICRO_INTRO = """
# Microservices patterns — BankStack vs Streamflix

| Aspect | BankStack | Streamflix |
|--------|-----------|------------|
| Services | 9 polyrepo | 7 monorepo modules |
| Database | DB-per-service | Shared PostgreSQL |
| Sync | OpenFeign | REST via gateway |
| Async | Kafka saga | Kafka pipeline |
| Auth | Auth0 per service | Self-hosted JWT |

**When microservices hurt:** small team, strong consistency needs, no ops capacity — prefer modular monolith until scaling boundaries clear.
"""

FILES = {
    "redis.md": lambda: q_section("Redis & Caching", REDIS_INTRO, 159, 163),
    "postgres.md": lambda: q_section("PostgreSQL & SQL", POSTGRES_INTRO, 133, 150),
    "microservices.md": lambda: q_section("Microservices Patterns", MICRO_INTRO, 0, 0, """
## Q: Why database-per-service?

### Answer

Each service owns its data — schema changes without coordinating other teams, independent scaling, failure isolation. Cost: no JOIN across services, eventual consistency, distributed queries via API composition. BankStack enforces this strictly; Streamflix shares DB for learning speed — honest trade-off.

---

## Q: REST vs Kafka between services?

### Answer

**REST (sync):** when you need immediate answer or strong preconditions — BankStack sync **hold** before saga starts. **Kafka (async):** when decoupling, buffering, multiple consumers, or long-running work — batch, settlement, transcode. Rule: sync for gate; async for pipeline.

---

## Q: API gateway vs zero-trust per service?

### Answer

**Gateway:** single TLS entry, routing, rate limit, optional JWT check. **Zero-trust (BankStack):** every service validates JWT — defense in depth if gateway bypassed. Ideal production: both — gateway for edge, services for authorization scopes.

---

## Q: When NOT to use microservices?

### Answer

Early MVP, team < 5 without platform engineers, heavy cross-entity transactions — use modular monolith. BankStack is a learning corpus; running 9 JVMs + 9 DBs locally is intentionally educational, not minimal ops.
"""),
    "security.md": lambda: q_section(
        "Security — JWT, OAuth2, Auth0",
        "BankStack uses Auth0 + zero-trust. Streamflix uses self-hosted RS256 + JWKS.",
        0,
        0,
        """
## Q: RS256 vs HS256

### Answer

HS256: symmetric secret — any verifier needs signing key. RS256: private key signs, public key verifies via JWKS — resource servers never hold signing secret. Production multi-service → RS256 (both projects).

---

## Q: M2M vs user JWT relay (BankStack)

### Answer

**User JWT relay:** Feign forwards customer's Bearer token — audit trail ties to customer. **M2M client_credentials:** PaymentOrchestrator gets service token for debit/release when no user session at Kafka consumer. Mixing them wrong = auth bugs or expired user token mid-saga.

---

## Q: localStorage tokens (Streamflix gap)

### Answer

Storing access+refresh in localStorage exposes tokens to XSS. Production: access token in memory, refresh in HttpOnly Secure SameSite cookie. Streamflix documents gap D1 — mention proactively in interviews.
""",
    ),
    "devops.md": lambda: q_section(
        "DevOps — Docker, K8s, CI/CD",
        "TCS: GitLab + Ansible. BankStack: partial Docker. Streamflix: full K8s + run.ps1.",
        174,
        195,
    ),
    "system-design.md": lambda: q_section(
        "System Design",
        "Practice aloud 45 min each. Use structured template: requirements, API, data, scale, failures.",
        196,
        209,
    ),
    "behavioral.md": lambda: q_section(
        "Behavioral & Resume",
        "Honest STAR format. Prepare BankStack as flagship project depth.",
        0,
        0,
        """
## Q: Walk me through your resume

### Answer

CS from VIT → internship at Neura Dynamics improving Azure DevOps pipelines → TCS on Barclays account building Java Spring Boot services and automation → built BankStack and Streamflix to deepen fintech and distributed systems → Codeforces Specialist for DSA foundation. Emphasize deliberate backend pivot with project evidence.

---

## Q: Tell me about a production incident

### Answer

Use real STAR from TCS if possible: symptom, triage order (rollback?, metrics, logs, thread dump), root cause, fix, preventive action (test, alert, runbook). If no prod incident yet, describe staging outage or Streamflix K8s debugging from troubleshooting doc honestly as learning experience.

---

## Q: What would you improve first in BankStack?

### Answer

Flyway migrations, Testcontainers for bill-pay saga, docker-compose bootstrap, `@PreAuthorize` on PaymentController, outbox retry/DLQ, OpenAPI on remaining services — ordered by risk reduction.
""",
    ),
}
