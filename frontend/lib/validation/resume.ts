import {
  ACCEPTED_RESUME_EXTENSIONS,
  ACCEPTED_RESUME_MIME_TYPES,
  MAX_RESUME_SIZE_BYTES,
} from "@/lib/constants/upload";

export interface ResumeValidationResult {
  valid: boolean;
  error?: string;
}

function hasAcceptedExtension(fileName: string): boolean {
  const lower = fileName.toLowerCase();
  return ACCEPTED_RESUME_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

/**
 * Client-side guard before multipart upload. Mirrors backend constraints
 * documented in the InsightQ blueprint (5 MB, PDF/DOCX only).
 */
export function validateResumeFile(file: File): ResumeValidationResult {
  if (file.size > MAX_RESUME_SIZE_BYTES) {
    return {
      valid: false,
      error: "Resume must be 5 MB or smaller.",
    };
  }

  const mimeOk = ACCEPTED_RESUME_MIME_TYPES.includes(
    file.type as (typeof ACCEPTED_RESUME_MIME_TYPES)[number]
  );
  const extOk = hasAcceptedExtension(file.name);

  if (!mimeOk && !extOk) {
    return {
      valid: false,
      error: "Only PDF or DOCX files are supported.",
    };
  }

  return { valid: true };
}
