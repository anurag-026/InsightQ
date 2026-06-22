# Interview Prep — In-Depth Topic Guides

Study guides written as **continuous explanations** (not layered Short/Detailed/Deep Dive templates). Each file is one topic you can read start to finish.

## Files

| File | What's inside |
|------|----------------|
| [bankstack.md](bankstack.md) | MockBank architecture, bill-pay saga, money, Auth0, fintech Q&A |
| [streamflix.md](streamflix.md) | Video platform architecture, upload/transcode/HLS/SSE/K8s Q&A |
| [java.md](java.md) | Core Java + **internals deep dives** (HashMap, JVM, concurrency) |
| [spring.md](spring.md) | Spring Boot, JPA, REST + **@Transactional internals** |
| [kafka.md](kafka.md) | Kafka, outbox, saga, idempotency (BankStack + Streamflix) |
| [redis.md](redis.md) | Caching, pub/sub, rate limiting |
| [postgres.md](postgres.md) | SQL, MVCC, indexes, isolation |
| [microservices.md](microservices.md) | Patterns, trade-offs, Feign, DB-per-service |
| [security.md](security.md) | JWT, OAuth2, Auth0, zero-trust |
| [devops.md](devops.md) | Docker, K8s, CI/CD, TCS/Barclays ops |
| [system-design.md](system-design.md) | HLD/LLD practice problems |
| [behavioral.md](behavioral.md) | Resume traps, STAR stories, TCS experience |

**Note:** Your resume may say "NeoBank" — it is the same project as **BankStack/MockBank** in these docs.

## Suggested order

1. **bankstack.md** + **streamflix.md** (your projects)
2. **java.md** + **spring.md** (bank interview staples)
3. **kafka.md** + **postgres.md** + **redis.md**
4. **microservices.md** + **security.md** + **devops.md**
5. **system-design.md** + **behavioral.md**

## Regenerate

```powershell
python interview-prep/scripts/build_all.py
```
