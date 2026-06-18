import { api } from "@/lib/api/client";
import type {
  AnalysisResult,
  EvaluationRequest,
  EvaluationResponse,
  Seniority,
} from "@/types/analysis";

/**
 * Domain service for resume scanning + question generation flows.
 * Encapsulates every backend interaction so UI components stay
 * presentational and untestable code stays out of the React tree.
 */

export interface ScanResumePayload {
  file: File;
  companyName: string;
  roleName: string;
  seniority: Seniority;
}

export const analysisService = {
  /** POST /api/v1/analysis/scan — uploads resume + metadata. */
  scanResume({
    file,
    companyName,
    roleName,
    seniority,
  }: ScanResumePayload): Promise<AnalysisResult> {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("companyName", companyName);
    formData.append("roleName", roleName);
    formData.append("seniority", seniority);

    return api.post<AnalysisResult>("/api/v1/analysis/scan", { formData });
  },

  /** GET /api/v1/analysis/:id — fetch a prior analysis. */
  getAnalysis(id: string): Promise<AnalysisResult> {
    return api.get<AnalysisResult>(`/api/v1/analysis/${id}`);
  },

  /** POST /api/v1/analysis/:id/responses/evaluate — score a candidate answer. */
  evaluateResponse(
    analysisId: string,
    payload: EvaluationRequest
  ): Promise<EvaluationResponse> {
    return api.post<EvaluationResponse>(
      `/api/v1/analysis/${analysisId}/responses/evaluate`,
      { json: payload }
    );
  },
};
