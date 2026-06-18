import { SESSION_ANALYSIS_KEY } from "@/lib/constants/upload";
import type { AnalysisSession } from "@/types/ui";

export function saveAnalysisSession(session: AnalysisSession): void {
  if (typeof window === "undefined") return;
  sessionStorage.setItem(SESSION_ANALYSIS_KEY, JSON.stringify(session));
}

export function readAnalysisSession(): AnalysisSession | null {
  if (typeof window === "undefined") return null;
  const raw = sessionStorage.getItem(SESSION_ANALYSIS_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as AnalysisSession;
  } catch {
    return null;
  }
}

export function clearAnalysisSession(): void {
  if (typeof window === "undefined") return;
  sessionStorage.removeItem(SESSION_ANALYSIS_KEY);
}

export function sessionFromSearchParams(
  company: string | null,
  role: string | null,
  fileName?: string | null
): AnalysisSession | null {
  if (!company?.trim() || !role?.trim()) return null;
  return {
    company: company.trim(),
    role: role.trim(),
    fileName: fileName?.trim() || "resume.pdf",
  };
}
