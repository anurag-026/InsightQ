/** Maximum resume upload size per product spec (5 MB). */
export const MAX_RESUME_SIZE_BYTES = 5 * 1024 * 1024;

/** MIME types accepted by the scan endpoint. */
export const ACCEPTED_RESUME_MIME_TYPES = [
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
] as const;

export const ACCEPTED_RESUME_EXTENSIONS = [".pdf", ".docx"] as const;

export const ACCEPTED_RESUME_ACCEPT_ATTR = [
  ...ACCEPTED_RESUME_MIME_TYPES,
  ...ACCEPTED_RESUME_EXTENSIONS,
].join(",");

export const SESSION_ANALYSIS_KEY = "insightq:analysis-session";
