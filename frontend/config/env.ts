import { z } from "zod";

/**
 * Runtime-validated environment variables.
 *
 * - Server-only secrets must NOT be prefixed with NEXT_PUBLIC_.
 * - Anything intended to ship to the browser must use NEXT_PUBLIC_*.
 * - Validation runs at module import time; missing values fail fast
 *   instead of silently breaking pages at runtime.
 */
const serverSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  BACKEND_API_URL: z
    .string()
    .url()
    .default("http://localhost:8080"),
});

const clientSchema = z.object({
  NEXT_PUBLIC_SITE_URL: z.string().url().optional(),
});

const _server = serverSchema.safeParse({
  NODE_ENV: process.env.NODE_ENV,
  BACKEND_API_URL: process.env.BACKEND_API_URL,
});

const _client = clientSchema.safeParse({
  NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
});

if (!_server.success) {
  console.error(
    "[env] Invalid server environment variables:",
    _server.error.flatten().fieldErrors
  );
  throw new Error("Invalid server environment variables. See logs.");
}

if (!_client.success) {
  console.error(
    "[env] Invalid client environment variables:",
    _client.error.flatten().fieldErrors
  );
  throw new Error("Invalid client environment variables. See logs.");
}

export const env = {
  ..._server.data,
  ..._client.data,
} as const;

export type Env = typeof env;
