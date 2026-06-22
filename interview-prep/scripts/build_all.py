#!/usr/bin/env python3
"""Build all flat interview-prep topic files with in-depth prose answers."""
from __future__ import annotations

import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
REPO = ROOT.parent
STREAMFLIX_SRC = REPO / "streamflix doc" / "architecture-interview-guide.md"
BANKSTACK_GAPS = REPO / "bankstack doc" / "BANKSTACK_GAPS_ROADMAP_AND_INTERVIEW_GUIDE.md"
BANKSTACK_GUIDE = REPO / "bankstack doc" / "BANKSTACK_COMPLETE_GUIDE.md"
TS = REPO / "frontend" / "lib" / "constants" / "interview-questions.ts"


def write(name: str, body: str) -> None:
    path = ROOT / name
    path.write_text(body.strip() + "\n", encoding="utf-8")
    print(f"Wrote {name} ({len(body.splitlines())} lines)")


def parse_streamflix_questions(text: str) -> list[dict]:
    items = []
    cur = None
    field = None
    for line in text.splitlines():
        m = re.match(r"^### (Q\d+): (.+)$", line)
        if m:
            if cur:
                items.append(cur)
            cur = {"id": m.group(1), "title": m.group(2).strip(), "parts": []}
            field = None
            continue
        if not cur:
            continue
        if line.startswith("**Short:**"):
            field = "short"
            cur["parts"].append(line.replace("**Short:**", "").strip())
        elif line.startswith("**Deep dive:**"):
            field = "deep"
            cur["parts"].append(line.replace("**Deep dive:**", "").strip())
        elif line.startswith("**This project:**"):
            field = "project"
            cur["parts"].append(line.replace("**This project:**", "").strip())
        elif line.startswith("**Follow-up:**"):
            field = "follow"
            cur["parts"].append("**Follow-up:** " + line.replace("**Follow-up:**", "").strip())
        elif field and line.strip() and not line.startswith("---") and not line.startswith("#"):
            cur["parts"][-1] += " " + line.strip()
    if cur:
        items.append(cur)
    return items


def prose_answer(parts: list[str]) -> str:
    """Merge source fragments into one flowing answer."""
    cleaned = []
    for p in parts:
        p = p.strip()
        if not p or p == "**Gap**":
            continue
        cleaned.append(p)
    if not cleaned:
        return "See architecture section above for project-specific context."
    out = cleaned[0]
    for p in cleaned[1:]:
        if p.startswith("**Follow-up:**"):
            out += "\n\n" + p
        elif p.lower().startswith("gap"):
            out += f"\n\n*Current gap in the repo:* {p}"
        else:
            out += "\n\n" + p
    return out


def build_streamflix() -> str:
    text = STREAMFLIX_SRC.read_text(encoding="utf-8")
    start = text.find("# Part 5 — Interview Question Bank")
    end = text.find("# Part 6 — Quick Reference")
    part5 = text[start:end]
    questions = parse_streamflix_questions(part5)

    arch = text[text.find("# Part 2 — System Architecture"): text.find("# Part 3 — Why Built This Way")]
    intro = text[text.find("# Part 1 — Project Overview"): text.find("# Part 2 — System Architecture")]

    lines = [
        "# Streamflix — Architecture & Interview Guide",
        "",
        intro[:3500].strip(),
        "",
        "---",
        "",
        "## System architecture",
        "",
        arch[:6000].strip(),
        "",
        "---",
        "",
        "## Interview questions",
        "",
    ]
    for q in questions:
        lines += [
            f"## {q['id']}: {q['title']}",
            "",
            "### Answer",
            "",
            prose_answer(q["parts"]),
            "",
            "---",
            "",
        ]
    # K8s bonus from troubleshooting doc
    k8s = (REPO / "streamflix doc" / "k8s-deployment-troubleshooting.md").read_text(encoding="utf-8")
    lines += [
        "## K8s deployment — lessons learned",
        "",
        k8s[k8s.find("## Summary table"): k8s.find("## Final state")].strip(),
        "",
    ]
    return "\n".join(lines)


