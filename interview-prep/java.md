# Core Java — Interview Guide

Core Java topics for bank interviews (JPMC, Goldman, Barclays). Read **internals sections first** — they are asked most often.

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

---

# Interview questions

## Q73: `==` vs `equals()`. The `equals`/`hashCode` contract — what breaks in a `HashMap` if you violate it?

### Answer

When you compare objects in Java, **`==`** checks whether two references point to the **same object** on the heap (or compares primitive values bit-for-bit). **`equals()`** checks **logical equality** — whether two objects represent the same value according to class definition.

The **`equals/hashCode` contract** (from Object specification):
1. Reflexive: `x.equals(x)` is true.
2. Symmetric: if `x.equals(y)` then `y.equals(x)`.
3. Transitive, consistent, and `null` comparison returns false.

If you override `equals()` and **not** `hashCode()`, equal objects can have different hash codes. **`HashMap`** places entries by hash bucket: `get()` uses hash to find bucket, then equals to find node. Violating the contract means you `put(k, v)` but `get(k)` returns null — classic interview bug.

**Fix:** always override both; use `Objects.equals(a, b)` for null-safe field comparison. For JPA entities, many teams use **business key or id-only equals** after persistence to avoid session issues with lazy proxies.

---

## Q74: Why are Strings immutable? What's the string pool? `String` vs `StringBuilder` vs `StringBuffer`.

### Answer

**Strings are immutable** in Java — internal char/byte array cannot change after construction. Reasons: (1) **String pool** — literals and `intern()` can share storage; (2) **Security** — class names, network paths passed as Strings cannot be mutated by callers; (3) **Thread safety** — immutable objects need no locks.

**String pool:** literal `"hello"` lives in pool; `new String("hello")` creates separate heap object unless interned.

**StringBuilder vs StringBuffer:** both mutable. **StringBuilder** — not synchronized, use in single-thread code. **StringBuffer** — synchronized, legacy. String concatenation in loop with `+` compiles to StringBuilder but creates many temporaries — use explicit StringBuilder in hot paths.

Since Java 9, **compact strings** use byte[] + coder (Latin1 vs UTF-16). **Text blocks** (Java 15+) for multiline literals.

---

## Q75: Abstract class vs interface (post-Java-8 default methods). When each?

### Answer

**Abstract class** can have state (fields), constructors, and both abstract and concrete methods. **Interface** traditionally was pure contract; since Java 8 interfaces can have `default` and `static` methods.

Use **abstract class** when subclasses share significant common code/state (template method pattern). Use **interface** when defining a capability multiple unrelated classes implement (`Comparable`, `Runnable`). Prefer **composition over inheritance** when behavior can be delegated to a helper — avoids fragile base classes.

Java allows a class to **implement multiple interfaces** but extend only one class.

---

## Q76: Checked vs unchecked exceptions. Your exception-handling philosophy in NeoBank. try-with-resources and AutoCloseable.

### Answer

**Checked exceptions** must be declared or caught (extends Exception, not RuntimeException) — e.g. IOException. **Unchecked** (RuntimeException and Error) — compiler does not force handling.

Philosophy today: use unchecked for most application exceptions; checked exceptions clutter APIs and leak abstraction (every layer wraps SQLException). BankStack uses domain runtime exceptions mapped by `GlobalExceptionHandler` to HTTP status + `ErrorResponse` envelope.

**try-with-resources** (Java 7+): `try (Connection c = ...) { }` auto-closes resources implementing `AutoCloseable` — suppresses secondary exceptions properly. Always prefer over manual finally-close.

---

## Q77: final / finally / finalize. Can you override a static method? Method hiding vs overriding.

### Answer

**final** variable: assign once (must be before use for locals). **final method**: cannot override. **final class**: cannot extend (String, Integer).

**finally** block runs after try/catch (almost always) — used for cleanup; can mask exception if finally throws.

**finalize()** deprecated — unreliable GC callback; use try-with-resources or Cleaner.

**Static methods** are not overridden — **hidden** in subclass if same signature. **Instance methods** are **overridden** based on runtime type (virtual dispatch).

---

## Q78: Composition vs inheritance — give an example from your code where you chose composition.

### Answer

**Composition** = "has-a" — class holds reference to collaborator and delegates behavior. **Inheritance** = "is-a" — subclass extends parent.

Prefer composition when behavior varies independently (Strategy pattern). Example: interest calculation strategy injected into account service instead of subclassing `SavingsAccount` / `CurrentAccount` for every rate rule.

Composition makes testing easier — mock the collaborator. Inheritance couples you to parent implementation changes.

---

## Q79: How do you make a class immutable? Why does it matter for concurrency?

### Answer

