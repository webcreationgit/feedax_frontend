import { env } from "@/lib/env";
import type { ApiEnvelope, ApiErrorPayload } from "@/types/api";

export const API_BASE_URL = env.apiUrl;

/** Normalized error thrown for every failed API call. */
export class ApiError extends Error {
  readonly status: number;
  readonly errors?: Record<string, string[]>;

  constructor(message: string, status: number, errors?: Record<string, string[]>) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.errors = errors;
  }
}

export interface ApiRequestOptions extends Omit<RequestInit, "body"> {
  /** Serialized to JSON unless it is already a FormData instance. */
  body?: unknown;
}

const buildUrl = (path: string): string =>
  `${API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`;

/**
 * Single entry point for talking to the Laravel API.
 *
 * Unwraps the `data` key of the standard envelope and throws `ApiError` for
 * non-2xx responses so callers only deal with success values or one error type.
 */
export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const { body, headers, ...rest } = options;
  const isFormData = body instanceof FormData;

  const response = await fetch(buildUrl(path), {
    ...rest,
    cache: rest.cache ?? "no-store",
    headers: {
      Accept: "application/json",
      ...(body !== undefined && !isFormData
        ? { "Content-Type": "application/json" }
        : {}),
      ...headers,
    },
    body: body === undefined ? undefined : isFormData ? body : JSON.stringify(body),
  });

  if (response.status === 204) {
    return undefined as T;
  }

  const payload = (await response.json().catch(() => null)) as
    ApiEnvelope<T> | ApiErrorPayload | null;

  if (!response.ok) {
    const errorPayload = payload as ApiErrorPayload | null;

    throw new ApiError(
      errorPayload?.message ?? `Request failed with status ${response.status}`,
      response.status,
      errorPayload?.errors,
    );
  }

  return (payload as ApiEnvelope<T> | null)?.data as T;
}