def parse_bankstack_hooks(text: str) -> list[dict]:
    items = []
    sec = ""
    for line in text.splitlines():
        sm = re.match(r"^### (8\.\d+) (.+)$", line)
        if sm:
            sec = sm.group(2)
            continue
        m = re.match(r"^(\d+)\.\s+\*\*(.+?)\*\*\s*$", line)
        if m and sec:
            items.append({"section": sec, "num": int(m.group(1)), "q": m.group(2), "hook": ""})
            continue
        if items and "*Hook:" in line:
            items[-1]["hook"] = line.split("*Hook:")[1].strip().strip("*").strip()
    return items


def expand_bankstack_answer(item: dict) -> str:
    q, hook, sec = item["q"], item["hook"], item["section"]
    paras = []

    # Opening: frame the question
    if "design" in q.lower() or q.lower().startswith("how would"):
        paras.append(
            f"This is a system-design question about **{q.rstrip('?')}**. "
            f"A strong answer names components, data flows, consistency boundaries, and failure handling — grounded in how BankStack (MockBank) actually models the problem."
        )
    else:
        paras.append(
            f"**Question:** {q}\n\n"
            f"This comes up in {sec.lower()} interviews for Java/fintech backends. "
            f"The answer below builds from first principles, then maps to BankStack's codebase."
        )

    # Hook → implementation paragraph
    if hook:
        paras.append(
            f"**In BankStack:** {hook} "
            f"Use this as the anchor when whiteboarding — mention concrete service names, ports, or tables where you know them "
            f"(e.g. PaymentOrchestrator on **8086**, AccountService **8084**, Kafka topics from Section 8 of the complete guide)."
        )

    # Section-specific depth
    ql = q.lower()
    if "outbox" in ql or "kafka" in ql or "at-least-once" in ql:
        paras.append(
            "Kafka gives **at-least-once** delivery by default. BankStack combines: (1) **transactional outbox** in PaymentOrchestrator — "
            "payment row + outbox row in one DB transaction, then OutboxPublisher every 5s; (2) **Idempotency-Key** on HTTP; "
            "(3) **processed_events** table so consumers skip duplicate eventIds. "
            "True exactly-once across HTTP + two databases + Kafka is not attempted — idempotency at each layer is the pragmatic fix."
        )
    elif "hold" in ql or "balance" in ql or "debit" in ql or "optimistic" in ql:
        paras.append(
            "Money correctness uses **BigDecimal**, never double. **Available balance** = ledger balance minus active holds. "
            "Bill pay places a **hold** synchronously via Feign before async saga steps; POSTED triggers M2M **debit** + hold release. "
            "Account updates use JPA **@Version** with HTTP **If-Match/ETag** — stale writes return 409. "
            "Honest gap: StatusConsumer may release hold before debit succeeds — a production bug to fix and worth mentioning in interviews."
        )
    elif "auth" in ql or "jwt" in ql or "scope" in ql or "pkce" in ql or "m2m" in ql:
        paras.append(
            "BankStack uses **zero-trust**: every service validates Auth0 JWT via JWKS (RS256). "
            "User-initiated chains use **JWT relay** on Feign; system steps (Kafka consumer debit) use **M2M client_credentials** via AccountM2MClient. "
            "Scopes follow FDX naming (`fdx:accounts.read`, etc.). Gap: PaymentController lacks `@PreAuthorize('SCOPE_fdx:bill.write')` today."
        )
    elif "pain" in ql or "central1" in ql or "fintrac" in ql or "pci" in ql:
        paras.append(
            "Canadian bill pay uses **ISO 20022** messages: **PAIN.001** (payment initiation batch) outbound, **PAIN.002** (status) inbound. "
            "**Central1** is the payment rail (stubbed in BankStack). SettlementService builds XML, uploads to mock Central1, parses PAIN.002. "
            "No card data → reduced PCI scope. FINTRAC/AML would require reporting large/transactions patterns — not implemented in the learning repo."
        )
    elif "microservice" in ql or "polyrepo" in ql or "feign" in ql or "gateway" in ql:
        paras.append(
            "Nine services, **database-per-service**, **polyrepo** (14 Git repos — commons via `mvn install`). "
            "Sync **OpenFeign** for hold placement; **Kafka** for async batch/settlement. "
            "No API gateway in repo today — SPA would call ports directly (gap). "
            "Trade-off: ops complexity vs team autonomy; appropriate for learning, heavy for a 2-person team in production."
        )
    elif "test" in ql or "deploy" in ql or "docker" in ql or "flyway" in ql:
        paras.append(
            "Production readiness gaps (good interview honesty): no **Flyway** (Hibernate ddl-auto), minimal tests (~8 smoke), "
            "partial Docker coverage, secrets in YAML placeholders. P0 fix list: migrations, Testcontainers saga tests, docker-compose, CI on all repos."
        )
    else:
        paras.append(
            "Extend the answer with: what happens on partial failure, how you'd test it, and what you'd improve first in the repo "
            "(tests, Flyway, PaymentController scopes, outbox DLQ)."
        )

    return "\n\n".join(paras)


