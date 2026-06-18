"use server";

import type { ScanResumePayload } from "@/services/analysis.service";
import { analysisService } from "@/services/analysis.service";
import type { AnalysisResult } from "@/types/analysis";

/**
 * Server Action entry point for resume scan.
 * Call from client forms so BACKEND_API_URL never ships to the browser.
 */
export async function submitResumeAnalysis(
  payload: ScanResumePayload
): Promise<AnalysisResult> {
  return analysisService.scanResume(payload);
}
