import type { AnalysisSession, DisplayQuestion, QuestionTabId } from "@/types/ui";

/** Demo payload matching the reference HTML until the backend is wired. */
export const MOCK_QUESTIONS: ReadonlyArray<DisplayQuestion> = [
  {
    id: "q-1",
    tab: "technical",
    category: "React Core",
    difficulty: "Hard",
    questionText:
      "Explain how the React Fiber architecture handles rendering interruptions compared to the old stack reconciler.",
    hint: "Focus on the concept of 'work units', time-slicing, and how requestIdleCallback (or its polyfill) allows React to yield control back to the browser to keep the main thread responsive.",
  },
  {
    id: "q-2",
    tab: "technical",
    category: "System Design",
    difficulty: "Medium",
    questionText:
      "Design the frontend architecture for Google Docs, focusing on real-time collaboration and state synchronization.",
    hint: "Discuss Operational Transformation (OT) or CRDTs for conflict resolution. Mention WebSockets for real-time updates and how you'd manage local optimistic UI updates versus server confirmation.",
  },
  {
    id: "q-3",
    tab: "behavioral",
    category: "Ownership",
    difficulty: "Medium",
    questionText:
      "Tell me about a time you had to push back on a product requirement that would have compromised frontend performance at scale.",
    hint: "Use STAR format. Emphasize data you brought (metrics, profiling), alternatives proposed, and how you aligned stakeholders without blocking delivery.",
  },
  {
    id: "q-4",
    tab: "behavioral",
    category: "Collaboration",
    difficulty: "Easy",
    questionText:
      "Describe how you partner with backend teams when API contracts are still evolving during a fast-moving sprint.",
    hint: "Mention contract-first discussions, mock servers, feature flags, and clear escalation paths when schema drift risks user-facing bugs.",
  },
  {
    id: "q-5",
    tab: "resume-deep-dive",
    category: "Experience Validation",
    difficulty: "Hard",
    questionText:
      "On your resume you mention leading a dashboard rewrite. Walk me through the performance bottlenecks you found and how you measured improvement.",
    hint: "Cite specific tools (Lighthouse, Web Vitals, React Profiler). Quantify before/after metrics and explain trade-offs in your component architecture.",
  },
  {
    id: "q-6",
    tab: "resume-deep-dive",
    category: "Gap Probe",
    difficulty: "Medium",
    questionText:
      "Your CV highlights React expertise but less evidence of testing strategy. How would you introduce reliable test coverage to a legacy UI codebase?",
    hint: "Discuss incremental adoption: critical-path integration tests first, then component tests with Testing Library, and CI gates on regressions.",
  },
];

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

export function getQuestionsForTab(
  tab: QuestionTabId,
  questions: ReadonlyArray<DisplayQuestion> = MOCK_QUESTIONS
): DisplayQuestion[] {
  return questions.filter((q) => q.tab === tab);
}