Make class immutable: (1) final class, (2) final fields, (3) no setters, (4) defensive copies of mutable fields in constructor/getters, (5) don't leak `this` during construction.

**Why for concurrency:** immutable objects are inherently thread-safe — no locks needed when sharing across threads (e.g. Money amount value object with BigDecimal field).

`String`, integer wrappers, and **records** are immutable by design.

---

## Q80: Pass-by-value in Java — what's actually copied when you pass an object?

### Answer

Java is **always pass-by-value**. For objects, the **reference value** is copied — both parameters point to same object, so mutating object state through reference is visible to caller; **reassigning** parameter to new object does not affect caller's variable.

```java
void reassign(String s) { s = "b"; }  // caller unchanged
void mutate(int[] a) { a[0] = 9; }   // caller sees change
```

---

## Q81: What are records? Sealed classes? When did you use `var` and when do you avoid it? (You claim Java 17.)

### Answer

**Records** (Java 16+): immutable data carriers — compiler generates constructor, equals, hashCode, accessors. **Sealed classes** restrict subclasses (exhaustive switch). **Generics erasure:** type params removed at compile time — `List<String>` becomes raw List at runtime. **PECS:** Producer Extends (`? extends T` read), Consumer Super (`? super T` write).

---

## Q82: Generics: what's type erasure? `List<? extends Number>` vs `List<? super Integer>` (PECS).

### Answer

**Records** (Java 16+): immutable data carriers — compiler generates constructor, equals, hashCode, accessors. **Sealed classes** restrict subclasses (exhaustive switch). **Generics erasure:** type params removed at compile time — `List<String>` becomes raw List at runtime. **PECS:** Producer Extends (`? extends T` read), Consumer Super (`? super T` write).

---

## Q83: HashMap internals: hashing, buckets, collision handling, treeification at 8, resize at 0.75 load factor. What changed in Java 8?

### Answer

See **Internals deep dive: HashMap** above for full walkthrough of put/get, load factor 0.75, resize, and treeification at 8 nodes.

Summary for interview: array of buckets → hash index → chain or tree → equals match. JDK 8 treeification prevents hash collision DoS degrading to linked list O(n).

---

## Q84: ArrayList vs LinkedList — real complexity trade-offs, and why ArrayList nearly always wins in practice (cache locality).

### Answer

**ArrayList** — dynamic array backing; amortized O(1) append; O(n) insert/remove in middle; excellent CPU cache locality — default choice.

**LinkedList** — doubly-linked nodes; O(1) insert at iterator position but poor locality; `get(i)` is O(n). Rarely faster than ArrayList in real benchmarks except specific deque algorithms.

**Interview answer:** prefer ArrayList unless you need Deque operations on both ends without array copying.

---

## Q85: HashMap vs ConcurrentHashMap vs Hashtable vs Collections.synchronizedMap. How does ConcurrentHashMap achieve concurrency in Java 8+ (CAS + synchronized bins, not segments)?

### Answer

See **ConcurrentHashMap** internals above. Contrast:

| Class | Thread-safe? | Mechanism |
|-------|--------------|-----------|
| HashMap | No | — |
| Hashtable | Yes | Lock entire map (legacy) |
| Collections.synchronizedMap | Yes | Wrap every method |
| ConcurrentHashMap | Yes | CAS + bin synchronized (Java 8+) |

CHM does not lock whole map on read — high concurrency for caches and counters.

---

## Q86: fail-fast vs fail-safe iterators. What's ConcurrentModificationException and when do you get it single-threaded?

### Answer

