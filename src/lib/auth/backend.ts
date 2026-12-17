import { env } from "@/lib/env";

import { normalizeRoles } from "./roles";
import type { AuthUser, PreferredLanguage } from "./types";

const API_BASE_URL = env.apiUrl;
const REQUEST_TIMEOUT_MS = 25_000;

interface Envelope<T> {
  success?: boolean;
  message?: string;
  data?: T;
  meta?: unknown;
  errors?: unknown;
}

export interface LaravelPaginationMeta {
  /** Present on the notification list so the bell needs only one request. */
  unread_count?: number;
  current_page: number;
  per_page: number;
  total: number;
  last_page: number;
}

export interface LaravelUser {
  id?: unknown;
  name?: unknown;
  mobile?: unknown;
  email?: unknown;
  roles?: unknown;
  permissions?: unknown;
  preferred_language?: unknown;
  two_factor_enabled?: unknown;
  farmer_code?: unknown;
}

interface LaravelRequestOptions {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  body?: unknown;
  token?: string;
}

export class LaravelError extends Error {
  readonly status: number;
  readonly errors?: Record<string, string[]>;
  readonly retryAfterSeconds?: number;

  constructor(
    message: string,
    status: number,
    errors?: Record<string, string[]>,
    retryAfterSeconds?: number,
  ) {
    super(message);
    this.name = "LaravelError";
    this.status = status;
    this.errors = errors;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

function isErrorMap(value: unknown): value is Record<string, string[]> {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    return false;
  }

  return Object.values(value).every(
    (entry) => Array.isArray(entry) && entry.every((item) => typeof item === "string"),
  );
}

function readRetryAfter(value: string | null): number | undefined {
  if (!value) return undefined;

  const seconds = Number.parseInt(value, 10);

  return Number.isFinite(seconds) && seconds >= 0 ? seconds : undefined;
}

function readPaginationMeta(value: unknown): LaravelPaginationMeta | undefined {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    return undefined;
  }

  const meta = value as Record<string, unknown>;
  const fields = ["current_page", "per_page", "total", "last_page"] as const;

  if (!fields.every((field) => Number.isInteger(meta[field]))) return undefined;

  return {
    current_page: meta.current_page as number,
    per_page: meta.per_page as number,
    total: meta.total as number,
    last_page: meta.last_page as number,
    ...(Number.isInteger(meta.unread_count)
      ? { unread_count: meta.unread_count as number }
      : {}),
  };
}

/** Call Laravel from the Next.js server only. Never import this in client code. */
export async function callLaravel<T>(
  path: string,
  options: LaravelRequestOptions = {},
): Promise<{ data: T; message: string; meta?: LaravelPaginationMeta }> {
  const url = `${API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`;

  let response: Response;

  try {
    response = await fetch(url, {
      method: options.method ?? "GET",
      headers: {
        Accept: "application/json",
        ...(options.body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}),
      },
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      cache: "no-store",
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch {
    throw new LaravelError("The authentication service is unavailable.", 502);
  }

  const payload = (await response.json().catch(() => null)) as Envelope<T> | null;

  if (!response.ok) {
    throw new LaravelError(
      payload && typeof payload.message === "string"
        ? payload.message
        : "The authentication request failed.",
      response.status,
      isErrorMap(payload?.errors) ? payload.errors : undefined,
      readRetryAfter(response.headers.get("retry-after")),
    );
  }

  if (!payload || payload.success !== true) {
    throw new LaravelError(
      "The authentication service returned an invalid response.",
      502,
    );
  }

  const meta = readPaginationMeta(payload.meta);

  return {
    data: payload.data as T,
    message: payload.message ?? "",
    ...(meta ? { meta } : {}),
  };
}

/** Multipart upload helper for image endpoints. Server-only. */
export async function callLaravelMultipart<T>(
  path: string,
  field: string,
  file: File,
  token: string,
): Promise<{ data: T; message: string }> {
  const url = `${API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`;
  const form = new FormData();
  form.append(field, file, file.name || "upload.jpg");

  let response: Response;

  try {
    response = await fetch(url, {
      method: "POST",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: form,
      cache: "no-store",
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch {
    throw new LaravelError("The service is unavailable.", 502);
  }

  const payload = (await response.json().catch(() => null)) as Envelope<T> | null;

  if (!response.ok) {
    throw new LaravelError(
      payload && typeof payload.message === "string"
        ? payload.message
        : "The upload failed.",
      response.status,
      isErrorMap(payload?.errors) ? payload.errors : undefined,
    );
  }

  if (!payload || payload.success !== true) {
    throw new LaravelError("The service returned an invalid response.", 502);
  }

  return { data: payload.data as T, message: payload.message ?? "" };
}

function readPreferredLanguage(value: unknown): PreferredLanguage {
  return value === "en" ? "en" : "ne";
}

/** Strip contact details and unknown fields from Laravel's user payload. */
export function toAuthUser(value: LaravelUser): AuthUser {
  const id = typeof value.id === "number" ? value.id : Number(value.id);

  if (!Number.isInteger(id) || id <= 0) {
    throw new LaravelError("The authentication service returned an invalid user.", 502);
  }

  const name =
    typeof value.name === "string" && value.name.trim().length > 0
      ? value.name.trim()
      : "FEEDAX user";

  return {
    id,
    name,
    roles: normalizeRoles(Array.isArray(value.roles) ? value.roles : []),
    permissions: normalizeRoles(
      Array.isArray(value.permissions) ? value.permissions : [],
    ),
    preferredLanguage: readPreferredLanguage(value.preferred_language),
    twoFactorEnabled: value.two_factor_enabled === true,
    farmerCode:
      typeof value.farmer_code === "string" && value.farmer_code.length > 0
        ? value.farmer_code
        : null,
  };
}
