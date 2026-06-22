# Microservices Patterns

# Microservices patterns — BankStack vs Streamflix

| Aspect | BankStack | Streamflix |
|--------|-----------|------------|
| Services | 9 polyrepo | 7 monorepo modules |
| Database | DB-per-service | Shared PostgreSQL |
| Sync | OpenFeign | REST via gateway |
| Async | Kafka saga | Kafka pipeline |
| Auth | Auth0 per service | Self-hosted JWT |

**When microservices hurt:** small team, strong consistency needs, no ops capacity — prefer modular monolith until scaling boundaries clear.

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

---

# Interview questions
