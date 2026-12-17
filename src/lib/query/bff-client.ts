"use client";

const REQUEST_TIMEOUT_MS = 10_000;

export class BffError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "BffError";
    this.status = status;
  }
}

/**
 * GET JSON from a same-origin BFF route handler (`/api/bff/...`).
 *
 * The HttpOnly session cookie travels automatically; the token itself is
 * never exposed to the browser. Responses are never cached: every query
 * decides its own freshness through TanStack `staleTime`.
 */
export async function fetchBff<T>(path: string, signal?: AbortSignal): Promise<T> {
  let response: Response;

  try {
    response = await fetch(path, {
      method: "GET",
      credentials: "same-origin",
      cache: "no-store",
      headers: { Accept: "application/json" },
      signal: signal
        ? AbortSignal.any([signal, AbortSignal.timeout(REQUEST_TIMEOUT_MS)])
        : AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch {
    throw new BffError("The service is unreachable. Check your connection.", 0);
  }

  const payload = (await response.json().catch(() => null)) as {
    message?: unknown;
  } | null;

  if (!response.ok) {
    throw new BffError(
      typeof payload?.message === "string"
        ? payload.message
        : "The request failed. Please try again.",
      response.status,
    );
  }

  return payload as T;
}