**fail-fast** iterators (ArrayList, HashMap) throw `ConcurrentModificationException` if collection structurally modified during iteration (except iterator's own remove) — detected via modCount.

**fail-safe** iterators (ConcurrentHashMap keySet, CopyOnWriteArrayList) iterate snapshot — no CME but may not see latest updates.

Single-threaded CME happens if you remove from list while enhanced-for looping — use iterator.remove() or removeIf.

---

## Q87: HashSet internals. TreeMap vs HashMap vs LinkedHashMap — ordering guarantees and complexities. Implement an LRU cache (LinkedHashMap trick + from scratch).

### Answer

**HashSet** backed by HashMap (dummy PRESENT value). **LinkedHashMap** maintains insertion/access order with extra links — O(1) ops, slight memory cost. **TreeMap** red-black tree — O(log n), sorted by key or Comparator.

**LRU cache:** `LinkedHashMap` with `accessOrder=true`, override `removeEldestEntry` when size > capacity — O(1) get/put; or Caffeine library in production.

---

## Q88: Comparable vs Comparator. What happens if your comparator is inconsistent with equals in a TreeMap?

### Answer

**Comparable** natural ordering (`compareTo`) — TreeMap/TreeSet use this. **Comparator** external strategy — multiple sort orders.

If Comparator inconsistent with equals (equal objects compare non-zero), TreeSet/TreeMap behavior breaks — duplicates or missing elements.

---

## Q89: PriorityQueue internals. Iterating it in sorted order — does it work?

### Answer

See **Internals deep dive: PriorityQueue** above.

---

## Q90: map vs flatMap. Intermediate vs terminal operations. Lazy evaluation.

### Answer

**Streams** (Java 8+) are lazy functional pipelines over data. **Intermediate ops** (map, filter, sorted) return Stream and fuse; **terminal op** (collect, reduce, forEach) triggers execution.

**map** transforms each element; **flatMap** maps to stream and flattens one level — e.g. `orders.stream().flatMap(o -> o.getLines().stream())`.

Lazy evaluation means short-circuit ops (findFirst) may not process entire source.

---

## Q91: Collectors.groupingBy with a downstream collector — write: "group transactions by type, sum amounts."

### Answer

Example grouping with sum:
```java
Map<Type, BigDecimal> sums = txns.stream()
  .collect(Collectors.groupingBy(Transaction::getType,
    Collectors.reducing(BigDecimal.ZERO, Transaction::getAmount, BigDecimal::add)));
```
Downstream collector runs per group — efficient single pass.

---

## Q92: Optional — correct usage; why `Optional.get()` without check is a code smell; orElse vs orElseGet.

### Answer

**Optional** models absent/present without null. Use `orElseGet(() -> load())` for lazy default — `orElse(load())` always calls load(). Never `get()` without `isPresent()` or `orElseThrow` — use `ifPresent`, `map`, `flatMap` instead.

Don't use Optional for fields/parameters everywhere — overhead and serialization noise; best for return types.

---

## Q93: When is parallelStream() a bad idea? (Almost always for IO-bound; shared mutable state.)

### Answer

**parallelStream()** uses ForkJoinPool.commonPool() — splits data for parallel CPU work. Bad when: (1) task is IO-bound, (2) dataset small (overhead wins), (3) shared mutable state, (4) order-sensitive side effects. Good: heavy pure computation on large in-memory collections.

---

## Q94: Process vs thread. Create threads: Thread vs Runnable vs Callable vs ExecutorService — why ExecutorService wins.

### Answer

A **process** has isolated memory; **threads** share process heap but have own stacks. Creating threads via `new Thread()` is expensive (OS scheduling, stack allocation).

**ExecutorService** maintains a **thread pool** — amortizes creation cost, bounds concurrency, provides queue + rejection policies. Prefer `ExecutorService` over raw threads.

**Callable** vs **Runnable:** Callable returns value and throws checked exceptions; used with `Future` / `submit()`.

---

## Q95: synchronized — on method, block, static method: what's the lock object in each case?

### Answer

**synchronized instance method** locks `this`. **synchronized static** locks Class object. **synchronized(obj)** block locks `obj`.

Same thread can re-enter (reentrant lock). Contention serializes threads — keep synchronized blocks short; don't call external services while holding lock.

---

## Q96: volatile — what does it guarantee and not guarantee? Why is `count++` not atomic even with volatile? Fix it three ways (synchronized, AtomicInteger, lock).

### Answer

**volatile** ensures a write by one thread is visible to reads by others (happens-before). It does **not** compound atomicity: `count++` is read, increment, write — another thread can interleave.

Three fixes for `count++`:
1. `synchronized` block or method
2. `AtomicInteger.incrementAndGet()`
3. `LongAdder` under high contention (striped cells)

Use volatile for **flags** (shutdown requested) or **double-checked locking** singleton with volatile reference field.

---

## Q97: Deadlock: four conditions, code one, prevent it (lock ordering — connect to your transfer implementation!).

### Answer

**Deadlock** requires four Coffman conditions: mutual exclusion, hold-and-wait, no preemption, circular wait.

Break **circular wait** with **lock ordering**: in fund transfer, debit accounts in fixed order (e.g. sort account IDs). If thread 1 locks A then B and thread 2 locks B then A, deadlock possible. Same order globally prevents cycle.

**tryLock** with timeout: attempt locks in order, release partial on failure. Database deadlocks: Postgres detects cycle and aborts one transaction — retry with backoff.

---

## Q98: ReentrantLock vs synchronized — tryLock, fairness, interruptibility.

### Answer

**ReentrantLock** vs synchronized: Lock offers **tryLock(timeout)**, **lockInterruptibly**, optional **fairness** queue. Must unlock in finally. Use when you need timed attempt or interruptible lock acquisition — e.g. transfer with tryLock both accounts in order.

---

## Q99: Code producer-consumer: with wait/notify AND with BlockingQueue.

### Answer

**Producer-consumer with wait/notify:** shared queue, synchronized, while empty consumer waits, producer notify. Easy to get wrong (spurious wakeup — always loop on condition).

**BlockingQueue** (ArrayBlockingQueue, LinkedBlockingQueue) handles wait/notify internally — producer `put`, consumer `take` — preferred in production executor patterns.

---

## Q100: Thread pool sizing: CPU-bound vs IO-bound formulas. What do corePoolSize, maxPoolSize, queue, and rejection policy each do? What's the danger of an unbounded queue?

### Answer

**CPU-bound pool size** ≈ number of cores. **IO-bound** ≈ cores × (1 + wait/compute) — threads block on DB/network so more threads keep CPUs busy.

**corePoolSize** / **maximumPoolSize** / **queue** / **RejectedExecutionHandler**: unbounded queue + core=max means you never create beyond core threads — tasks queue forever — dangerous. CallerRunsPolicy backpressure.

---

## Q101: CompletableFuture: compose two async calls, handle exceptions. supplyAsync vs runAsync.

### Answer

**CompletableFuture.supplyAsync** runs Supplier on executor, returns CF with result. **thenCompose** flatMaps async (avoid nested CF). **exceptionally** / **handle** recover from errors.

Use dedicated executor for blocking IO — not common pool. Chain: validate account async → debit async → compose with timeout.

---

## Q102: ThreadLocal — a real use case (request context/correlation IDs) and its leak danger in thread pools.

### Answer

**ThreadLocal** stores per-thread value — classic use: SimpleDateFormat before Java 8 thread safety, **correlation ID** in MDC for logging (BankStack commons-observability uses MDC `cid`).

**Leak in thread pools:** worker thread survives, ThreadLocal value not cleared — old object retained. Always `remove()` in finally in pooled threads.

---

## Q103: happens-before relationship. Double-checked locking — why does it need volatile?

### Answer

**happens-before** establishes visibility: unlock→lock, volatile write→read, Thread.start/join, etc.

**Double-checked locking** singleton without volatile can see partially constructed object — fix with `volatile` instance field or static holder idiom or enum singleton.

---

## Q104: CountDownLatch vs CyclicBarrier vs Semaphore — one use case each.

### Answer

**CountDownLatch:** one-shot; threads await count reaching zero (start gun). **CyclicBarrier:** reusable; threads meet at barrier point (parallel batch phases). **Semaphore:** permit pool — limit concurrent access to resource N at a time.

---

## Q105: Heap vs stack vs metaspace. What lives where for `User u = new User()`?

### Answer

See **JVM memory and G1 GC** internals section. Stack holds frames and references; heap holds objects; metaspace holds class metadata. Minor GC in young generation; promotion to old generation; G1 targets pause times by collecting garbage-rich regions first.

---

## Q106: GC basics: young/old generations, minor vs major GC, what G1 does differently. What triggers OutOfMemoryError and the difference between heap OOM and metaspace OOM?

### Answer

**Generational hypothesis:** most objects die young. Young GC (minor) is frequent and fast; old generation collections are rarer and slower.

**G1** divides heap into equal-sized regions, tracks per-region garbage, collects regions that reclaim most space first while respecting `-XX:MaxGCPauseMillis`.

**OOM heap:** leak or heap too small — heap dump with MAT. **OOM metaspace:** too many class loaders / dynamic classes — common with hot redeploy or excessive CGLIB proxies.

---

## Q107: How would you diagnose a memory leak in your deployed NeoBank app? (heap dump, MAT/jvisualvm, common leak sources: static collections, ThreadLocal, unclosed resources.)

### Answer

See JVM internals. Steps: reproduce, `jmap -heap`, heap dump, MAT dominator tree — who retains bytes. Common leaks: static Map cache without eviction, ThreadLocal, listeners not unregistered, open HTTP/DB connections.

---

## Q108: JIT compilation in one minute. Why does the JVM "warm up"?

### Answer

**JIT (C1/C2 compilers)** hotspot-compile frequently executed bytecode to native code. **Warm-up:** first invocations interpreted/slow; after enough calls, optimized. Microbenchmarks must warm up (JMH) — otherwise misleading. Deoptimization possible if assumptions break (e.g. monomorphic call site becomes megamorphic).

---

## Q109: Strong vs soft vs weak references — where does a cache fit?

### Answer

**Strong** default — GC only when unreachable. **Soft** — cleared under memory pressure (good for memory-sensitive cache). **Weak** — collected at next GC when only weak refs remain (WeakHashMap keys). **Phantom** — post-mortem cleanup via ReferenceQueue.

---
