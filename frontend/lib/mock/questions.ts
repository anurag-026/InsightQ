import type { AnalysisSession } from "@/types/ui";

export const PROCESSING_MESSAGES = [
  "Extracting resume skills...",
  "Analyzing target role at {company}...",
  "Synthesizing behavioral and technical questions...",
  "Finalizing curriculum...",
] as const;

export function formatProcessingMessage(
  template: string,
  company: string
): string {
  return template.replace("{company}", company);
}

export function buildResultsSubtitle(session: AnalysisSession): string {
  return `Prepared for ${session.role} at ${session.company}`;
}
