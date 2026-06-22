# Redis & Caching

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

# Interview questions

## Q159: Redis: why is single-threaded Redis fast? Data structures + one real use each. Your rate limiter in Redis — which structure?

### Answer

**Question:** Redis: why is single-threaded Redis fast? Data structures + one real use each. Your rate limiter in Redis — which structure?

Explain from first principles under **Redis & Caching**: define terms, walk through mechanism step-by-step, give BankStack or Streamflix example if applicable, note production edge cases. Avoid one-line answers — interviewers want to hear you think aloud.

---

## Q160: Eviction policies — which one for your cache and why? maxmemory hit during peak: what happens?

### Answer

**Question:** Eviction policies — which one for your cache and why? maxmemory hit during peak: what happens?

Explain from first principles under **Redis & Caching**: define terms, walk through mechanism step-by-step, give BankStack or Streamflix example if applicable, note production edge cases. Avoid one-line answers — interviewers want to hear you think aloud.

---

## Q161: Cache-aside vs read-through vs write-through vs write-behind. Walk your invalidation race and the fix (delete-after-commit, short TTL safety net, or versioned keys).

### Answer

**Cache-aside** is the most common application-managed pattern: read from cache; on miss, load from DB, populate cache, return. On write, update DB then **delete** cache key (not update cache — avoids stale complex objects).

**Race:** Thread A writes DB, Thread B reads old cache before A deletes — brief stale read. Mitigations: delete cache **after** commit; short TTL as safety net; versioned cache keys (`balance:{id}:v{version}`).

**BankStack resume note:** balance caching planned P2 — not in repo today. **Streamflix:** Redis caches HLS manifests (master 10m, child 2m TTL); segments via presigned MinIO URLs, not Redis.

---

## Q162: Hot key problem. Cache penetration vs stampede vs avalanche — mitigation for each.

### Answer

**Question:** Hot key problem. Cache penetration vs stampede vs avalanche — mitigation for each.

Explain from first principles under **Redis & Caching**: define terms, walk through mechanism step-by-step, give BankStack or Streamflix example if applicable, note production edge cases. Avoid one-line answers — interviewers want to hear you think aloud.

---

## Q163: Redis persistence (RDB vs AOF) — does your cache need it? Redis as a distributed lock — why is naive SETNX risky (expiry vs crash, fencing tokens)?

### Answer

**Question:** Redis persistence (RDB vs AOF) — does your cache need it? Redis as a distributed lock — why is naive SETNX risky (expiry vs crash, fencing tokens)?

Explain from first principles under **Redis & Caching**: define terms, walk through mechanism step-by-step, give BankStack or Streamflix example if applicable, note production edge cases. Avoid one-line answers — interviewers want to hear you think aloud.

---
