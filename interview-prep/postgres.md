# PostgreSQL & SQL

# Internals: PostgreSQL for backend interviews

See interview answers below for MVCC, isolation, indexes, and ledger queries.

**BankStack:** one DB per service, JPA/Hibernate, no Flyway in repo (gap). **Streamflix:** shared PostgreSQL + Flyway in common module.

# Interview questions

## Q133: Second-highest salary (3 ways: subquery, window, LIMIT/OFFSET).

### Answer

**Question:** Second-highest salary (3 ways: subquery, window, LIMIT/OFFSET).

Explain from first principles under **PostgreSQL & SQL**: define terms, walk through mechanism step-by-step, give BankStack or Streamflix example if applicable, note production edge cases. Avoid one-line answers — interviewers want to hear you think aloud.

---

## Q134: Department-wise max/top-3 salaries (window functions: ROW_NUMBER vs RANK vs DENSE_RANK — explain the difference).

### Answer

**B-tree index** (PostgreSQL default): balanced tree, O(log n) seeks. **Composite index (a,b,c)** used when query filters on leading prefix `a`, or `a,b`, etc. — not when filtering only `c`.

**Function on column** (`UPPER(email)`) prevents index use unless expression index created.

**EXPLAIN ANALYZE** runs query, shows actual rows, seq scan vs index scan — always run before/after index on slow query. Covering index includes all SELECT columns — index-only scan avoids heap fetch.

---

## Q135: Find duplicate emails; delete duplicates keeping lowest id.

### Answer

**Question:** Find duplicate emails; delete duplicates keeping lowest id.

Explain from first principles under **PostgreSQL & SQL**: define terms, walk through mechanism step-by-step, give BankStack or Streamflix example if applicable, note production edge cases. Avoid one-line answers — interviewers want to hear you think aloud.

---

## Q136: Employees earning more than their manager (self-join).

### Answer

**Question:** Employees earning more than their manager (self-join).

Explain from first principles under **PostgreSQL & SQL**: define terms, walk through mechanism step-by-step, give BankStack or Streamflix example if applicable, note production edge cases. Avoid one-line answers — interviewers want to hear you think aloud.

---

## Q137: Running balance per account ordered by date (window SUM — directly your ledger!).

### Answer

**Question:** Running balance per account ordered by date (window SUM — directly your ledger!).

Explain from first principles under **PostgreSQL & SQL**: define terms, walk through mechanism step-by-step, give BankStack or Streamflix example if applicable, note production edge cases. Avoid one-line answers — interviewers want to hear you think aloud.

---

## Q138: Customers with no transactions in last 30 days (LEFT JOIN ... IS NULL vs NOT EXISTS — which is faster and why?).

### Answer

**Question:** Customers with no transactions in last 30 days (LEFT JOIN ... IS NULL vs NOT EXISTS — which is faster and why?).

Explain from first principles under **PostgreSQL & SQL**: define terms, walk through mechanism step-by-step, give BankStack or Streamflix example if applicable, note production edge cases. Avoid one-line answers — interviewers want to hear you think aloud.

---

## Q139: Monthly transaction volume and amount, including months with zero (calendar table / generate_series concept).

### Answer

**Question:** Monthly transaction volume and amount, including months with zero (calendar table / generate_series concept).

Explain from first principles under **PostgreSQL & SQL**: define terms, walk through mechanism step-by-step, give BankStack or Streamflix example if applicable, note production edge cases. Avoid one-line answers — interviewers want to hear you think aloud.

---

## Q140: Given your ledger table, write: current balance of an account; top 5 accounts by outflow this month.

### Answer

**Question:** Given your ledger table, write: current balance of an account; top 5 accounts by outflow this month.

Explain from first principles under **PostgreSQL & SQL**: define terms, walk through mechanism step-by-step, give BankStack or Streamflix example if applicable, note production edge cases. Avoid one-line answers — interviewers want to hear you think aloud.

---

## Q141: Explain all isolation levels with the anomaly each prevents. What's PostgreSQL's default? What's a phantom read concretely in your loans table?

### Answer

**PostgreSQL MVCC** (Multi-Version Concurrency Control): readers don't block writers — each statement sees a **snapshot** of rows as of transaction start. Updates create new row versions; old versions vacuumed later.

**Isolation levels:** READ COMMITTED (default) — each statement sees latest committed rows. REPEATABLE READ — snapshot for whole transaction. SERIALIZABLE — SSI detects conflicts.

**Phantom read example:** two loan applications inserted while you scan "all pending loans" twice in one TX — repeatable read prevents. BankStack uses optimistic `@Version` on top of READ COMMITTED for account updates.

---

## Q142: How does a B-tree index work? Why does `WHERE UPPER(email) = ...` skip your index? Function-based indexes.

### Answer

