/**
 * Auto-generated from interview-answers.md — do not edit by hand.
 * Regenerate: node scripts/generate-interview-answers.mjs
 */

import answersData from "./interview-answers.json";

export const INTERVIEW_ANSWERS: Partial<Record<number, string>> =
  answersData as Partial<Record<number, string>>;

export function getAnswerForQuestion(questionId: number): string | undefined {
  return INTERVIEW_ANSWERS[questionId];
}
