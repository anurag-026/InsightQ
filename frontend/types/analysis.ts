/**
 * Shared TypeScript contracts that mirror the Spring Boot API.
 * Keep this file in lock-step with the backend record/DTO definitions.
 * Documented in the InsightQ system blueprint, section 5.
 */

export type QuestionType = "BEHAVIORAL" | "TECHNICAL" | "ARCHITECTURAL";
export type QuestionDifficulty = "EASY" | "MEDIUM" | "HARD";
export type Seniority = "JUNIOR" | "MID" | "SENIOR" | "LEAD";
export type AnalysisStatus = "PENDING" | "PROCESSING" | "COMPLETED" | "FAILED";

export interface InterviewQuestion {
  id: string;
  type: QuestionType;
  difficulty: QuestionDifficulty;
  targetSkill: string;
  questionText: string;
  expectedDirection: string;
}

export interface TargetMetadata {
  company: string;
  role: string;
  seniority: Seniority;
}

export interface AnalysisResult {
  analysisId: string;
  status: AnalysisStatus;
  targetMetadata: TargetMetadata;
  resumeAnalysisSummary: string;
  questions: InterviewQuestion[];
}

export interface EvaluationRequest {
  questionId: string;
  userResponseText: string;
  audioDurationSeconds?: number;
}

export interface EvaluationResponse {
  feedbackScore: number;
  strengths: string[];
  gaps: string[];
  betterPhrasingAlternative: string;
}