**B-tree index** (PostgreSQL default): balanced tree, O(log n) seeks. **Composite index (a,b,c)** used when query filters on leading prefix `a`, or `a,b`, etc. — not when filtering only `c`.

**Function on column** (`UPPER(email)`) prevents index use unless expression index created.

**EXPLAIN ANALYZE** runs query, shows actual rows, seq scan vs index scan — always run before/after index on slow query. Covering index includes all SELECT columns — index-only scan avoids heap fetch.

---

## Q143: Composite index (a,b,c): which WHERE clauses can use it?

### Answer

**B-tree index** (PostgreSQL default): balanced tree, O(log n) seeks. **Composite index (a,b,c)** used when query filters on leading prefix `a`, or `a,b`, etc. — not when filtering only `c`.

**Function on column** (`UPPER(email)`) prevents index use unless expression index created.

**EXPLAIN ANALYZE** runs query, shows actual rows, seq scan vs index scan — always run before/after index on slow query. Covering index includes all SELECT columns — index-only scan avoids heap fetch.

---

## Q144: Covering index / index-only scan. Why not index everything? (Write amplification.)

### Answer

**B-tree index** (PostgreSQL default): balanced tree, O(log n) seeks. **Composite index (a,b,c)** used when query filters on leading prefix `a`, or `a,b`, etc. — not when filtering only `c`.

**Function on column** (`UPPER(email)`) prevents index use unless expression index created.

**EXPLAIN ANALYZE** runs query, shows actual rows, seq scan vs index scan — always run before/after index on slow query. Covering index includes all SELECT columns — index-only scan avoids heap fetch.

---

## Q145: MVCC in PostgreSQL — how do readers avoid blocking writers? What's VACUUM for?

### Answer

**PostgreSQL MVCC** (Multi-Version Concurrency Control): readers don't block writers — each statement sees a **snapshot** of rows as of transaction start. Updates create new row versions; old versions vacuumed later.

**Isolation levels:** READ COMMITTED (default) — each statement sees latest committed rows. REPEATABLE READ — snapshot for whole transaction. SERIALIZABLE — SSI detects conflicts.

**Phantom read example:** two loan applications inserted while you scan "all pending loans" twice in one TX — repeatable read prevents. BankStack uses optimistic `@Version` on top of READ COMMITTED for account updates.

---

## Q146: WHERE vs HAVING. INNER vs LEFT vs FULL join — predict row counts. UNION vs UNION ALL.

### Answer

**Question:** WHERE vs HAVING. INNER vs LEFT vs FULL join — predict row counts. UNION vs UNION ALL.

Explain from first principles under **PostgreSQL & SQL**: define terms, walk through mechanism step-by-step, give BankStack or Streamflix example if applicable, note production edge cases. Avoid one-line answers — interviewers want to hear you think aloud.

---

## Q147: Normalization 1NF→3NF→BCNF using your NeoBank schema. Give one deliberate denormalization and its justification.

### Answer

**Question:** Normalization 1NF→3NF→BCNF using your NeoBank schema. Give one deliberate denormalization and its justification.

Explain from first principles under **PostgreSQL & SQL**: define terms, walk through mechanism step-by-step, give BankStack or Streamflix example if applicable, note production edge cases. Avoid one-line answers — interviewers want to hear you think aloud.

---

## Q148: Sharding vs partitioning vs replication. How would you shard the ledger table — by what key, and what query becomes painful?

### Answer

**Question:** Sharding vs partitioning vs replication. How would you shard the ledger table — by what key, and what query becomes painful?

Explain from first principles under **PostgreSQL & SQL**: define terms, walk through mechanism step-by-step, give BankStack or Streamflix example if applicable, note production edge cases. Avoid one-line answers — interviewers want to hear you think aloud.

---

## Q149: Read replica lag: a user transfers money then immediately checks balance on a replica — what can go wrong and how do you fix it (read-your-writes)?

### Answer

**Question:** Read replica lag: a user transfers money then immediately checks balance on a replica — what can go wrong and how do you fix it (read-your-writes)?

Explain from first principles under **PostgreSQL & SQL**: define terms, walk through mechanism step-by-step, give BankStack or Streamflix example if applicable, note production edge cases. Avoid one-line answers — interviewers want to hear you think aloud.

---

## Q150: When MongoDB over PostgreSQL? Schema design differences (embedding vs referencing) — justify your streaming project's metadata-in-Mongo choice.

### Answer

**Question:** When MongoDB over PostgreSQL? Schema design differences (embedding vs referencing) — justify your streaming project's metadata-in-Mongo choice.

Explain from first principles under **PostgreSQL & SQL**: define terms, walk through mechanism step-by-step, give BankStack or Streamflix example if applicable, note production edge cases. Avoid one-line answers — interviewers want to hear you think aloud.

---
