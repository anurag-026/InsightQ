import prepData from "./prep-modules.json";
import type { PrepModule, PrepModulesData, SearchableQuestion } from "@/types/prep";
import {
  INTERVIEW_QUESTION_BANK,
  TOTAL_QUESTION_COUNT,
} from "./interview-questions";

const data = prepData as PrepModulesData;

export const PREP_MODULES: PrepModule[] = data.modules;

export const PREP_MODULE_SLUGS = PREP_MODULES.map((m) => m.slug);

export const PREP_PROJECTS = PREP_MODULES.filter((m) => m.kind === "project");

export const PREP_TOPICS = PREP_MODULES.filter((m) => m.kind === "topic");

export const PREP_TOTAL_QUESTIONS = PREP_MODULES.reduce(
  (n, m) => n + m.questions.length,
  0
);

export const GRAND_TOTAL_QUESTIONS =
  TOTAL_QUESTION_COUNT + PREP_TOTAL_QUESTIONS;

export function getPrepModule(slug: string): PrepModule | undefined {
  return PREP_MODULES.find((m) => m.slug === slug);
}

export function buildSearchIndex(): SearchableQuestion[] {
  const prep: SearchableQuestion[] = PREP_MODULES.flatMap((mod) =>
    mod.questions.map((q) => ({
      id: q.id,
      moduleSlug: mod.slug,
      moduleTitle: mod.title,
      number: q.number,
      title: q.title,
      source: "prep" as const,
    }))
  );

  const legacy: SearchableQuestion[] = INTERVIEW_QUESTION_BANK.flatMap(
    (section) => {
      const all = [
        ...section.questions,
        ...section.subsections.flatMap((s) => s.questions),
      ];
      return all.map((q) => ({
        id: `legacy-${q.id}`,
        moduleSlug: "question-bank",
        moduleTitle: section.title,
        number: String(q.id),
        title: q.text,
        source: "legacy" as const,
      }));
    }
  );

  return [...prep, ...legacy];
}
