import { z } from "zod";

const serverSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
});

const clientSchema = z.object({
  NEXT_PUBLIC_SITE_URL: z.string().url().optional(),
});

const _server = serverSchema.safeParse({
  NODE_ENV: process.env.NODE_ENV,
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
