import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const mdPath = join(__dirname, "../../interview-questions.md");
const outPath = join(__dirname, "../lib/constants/interview-questions.ts");

const md = readFileSync(mdPath, "utf8");
const lines = md.split(/\r?\n/);

/** @type {Array<{ id: string; number: number; title: string; subsections: Array<{ id: string; title: string; questions: Array<{ id: number; text: string; isFrequent: boolean; isTrap: boolean }> }>; questions: Array<{ id: number; text: string; isFrequent: boolean; isTrap: boolean }>; cheatSheet?: Array<{ company: string; loop: string; focus: string }> }>} */
const sections = [];
/** @type {ReturnType<typeof sections[number]> | null} */
let currentSection = null;
/** @type {{ id: string; title: string; questions: Array<{ id: number; text: string; isFrequent: boolean; isTrap: boolean }> } | null} */
let currentSubsection = null;

function parseQuestionLine(line) {
  const match = line.match(/^(\d+)\.\s+(.*)$/);
  if (!match) return null;
  const num = parseInt(match[1], 10);
  let text = match[2].trim();
  const isFrequent = text.includes("★");
  const isTrap = /\(trap\)/i.test(text);
  text = text
    .replace(/★+/g, "")
    .replace(/\(trap\)/gi, "")
    .replace(/\s+/g, " ")
    .trim();
  return { id: num, text, isFrequent, isTrap };
}

function ensureQuestionsTarget() {
  if (currentSubsection) return currentSubsection.questions;
  if (!currentSection.questions) currentSection.questions = [];
  return currentSection.questions;
}

for (const line of lines) {
  if (line.startsWith("## ")) {
    currentSubsection = null;
    const title = line.slice(3).trim();
    const numMatch = title.match(/^(\d+)\.\s+(.*)$/);
    currentSection = {
      id: numMatch ? `section-${numMatch[1]}` : "meta",
      number: numMatch ? parseInt(numMatch[1], 10) : 0,
      title: numMatch ? numMatch[2] : title,
      subsections: [],
      questions: [],
    };
    if (numMatch) sections.push(currentSection);
    continue;
  }

  if (line.startsWith("### ") && currentSection) {
    const subTitle = line.slice(4).trim();
    if (/^how to use/i.test(subTitle)) {
      currentSubsection = null;
      continue;
    }
    currentSubsection = {
      id: line
        .slice(4)
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, ""),
      title: line.slice(4).trim(),
      questions: [],
    };
    currentSection.subsections.push(currentSubsection);
    continue;
  }

  if (line.startsWith("---") && currentSection?.number === 14) {
    currentSubsection = null;
    continue;
  }

  const q = parseQuestionLine(line);
  if (q && currentSection && currentSubsection === null && currentSection.number === 14) {
    continue;
  }
  if (q && currentSection) {
    ensureQuestionsTarget().push(q);
  }
}

const cheatSheetSection = sections.find((s) => s.number === 14);
if (cheatSheetSection) {
  const tableStart = lines.findIndex((l) => l.startsWith("| Company |"));
  if (tableStart !== -1) {
    cheatSheetSection.cheatSheet = lines
      .slice(tableStart + 2)
      .filter((l) => l.startsWith("|"))
      .map((l) => {
        const cols = l
          .split("|")
          .slice(1, -1)
          .map((c) => c.trim());
        return { company: cols[0], loop: cols[1], focus: cols[2] };
      });
  }
}

const allIds = sections.flatMap((s) => [
  ...s.questions.map((q) => q.id),
  ...s.subsections.flatMap((sub) => sub.questions.map((q) => q.id)),
]);
const unique = new Set(allIds);
const expected = Array.from({ length: 230 }, (_, i) => i + 1);
const missing = expected.filter((n) => !unique.has(n));

if (missing.length) {
  console.error("Missing question IDs:", missing);
  process.exit(1);
}
if (unique.size !== 230) {
  console.error("Expected 230 unique questions, got", unique.size);
  process.exit(1);
}

function esc(str) {
  return str.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
}

function renderQuestion(q) {
  return `q(${q.id}, "${esc(q.text)}", ${q.isFrequent}, ${q.isTrap})`;
}

function renderQuestions(questions) {
  if (questions.length === 0) return "[]";
  return `[\n      ${questions.map(renderQuestion).join(",\n      ")},\n    ]`;
}

function renderSubsections(subsections) {
  if (subsections.length === 0) return "[]";
  return `[\n${subsections
    .map(
      (sub) => `    {
      id: "${sub.id}",
      title: "${esc(sub.title)}",
      questions: ${renderQuestions(sub.questions)},
    }`
    )
    .join(",\n")}\n  ]`;
}

function renderCheatSheet(rows) {
  if (!rows?.length) return "";
  return `,\n    cheatSheet: [\n${rows
    .map(
      (r) =>
        `      { company: "${esc(r.company)}", loop: "${esc(r.loop)}", focus: "${esc(r.focus)}" }`
    )
    .join(",\n")}\n    ]`;
}

const sectionBlocks = sections
  .map(
    (s) => `  {
    id: "${s.id}",
    number: ${s.number},
    title: "${esc(s.title)}",
    subsections: ${renderSubsections(s.subsections)},
    questions: ${renderQuestions(s.questions)}${renderCheatSheet(s.cheatSheet)},
  }`
  )
  .join(",\n");

const output = `/**
 * Auto-generated from interview-questions.md — do not edit by hand.
 * Regenerate: node scripts/generate-question-bank.mjs
 */

export interface BankQuestion {
  id: number;
  text: string;
  isFrequent: boolean;
  isTrap: boolean;
  /** Placeholder for prepared answers — fill in later. */
  answer: string;
}

export interface BankSubsection {
  id: string;
  title: string;
  questions: BankQuestion[];
}

export interface CompanyCheatSheetRow {
  company: string;
  loop: string;
  focus: string;
}

export interface BankSection {
  id: string;
  number: number;
  title: string;
  subsections: BankSubsection[];
  questions: BankQuestion[];
  cheatSheet?: CompanyCheatSheetRow[];
}

function q(
  id: number,
  text: string,
  isFrequent: boolean,
  isTrap: boolean
): BankQuestion {
  return { id, text, isFrequent, isTrap, answer: "" };
}

export const INTERVIEW_QUESTION_BANK: BankSection[] = [
${sectionBlocks}
];

export const TOTAL_QUESTION_COUNT = 230;

export const PRIORITY_SECTION_NUMBERS = [1, 2, 3] as const;

export function getQuestionsInSection(section: BankSection): BankQuestion[] {
  const direct = section.questions ?? [];
  const nested = section.subsections.flatMap((s) => s.questions);
  return [...direct, ...nested].sort((a, b) => a.id - b.id);
}

export function getAllBankQuestions(): BankQuestion[] {
  return INTERVIEW_QUESTION_BANK.flatMap(getQuestionsInSection);
}
`;

writeFileSync(outPath, output);
console.log(`Generated ${unique.size} questions across ${sections.length} sections`);
