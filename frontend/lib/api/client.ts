import { env } from "@/config/env";

/**
 * Lightweight, framework-agnostic API client for talking to the
 * Spring Boot backend. Designed to be called from server components,
 * route handlers, or service-layer modules — NOT directly from client
 * components, so that we never leak server-only env or tokens.
 */

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly body?: unknown
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export interface RequestOptions extends Omit<RequestInit, "body"> {
  /** JSON body — automatically stringified and content-type set. */
  json?: unknown;
  /** Multipart body — passed through as FormData. */
  formData?: FormData;
  /** ISR / Next data-cache options. */
  next?: NextFetchRequestConfig;
}

async function request<T>(
  path: string,
  options: RequestOptions = {}
): Promise<T> {
  const { json, formData, headers, next, ...rest } = options;

  const url = path.startsWith("http")
    ? path
    : `${env.BACKEND_API_URL.replace(/\/$/, "")}${
        path.startsWith("/") ? path : `/${path}`
      }`;

  const init: RequestInit = {
    ...rest,
    headers: {
      Accept: "application/json",
      ...(json !== undefined ? { "Content-Type": "application/json" } : {}),
      ...(headers as Record<string, string> | undefined),
    },
    body:
      json !== undefined
        ? JSON.stringify(json)
        : (formData as BodyInit | undefined),
  };

  const res = await fetch(url, { ...init, next });

  if (!res.ok) {
    let body: unknown = undefined;
    try {
      body = await res.json();
    } catch {
      /* swallow parse errors */
    }
    throw new ApiError(
      res.status,
      `Request to ${url} failed with status ${res.status}`,
      body
    );
  }

  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

export const api = {
  get: <T>(path: string, options?: RequestOptions) =>
    request<T>(path, { ...options, method: "GET" }),
  post: <T>(path: string, options?: RequestOptions) =>
    request<T>(path, { ...options, method: "POST" }),
  put: <T>(path: string, options?: RequestOptions) =>
    request<T>(path, { ...options, method: "PUT" }),
  delete: <T>(path: string, options?: RequestOptions) =>
    request<T>(path, { ...options, method: "DELETE" }),
};
