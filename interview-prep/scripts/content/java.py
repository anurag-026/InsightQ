# Core Java interview content — in-depth prose answers

INTERNALS = r"""
# Internals deep dive: HashMap

Understanding HashMap internals is one of the most common Java interview topics. A HashMap stores key-value pairs in an array of **buckets**. Each bucket can hold multiple entries when keys collide.

## How put() works

1. Compute `hash = key.hashCode()` (spread with `(h = key.hashCode()) ^ (h >>> 16)` in JDK 8+ to reduce clustering).
2. Bucket index: `(n - 1) & hash` where `n` is table length (always a power of two).
3. Walk the bucket chain comparing `hash` and `equals()` on keys.
4. If key exists, replace value; else insert new `Node` (key, value, hash, next).
5. If size exceeds `capacity * loadFactor` (default 0.75), **resize** to double capacity and rehash all entries.

## Collisions and treeification (Java 8+)

Before Java 8, long chains in one bucket degraded to O(n). Since Java 8, when a bucket's linked list exceeds **8** nodes, it converts to a **red-black tree** (if table length ≥ 64). Below 6 nodes it untreeifies back to a list. Worst-case get/put becomes O(log n) instead of O(n).

## equals/hashCode contract

If two objects are equal per `equals()`, they **must** have the same `hashCode()`. If you violate this, equal keys can land in different buckets — `get()` returns null even though `put()` succeeded. HashSet is backed by HashMap; same rule applies.

## Interview gotchas

- **Null key:** one null key allowed (bucket 0). Null values allowed.
- **Not thread-safe:** use `ConcurrentHashMap` for concurrency.
- **Iteration order** is undefined; use `LinkedHashMap` for insertion order, `TreeMap` for sorted keys.

---

# Internals deep dive: ConcurrentHashMap

ConcurrentHashMap (CHM) allows concurrent reads and writes without locking the entire map.

## Java 7 vs Java 8+

- **Java 7:** segment array — each segment is a small HashMap with its own ReentrantLock. Concurrency level = number of segments.
- **Java 8+:** segments removed. Uses **CAS** (Compare-And-Swap) on bucket heads for uncontended writes, and **synchronized** on the first node of a bucket when CAS fails or tree operations are needed.

## get() visibility

Reads usually require no lock — volatile reads of table array and Node fields provide visibility (happens-before via volatile semantics on table reference updates).

## size() and aggregation

`size()` is approximate under concurrency — it sums per-bin counts which may change mid-read. For strict counts, external synchronization or `mappingCount()` with understanding of weak consistency.

## When to use

Shared caches, rate-limit counters, in-memory registries in multi-threaded servers. Not a replacement for Redis when you need TTL, pub/sub, or cross-JVM consistency.

---

# Internals deep dive: JVM memory and G1 GC

## Memory areas

| Area | Stores | Notes |
|------|--------|-------|
| **Stack** (per thread) | Frames, local primitives, object references | Fast, thread-private |
| **Heap** | All Java objects, arrays | Shared; GC target |
| **Metaspace** (Java 8+) | Class metadata | Replaced PermGen; can grow, `-XX:MaxMetaspaceSize` |

For `Account a = new Account()`: reference `a` on stack; `Account` object on heap; class `Account` in metaspace.

## Generations (G1 and generational collectors)

Most objects die young. Heap split into **Young** (Eden + Survivors) and **Old**. Minor GC copies live objects from Eden; after several survivals, promoted to Old. **Major/Full GC** is costlier — tune to avoid frequent full pauses.

## G1 (Garbage-First)

Default on many JDK 17+ installs. Divides heap into **regions**. Prioritizes regions with most garbage. Target pause time `-XX:MaxGCPauseMillis` (default 200ms). Good for multi-GB heaps on servers.

## OutOfMemoryError types

- **Java heap space:** objects cannot be allocated — leak or undersized heap.
- **Metaspace:** too many classes loaded (dynamic proxies, Groovy, hot reload).
- **Unable to create native thread:** thread explosion.

## Diagnosing leaks

1. `jcmd <pid> GC.heap_dump` or `-XX:+HeapDumpOnOutOfMemoryError`
2. Open in Eclipse MAT / VisualVM — dominator tree, who retains the most bytes
3. Common culprits: static collections, ThreadLocal not removed in pools, unclosed streams, cached entries without eviction

---

# Internals deep dive: Concurrency essentials

## synchronized

Acquires monitor lock on object. **Instance method** locks `this`; **static method** locks the Class object; **block** locks the object in parentheses. Reentrant — same thread can enter again.

## volatile

Guarantees **visibility** (read sees latest write) and **ordering** for the volatile field. Does **not** make `count++` atomic (read-modify-write is three steps). Fix: `AtomicInteger`, synchronized block, or `LongAdder` under contention.

## happens-before

Rules that make writes visible without data races: unlock→lock, volatile write→volatile read, thread start/join, etc. **Double-checked locking** for singleton requires `volatile` on instance field (or use enum singleton / holder idiom).

## Thread pools

`ExecutorService` with bounded queue + explicit `corePoolSize` / `maximumPoolSize`. **Unbounded queue** + fixed core = max threads never grow beyond core — common misconfiguration. IO-bound: more threads than CPUs; CPU-bound: ~CPU count.

## Deadlock prevention

Lock ordering: BankStack/NeoBank transfer example — always lock account with **lower UUID first** when debiting two accounts in one transaction. Alternative: `tryLock` with timeout and backoff.

## CompletableFuture

`supplyAsync` for value-producing tasks, `thenCompose` for chaining async steps, `exceptionally` / `handle` for errors. Use explicit executor — not always `ForkJoinPool.commonPool()` for blocking IO.

---

# Internals deep dive: PriorityQueue

PriorityQueue is a **binary min-heap** stored in an array. Parent at index `i` has children at `2i+1` and `2i+2`.

- **offer** / **poll**: O(log n) — sift up/down to restore heap property.
- **peek**: O(1) — root is minimum.

**Critical interview point:** iterating with enhanced-for does **not** return elements in sorted order. The backing array is not sorted — only the heap invariant holds (parent ≤ children). To process in order: repeatedly `poll()` until empty, or use `stream().sorted()` (O(n log n)).

For max-heap, pass `Comparator.reverseOrder()` to constructor.

---

# Internals deep dive: equals vs ==

- **`==`**: reference equality for objects (same heap address); value equality for primitives.
- **`equals()`**: logical equality — override for value types. Default in Object compares references like `==`.

For `String`, `equals` compares character content; `==` compares references. Never use `==` for String content unless you intentionally mean interned literals.

When overriding `equals`, override `hashCode` consistently. IDE/generate or `Objects.hash(fields)`.
"""


