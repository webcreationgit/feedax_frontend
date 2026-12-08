"use client";

const CSRF_HEADER_NAME = "x-csrf-token";
const REQUEST_TIMEOUT_MS = 10_000;

export class AuthClientError extends Error {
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
    this.name = "AuthClientError";
    this.status = status;
    this.errors = errors;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

interface ErrorEnvelope {
  message?: unknown;
  errors?: unknown;
  retryAfterSeconds?: unknown;
}

function isErrorMap(value: unknown): value is Record<string, string[]> {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    return false;
  }

  return Object.values(value).every(
    (entry) => Array.isArray(entry) && entry.every((item) => typeof item === "string"),
  );
}

let csrfToken: string | null = null;
let csrfRequest: Promise<string> | null = null;

async function fetchCsrfToken(): Promise<string> {
  let response: Response;

  try {
    response = await fetch("/api/auth/csrf", {
      method: "GET",
      credentials: "same-origin",
      cache: "no-store",
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch {
    throw new AuthClientError("The authentication service is unavailable.", 0);
  }

  const payload = (await response.json().catch(() => null)) as {
    token?: unknown;
  } | null;

  if (!response.ok || typeof payload?.token !== "string") {
    throw new AuthClientError("Request verification could not start.", response.status);
  }

  return payload.token;
}

async function ensureCsrfToken(force = false): Promise<string> {
  if (force) {
    csrfToken = null;
    csrfRequest = null;
  }

  if (csrfToken) return csrfToken;

  if (!csrfRequest) {
    csrfRequest = fetchCsrfToken().then((token) => {
      csrfToken = token;
      return token;
    });
  }

  try {
    return await csrfRequest;
  } finally {
    csrfRequest = null;
  }
}

async function send(
  path: string,
  body: unknown,
  forceNewToken = false,
): Promise<Response> {
  const token = await ensureCsrfToken(forceNewToken);

  try {
    const response = await fetch(path, {
      method: "POST",
      credentials: "same-origin",
      cache: "no-store",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        [CSRF_HEADER_NAME]: token,
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    if (response.status === 403 && !forceNewToken) {
      const payload = (await response
        .clone()
        .json()
        .catch(() => null)) as ErrorEnvelope | null;

      // Refresh the CSRF token only when verification failed; do not replay an
      // inactive-account 403 and consume another login attempt.
      if (isErrorMap(payload?.errors) && payload.errors.request) {
        return send(path, body, true);
      }
    }

    return response;
  } catch {
    throw new AuthClientError("The authentication service is unavailable.", 0);
  }
}

/** POST JSON to an auth Route Handler; the HttpOnly session token stays server-side. */
export async function postAuth<T>(path: string, body: unknown): Promise<T> {
  const response = await send(path, body);
  const payload = (await response.json().catch(() => null)) as ErrorEnvelope | null;

  if (!response.ok) {
    throw new AuthClientError(
      typeof payload?.message === "string"
        ? payload.message
        : "The authentication request failed.",
      response.status,
      isErrorMap(payload?.errors) ? payload.errors : undefined,
      typeof payload?.retryAfterSeconds === "number"
        ? payload.retryAfterSeconds
        : undefined,
    );
  }

  if (payload === null) {
    throw new AuthClientError(
      "The authentication service returned an invalid response.",
      502,
    );
  }

  // Login/logout rotate or clear the CSRF cookie server-side.
  csrfToken = null;
  csrfRequest = null;

  return payload as T;
}
