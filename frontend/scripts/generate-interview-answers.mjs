import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const mdPath = join(__dirname, "../../interview-answers.md");
const jsonPath = join(__dirname, "../lib/constants/interview-answers.json");
const tsPath = join(__dirname, "../lib/constants/interview-answers.ts");

const md = readFileSync(mdPath, "utf8");
const lines = md.split(/\r?\n/);

/** @type {Record<number, string>} */
const answers = {};

/** @type {number | null} */
let currentId = null;
/** @type {string[]} */
let currentLines = [];

function flush() {
  if (currentId === null) return;
  const body = currentLines.join("\n").trim();
  if (body) answers[currentId] = body;
  currentId = null;
  currentLines = [];
}

const numberedQuestion = /^### (\d+)\.\s+/;
const numberedSection = /^## (\d+)\.\s+/;
const anyH3 = /^### /;

for (const line of lines) {
  const qMatch = line.match(numberedQuestion);
  if (qMatch) {
    flush();
    currentId = parseInt(qMatch[1], 10);
    currentLines = [];
    continue;
  }

  if (currentId !== null) {
    if (numberedSection.test(line) || (anyH3.test(line) && !numberedQuestion.test(line))) {
      flush();
      continue;
    }
    currentLines.push(line);
  }
}

flush();

const expected = Array.from({ length: 230 }, (_, i) => i + 1);
const missing = expected.filter((n) => !answers[n]);

if (missing.length) {
  console.error("Missing answer IDs:", missing);
  process.exit(1);
}

if (Object.keys(answers).length !== 230) {
  console.error("Expected 230 answers, got", Object.keys(answers).length);
  process.exit(1);
}

writeFileSync(jsonPath, JSON.stringify(answers, null, 2), "utf8");

const tsOutput = `/**
 * Auto-generated from interview-answers.md — do not edit by hand.
 * Regenerate: node scripts/generate-interview-answers.mjs
 */

import answersData from "./interview-answers.json";

export const INTERVIEW_ANSWERS: Partial<Record<number, string>> =
  answersData as Partial<Record<number, string>>;

export function getAnswerForQuestion(questionId: number): string | undefined {
  return INTERVIEW_ANSWERS[questionId];
}
`;

writeFileSync(tsPath, tsOutput, "utf8");
console.log(`Generated ${Object.keys(answers).length} answers → ${jsonPath}`);