def answer(qid: int, text: str) -> str:
    """Return in-depth prose for a Java question."""
    t = text.lower()
    answers = {
        73: """When you compare objects in Java, **`==`** checks whether two references point to the **same object** on the heap (or compares primitive values bit-for-bit). **`equals()`** checks **logical equality** — whether two objects represent the same value according to class definition.

The **`equals/hashCode` contract** (from Object specification):
1. Reflexive: `x.equals(x)` is true.
2. Symmetric: if `x.equals(y)` then `y.equals(x)`.
3. Transitive, consistent, and `null` comparison returns false.

If you override `equals()` and **not** `hashCode()`, equal objects can have different hash codes. **`HashMap`** places entries by hash bucket: `get()` uses hash to find bucket, then equals to find node. Violating the contract means you `put(k, v)` but `get(k)` returns null — classic interview bug.

**Fix:** always override both; use `Objects.equals(a, b)` for null-safe field comparison. For JPA entities, many teams use **business key or id-only equals** after persistence to avoid session issues with lazy proxies.""",

        74: """**Strings are immutable** in Java — internal char/byte array cannot change after construction. Reasons: (1) **String pool** — literals and `intern()` can share storage; (2) **Security** — class names, network paths passed as Strings cannot be mutated by callers; (3) **Thread safety** — immutable objects need no locks.

**String pool:** literal `"hello"` lives in pool; `new String("hello")` creates separate heap object unless interned.

**StringBuilder vs StringBuffer:** both mutable. **StringBuilder** — not synchronized, use in single-thread code. **StringBuffer** — synchronized, legacy. String concatenation in loop with `+` compiles to StringBuilder but creates many temporaries — use explicit StringBuilder in hot paths.

Since Java 9, **compact strings** use byte[] + coder (Latin1 vs UTF-16). **Text blocks** (Java 15+) for multiline literals.""",

        83: """See **Internals deep dive: HashMap** above for full walkthrough of put/get, load factor 0.75, resize, and treeification at 8 nodes.

Summary for interview: array of buckets → hash index → chain or tree → equals match. JDK 8 treeification prevents hash collision DoS degrading to linked list O(n).""",

        85: """See **ConcurrentHashMap** internals above. Contrast:

| Class | Thread-safe? | Mechanism |
|-------|--------------|-----------|
| HashMap | No | — |
| Hashtable | Yes | Lock entire map (legacy) |
| Collections.synchronizedMap | Yes | Wrap every method |
| ConcurrentHashMap | Yes | CAS + bin synchronized (Java 8+) |

CHM does not lock whole map on read — high concurrency for caches and counters.""",

        94: """A **process** has isolated memory; **threads** share process heap but have own stacks. Creating threads via `new Thread()` is expensive (OS scheduling, stack allocation).

**ExecutorService** maintains a **thread pool** — amortizes creation cost, bounds concurrency, provides queue + rejection policies. Prefer `ExecutorService` over raw threads.

**Callable** vs **Runnable:** Callable returns value and throws checked exceptions; used with `Future` / `submit()`.""",

        96: """**volatile** ensures a write by one thread is visible to reads by others (happens-before). It does **not** compound atomicity: `count++` is read, increment, write — another thread can interleave.

Three fixes for `count++`:
1. `synchronized` block or method
2. `AtomicInteger.incrementAndGet()`
3. `LongAdder` under high contention (striped cells)

Use volatile for **flags** (shutdown requested) or **double-checked locking** singleton with volatile reference field.""",

        97: """**Deadlock** requires four Coffman conditions: mutual exclusion, hold-and-wait, no preemption, circular wait.

Break **circular wait** with **lock ordering**: in fund transfer, debit accounts in fixed order (e.g. sort account IDs). If thread 1 locks A then B and thread 2 locks B then A, deadlock possible. Same order globally prevents cycle.

**tryLock** with timeout: attempt locks in order, release partial on failure. Database deadlocks: Postgres detects cycle and aborts one transaction — retry with backoff.""",

        105: """See **JVM memory and G1 GC** internals section. Stack holds frames and references; heap holds objects; metaspace holds class metadata. Minor GC in young generation; promotion to old generation; G1 targets pause times by collecting garbage-rich regions first.""",

        106: """**Generational hypothesis:** most objects die young. Young GC (minor) is frequent and fast; old generation collections are rarer and slower.

**G1** divides heap into equal-sized regions, tracks per-region garbage, collects regions that reclaim most space first while respecting `-XX:MaxGCPauseMillis`.

**OOM heap:** leak or heap too small — heap dump with MAT. **OOM metaspace:** too many class loaders / dynamic classes — common with hot redeploy or excessive CGLIB proxies.""",

        75: """**Abstract class** can have state (fields), constructors, and both abstract and concrete methods. **Interface** traditionally was pure contract; since Java 8 interfaces can have `default` and `static` methods.

Use **abstract class** when subclasses share significant common code/state (template method pattern). Use **interface** when defining a capability multiple unrelated classes implement (`Comparable`, `Runnable`). Prefer **composition over inheritance** when behavior can be delegated to a helper — avoids fragile base classes.

Java allows a class to **implement multiple interfaces** but extend only one class.""",

        76: """**Checked exceptions** must be declared or caught (extends Exception, not RuntimeException) — e.g. IOException. **Unchecked** (RuntimeException and Error) — compiler does not force handling.

Philosophy today: use unchecked for most application exceptions; checked exceptions clutter APIs and leak abstraction (every layer wraps SQLException). BankStack uses domain runtime exceptions mapped by `GlobalExceptionHandler` to HTTP status + `ErrorResponse` envelope.

**try-with-resources** (Java 7+): `try (Connection c = ...) { }` auto-closes resources implementing `AutoCloseable` — suppresses secondary exceptions properly. Always prefer over manual finally-close.""",

        77: """**final** variable: assign once (must be before use for locals). **final method**: cannot override. **final class**: cannot extend (String, Integer).

**finally** block runs after try/catch (almost always) — used for cleanup; can mask exception if finally throws.

**finalize()** deprecated — unreliable GC callback; use try-with-resources or Cleaner.

**Static methods** are not overridden — **hidden** in subclass if same signature. **Instance methods** are **overridden** based on runtime type (virtual dispatch).""",

        78: """**Composition** = "has-a" — class holds reference to collaborator and delegates behavior. **Inheritance** = "is-a" — subclass extends parent.

Prefer composition when behavior varies independently (Strategy pattern). Example: interest calculation strategy injected into account service instead of subclassing `SavingsAccount` / `CurrentAccount` for every rate rule.

Composition makes testing easier — mock the collaborator. Inheritance couples you to parent implementation changes.""",

        79: """Make class immutable: (1) final class, (2) final fields, (3) no setters, (4) defensive copies of mutable fields in constructor/getters, (5) don't leak `this` during construction.

**Why for concurrency:** immutable objects are inherently thread-safe — no locks needed when sharing across threads (e.g. Money amount value object with BigDecimal field).

`String`, integer wrappers, and **records** are immutable by design.""",

        80: """Java is **always pass-by-value**. For objects, the **reference value** is copied — both parameters point to same object, so mutating object state through reference is visible to caller; **reassigning** parameter to new object does not affect caller's variable.

```java
void reassign(String s) { s = "b"; }  // caller unchanged
void mutate(int[] a) { a[0] = 9; }   // caller sees change
```""",

        86: """**fail-fast** iterators (ArrayList, HashMap) throw `ConcurrentModificationException` if collection structurally modified during iteration (except iterator's own remove) — detected via modCount.

**fail-safe** iterators (ConcurrentHashMap keySet, CopyOnWriteArrayList) iterate snapshot — no CME but may not see latest updates.

Single-threaded CME happens if you remove from list while enhanced-for looping — use iterator.remove() or removeIf.""",

        87: """**HashSet** backed by HashMap (dummy PRESENT value). **LinkedHashMap** maintains insertion/access order with extra links — O(1) ops, slight memory cost. **TreeMap** red-black tree — O(log n), sorted by key or Comparator.

**LRU cache:** `LinkedHashMap` with `accessOrder=true`, override `removeEldestEntry` when size > capacity — O(1) get/put; or Caffeine library in production.""",

        88: """**Comparable** natural ordering (`compareTo`) — TreeMap/TreeSet use this. **Comparator** external strategy — multiple sort orders.

If Comparator inconsistent with equals (equal objects compare non-zero), TreeSet/TreeMap behavior breaks — duplicates or missing elements.""",

        89: """See **Internals deep dive: PriorityQueue** above.""",

        90: """**Streams** (Java 8+) are lazy functional pipelines over data. **Intermediate ops** (map, filter, sorted) return Stream and fuse; **terminal op** (collect, reduce, forEach) triggers execution.

**map** transforms each element; **flatMap** maps to stream and flattens one level — e.g. `orders.stream().flatMap(o -> o.getLines().stream())`.

Lazy evaluation means short-circuit ops (findFirst) may not process entire source.""",

        91: """Example grouping with sum:
```java
Map<Type, BigDecimal> sums = txns.stream()
  .collect(Collectors.groupingBy(Transaction::getType,
    Collectors.reducing(BigDecimal.ZERO, Transaction::getAmount, BigDecimal::add)));
```
Downstream collector runs per group — efficient single pass.""",

        92: """**Optional** models absent/present without null. Use `orElseGet(() -> load())` for lazy default — `orElse(load())` always calls load(). Never `get()` without `isPresent()` or `orElseThrow` — use `ifPresent`, `map`, `flatMap` instead.

Don't use Optional for fields/parameters everywhere — overhead and serialization noise; best for return types.""",

        93: """**parallelStream()** uses ForkJoinPool.commonPool() — splits data for parallel CPU work. Bad when: (1) task is IO-bound, (2) dataset small (overhead wins), (3) shared mutable state, (4) order-sensitive side effects. Good: heavy pure computation on large in-memory collections.""",

        95: """**synchronized instance method** locks `this`. **synchronized static** locks Class object. **synchronized(obj)** block locks `obj`.

Same thread can re-enter (reentrant lock). Contention serializes threads — keep synchronized blocks short; don't call external services while holding lock.""",

        98: """**ReentrantLock** vs synchronized: Lock offers **tryLock(timeout)**, **lockInterruptibly**, optional **fairness** queue. Must unlock in finally. Use when you need timed attempt or interruptible lock acquisition — e.g. transfer with tryLock both accounts in order.""",

        99: """**Producer-consumer with wait/notify:** shared queue, synchronized, while empty consumer waits, producer notify. Easy to get wrong (spurious wakeup — always loop on condition).

**BlockingQueue** (ArrayBlockingQueue, LinkedBlockingQueue) handles wait/notify internally — producer `put`, consumer `take` — preferred in production executor patterns.""",

        100: """**CPU-bound pool size** ≈ number of cores. **IO-bound** ≈ cores × (1 + wait/compute) — threads block on DB/network so more threads keep CPUs busy.

**corePoolSize** / **maximumPoolSize** / **queue** / **RejectedExecutionHandler**: unbounded queue + core=max means you never create beyond core threads — tasks queue forever — dangerous. CallerRunsPolicy backpressure.""",

        101: """**CompletableFuture.supplyAsync** runs Supplier on executor, returns CF with result. **thenCompose** flatMaps async (avoid nested CF). **exceptionally** / **handle** recover from errors.

Use dedicated executor for blocking IO — not common pool. Chain: validate account async → debit async → compose with timeout.""",

        102: """**ThreadLocal** stores per-thread value — classic use: SimpleDateFormat before Java 8 thread safety, **correlation ID** in MDC for logging (BankStack commons-observability uses MDC `cid`).

**Leak in thread pools:** worker thread survives, ThreadLocal value not cleared — old object retained. Always `remove()` in finally in pooled threads.""",

        103: """**happens-before** establishes visibility: unlock→lock, volatile write→read, Thread.start/join, etc.

**Double-checked locking** singleton without volatile can see partially constructed object — fix with `volatile` instance field or static holder idiom or enum singleton.""",

        104: """**CountDownLatch:** one-shot; threads await count reaching zero (start gun). **CyclicBarrier:** reusable; threads meet at barrier point (parallel batch phases). **Semaphore:** permit pool — limit concurrent access to resource N at a time.""",

        107: """See JVM internals. Steps: reproduce, `jmap -heap`, heap dump, MAT dominator tree — who retains bytes. Common leaks: static Map cache without eviction, ThreadLocal, listeners not unregistered, open HTTP/DB connections.""",

        108: """**JIT (C1/C2 compilers)** hotspot-compile frequently executed bytecode to native code. **Warm-up:** first invocations interpreted/slow; after enough calls, optimized. Microbenchmarks must warm up (JMH) — otherwise misleading. Deoptimization possible if assumptions break (e.g. monomorphic call site becomes megamorphic).""",

        109: """**Strong** default — GC only when unreachable. **Soft** — cleared under memory pressure (good for memory-sensitive cache). **Weak** — collected at next GC when only weak refs remain (WeakHashMap keys). **Phantom** — post-mortem cleanup via ReferenceQueue.""",
    }
    if qid in answers:
        return answers[qid]
    if "priorityqueue" in t:
        return "See **Internals deep dive: PriorityQueue** above."
    if "hashmap" in t and "concurrenthashmap" not in t:
        return "See **Internals deep dive: HashMap** above."
    if "linkedlist" in t or "arraylist" in t:
        return """**ArrayList** — dynamic array backing; amortized O(1) append; O(n) insert/remove in middle; excellent CPU cache locality — default choice.

**LinkedList** — doubly-linked nodes; O(1) insert at iterator position but poor locality; `get(i)` is O(n). Rarely faster than ArrayList in real benchmarks except specific deque algorithms.

**Interview answer:** prefer ArrayList unless you need Deque operations on both ends without array copying."""
    if "stream" in t or "flatmap" in t or "optional" in t:
        return """**Streams** are lazy pipelines: intermediate ops (map, filter) fuse; terminal op (collect, forEach) triggers execution. **flatMap** maps each element to a stream and flattens — e.g. list of orders → all line items. **Optional** avoids null returns — use orElseGet (lazy) not orElse for expensive defaults; never Optional.get() without check. **parallelStream** only helps CPU-bound work on large in-memory data — bad for IO and shared mutable state."""
    if "record" in t or "sealed" in t or "generics" in t:
        return """**Records** (Java 16+): immutable data carriers — compiler generates constructor, equals, hashCode, accessors. **Sealed classes** restrict subclasses (exhaustive switch). **Generics erasure:** type params removed at compile time — `List<String>` becomes raw List at runtime. **PECS:** Producer Extends (`? extends T` read), Consumer Super (`? super T` write)."""
    return f"Review internals sections above and map **{text}** to definition, mechanism, example, and edge case."


def build() -> str:
    from pathlib import Path
    ts = Path(__file__).resolve().parents[3] / "frontend" / "lib" / "constants" / "interview-questions.ts"
    import re
    questions = []
    for line in ts.read_text(encoding="utf-8").splitlines():
        qm = re.match(r'\s+q\((7[3-9]|8\d|9\d|10[0-9]),\s*"((?:[^"\\]|\\.)*)"', line)
        if qm:
            questions.append((int(qm.group(1)), qm.group(2).replace('\\"', '"')))
    questions = sorted(set(questions))

    lines = [
        "# Core Java — Interview Guide",
        "",
        "Core Java topics for bank interviews (JPMC, Goldman, Barclays). Read **internals sections first** — they are asked most often.",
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
