/**
 * Parses interview-prep/*.md into prep-modules.json for the static frontend.
 * Run: node scripts/parse-interview-prep.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "../..");
const PREP_DIR = path.join(REPO_ROOT, "interview-prep");
const OUT_FILE = path.join(__dirname, "../lib/constants/prep-modules.json");

const MODULES = [
  {
    slug: "bankstack",
    file: "bankstack.md",
    title: "BankStack",
    kind: "project",
    navGroup: "Projects",
  },
  {
    slug: "streamflix",
    file: "streamflix.md",
    title: "Streamflix",
    kind: "project",
    navGroup: "Projects",
  },
  {
    slug: "java",
    file: "java.md",
    title: "Core Java",
    kind: "topic",
    navGroup: "Topics",
  },
  {
    slug: "spring",
    file: "spring.md",
    title: "Spring Boot & JPA",
    kind: "topic",
    navGroup: "Topics",
  },
  {
    slug: "kafka",
    file: "kafka.md",
    title: "Kafka & Events",
    kind: "topic",
    navGroup: "Topics",
  },
  {
    slug: "redis",
    file: "redis.md",
    title: "Redis",
    kind: "topic",
    navGroup: "Topics",
  },
  {
    slug: "postgres",
    file: "postgres.md",
    title: "PostgreSQL & SQL",
    kind: "topic",
    navGroup: "Topics",
  },
  {
    slug: "microservices",
    file: "microservices.md",
    title: "Microservices",
    kind: "topic",
    navGroup: "Topics",
  },
  {
    slug: "security",
    file: "security.md",
    title: "Security",
    kind: "topic",
    navGroup: "Topics",
  },
  {
    slug: "devops",
    file: "devops.md",
    title: "DevOps & CI/CD",
    kind: "topic",
    navGroup: "Topics",
  },
  {
    slug: "system-design",
    file: "system-design.md",
    title: "System Design",
    kind: "topic",
    navGroup: "Topics",
  },
  {
    slug: "behavioral",
    file: "behavioral.md",
    title: "Behavioral",
    kind: "topic",
    navGroup: "Topics",
  },
];

function slugify(text) {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 64);
}

function stripInterviewQuestionsHeader(content) {
  return content.replace(/^#{1,2}\s+Interview questions[^\n]*\n+/im, "").trim();
}

function parseGuideBlocks(markdown, moduleSlug) {
  if (!markdown) return [];

  const blocks = [];
  const h1Regex = /^#\s+(.+)$/gm;
  const matches = [...markdown.matchAll(h1Regex)];

  if (matches.length === 0) {
    blocks.push({
      id: `${moduleSlug}-intro`,
      title: "Overview",
      markdown,
    });
    return blocks;
  }

  for (let i = 0; i < matches.length; i++) {
    const start = matches[i].index ?? 0;
    const end =
      i + 1 < matches.length ? (matches[i + 1].index ?? markdown.length) : markdown.length;
    const title = matches[i][1].trim();
    const blockMd = markdown.slice(start, end).trim();
    if (!blockMd) continue;
    blocks.push({
      id: `${moduleSlug}-${slugify(title)}`,
      title,
      markdown: blockMd,
    });
  }

  return blocks;
}

const QUESTION_HEADER = /^##\s+Q(\d+)?:\s*(.+)$/gm;

function parseQuestions(fullMarkdown, moduleSlug) {
  const markdown = stripInterviewQuestionsHeader(fullMarkdown);
  const matches = [...markdown.matchAll(QUESTION_HEADER)];

  if (matches.length === 0) {
    return { questions: [], guideMarkdown: markdown.trim() };
  }

  const guideParts = [];
  const questions = [];
  let autoNum = 0;

  for (let i = 0; i < matches.length; i++) {
    const qStart = matches[i].index ?? 0;

    if (i === 0 && qStart > 0) {
      guideParts.push(markdown.slice(0, qStart).trim());
    }

    const bodyStart = qStart + matches[i][0].length;
    let bodyEnd =
      i + 1 < matches.length
        ? (matches[i + 1].index ?? markdown.length)
        : markdown.length;

    if (i + 1 >= matches.length) {
      const tail = markdown.slice(bodyStart);
      const trailIdx = tail.search(/^##\s+(?!Q(\d+)?:)/m);
      if (trailIdx >= 0) {
        guideParts.push(tail.slice(trailIdx).trim());
        bodyEnd = bodyStart + trailIdx;
      }
    }

    const number = matches[i][1] ?? String(++autoNum);
    const title = matches[i][2].trim();
    const body = markdown.slice(bodyStart, bodyEnd).trim();
    const answerMatch = body.match(/^###\s+Answer\s*\n([\s\S]*)$/im);
    const answer = (answerMatch ? answerMatch[1] : body)
      .replace(/\n---\s*$/, "")
      .trim();

    questions.push({
      id: `${moduleSlug}-q${number}`,
      number: String(number),
      title,
      answer,
    });
  }

  return {
    questions,
    guideMarkdown: guideParts.filter(Boolean).join("\n\n").trim(),
  };
}

function parseModule(meta) {
  const filePath = path.join(PREP_DIR, meta.file);
  const raw = fs.readFileSync(filePath, "utf8");
  const { questions, guideMarkdown } = parseQuestions(raw, meta.slug);
  const guideBlocks = parseGuideBlocks(guideMarkdown, meta.slug);

  const firstLine = guideMarkdown.split("\n")[0]?.replace(/^#\s+/, "") ?? meta.title;

  return {
    slug: meta.slug,
    title: meta.title,
    kind: meta.kind,
    navGroup: meta.navGroup,
    description: firstLine !== meta.title ? firstLine : undefined,
    guideBlocks,
    questions,
  };
}

const modules = MODULES.map(parseModule);
const totalQuestions = modules.reduce((n, m) => n + m.questions.length, 0);

fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
fs.writeFileSync(OUT_FILE, JSON.stringify({ modules, generatedAt: new Date().toISOString() }, null, 2));

console.log(`Wrote ${modules.length} modules, ${totalQuestions} questions → ${OUT_FILE}`);
for (const m of modules) {
  console.log(`  ${m.slug}: ${m.guideBlocks.length} guide blocks, ${m.questions.length} questions`);
}
