/** UI tab identifiers for the results question browser. */
export type QuestionTabId = "technical" | "behavioral" | "resume-deep-dive";

export interface QuestionTab {
  id: QuestionTabId;
  label: string;
}

export const QUESTION_TABS: ReadonlyArray<QuestionTab> = [
  { id: "technical", label: "Technical" },
  { id: "behavioral", label: "Behavioral" },
  { id: "resume-deep-dive", label: "Resume Deep-Dive" },
];

export interface DisplayQuestion {
  id: string;
  category: string;
  difficulty: "Easy" | "Medium" | "Hard";
  questionText: string;
  hint: string;
  tab: QuestionTabId;
}

export interface AnalysisSession {
  company: string;
  role: string;
  fileName: string;
}