def build_bankstack() -> str:
    gaps = BANKSTACK_GAPS.read_text(encoding="utf-8")
    guide = BANKSTACK_GUIDE.read_text(encoding="utf-8")
    hooks = parse_bankstack_hooks(gaps[gaps.find("## 8. SWE Interview Question Bank"):])

    arch_chunk = guide[guide.find("## 3. Architecture Patterns"): guide.find("## 4. Shared Libraries")]
    flow_chunk = guide[guide.find("### 6.3 Bill payment saga"): guide.find("## 7. Security Model")][:4000]

    lines = [
        "# BankStack (MockBank) — Architecture & Interview Guide",
        "",
        "> Canadian digital banking reference platform — 9 microservices, Kafka bill-pay saga, Auth0, ISO 20022.",
        "",
        "## Architecture patterns",
        "",
        arch_chunk.strip(),
        "",
        "## Bill payment saga (end-to-end)",
        "",
        flow_chunk.strip(),
        "",
        "---",
        "",
        "## Interview questions",
        "",
    ]
    last_sec = ""
    for i, item in enumerate(hooks, 1):
        if item["section"] != last_sec:
            last_sec = item["section"]
            lines += [f"# {last_sec}", ""]
        lines += [
            f"## Q{i}: {item['q']}",
            "",
            "### Answer",
            "",
            expand_bankstack_answer(item),
            "",
            "---",
            "",
        ]
    # Quick-fire
    lines += [
        "## Quick-fire reference",
        "",
        "| Item | Value |",
        "|------|-------|",
        "| PaymentOrchestrator port | 8086 |",
        "| Topic triggering settlement | bill.batch.ready |",
        "| State after FUNDS_HELD | BATCHED |",
        "| System debit client | AccountM2MClient |",
        "| Customer identity claim | customer_id (app_metadata) |",
        "| Bill pay HTTP response | 202 Accepted |",
        "",
    ]
    return "\n".join(lines)


def parse_ts_questions(lo: int, hi: int) -> list[tuple[int, str]]:
    text = TS.read_text(encoding="utf-8")
    out = []
    for line in text.splitlines():
        qm = re.match(rf'\s+q\(({lo}|{hi}|\d+),\s*"((?:[^"\\]|\\.)*)"\s*,', line)
        if not qm:
            continue
        qid = int(qm.group(1))
        if lo <= qid <= hi:
            out.append((qid, qm.group(2).replace('\\"', '"')))
    return sorted(set(out), key=lambda x: x[0])


# Import heavy content modules
import sys
sys.path.insert(0, str(Path(__file__).parent))
from content import java as java_content
from content import spring as spring_content
from content import kafka as kafka_content
from content import phase2 as phase2_content


def main():
    write("streamflix.md", build_streamflix())
    write("bankstack.md", build_bankstack())
    write("java.md", java_content.build())
    write("spring.md", spring_content.build())
    write("kafka.md", kafka_content.build())
    for fname, builder in phase2_content.FILES.items():
        write(fname, builder())


if __name__ == "__main__":
    main()
