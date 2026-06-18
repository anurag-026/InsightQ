/**
 * Prepared answers keyed by question ID (1–230).
 * Add entries here as you write your answers — the UI reads from this map.
 *
 * @example
 * export const INTERVIEW_ANSWERS: Partial<Record<number, string>> = {
 *   1: "I'm a CS grad who started in frontend at…",
 *   26: "Both transfers acquire locks in account-ID order…",
 * };
 */
export const INTERVIEW_ANSWERS: Partial<Record<number, string>> = {};

export function getAnswerForQuestion(questionId: number): string | undefined {
  return INTERVIEW_ANSWERS[questionId];
}
