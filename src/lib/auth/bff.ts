import { NextResponse, type NextRequest } from "next/server";

import {
  CSRF_COOKIE_NAME,
  CSRF_HEADER_NAME,
  csrfTokensMatch,
  generateCsrfToken,
  isCsrfToken,
} from "./csrf";
import { SESSION_COOKIE_NAME, SESSION_MAX_AGE_SECONDS } from "./constants";
import type { AuthErrorResponse } from "./types";

export const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, max-age=0",
} as const;

const isProduction = process.env.NODE_ENV === "production";

interface AuthCookieOptions {
  httpOnly: boolean;
  secure: boolean;
  sameSite: "lax";
  path: string;
  maxAge: number;
}

export function sessionCookieOptions(): AuthCookieOptions {
  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  };
}

export function csrfCookieOptions(): AuthCookieOptions {
  return {
    httpOnly: false,
    secure: isProduction,
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  };
}

export function jsonError(
  message: string,
  status: number,
  options: {
    errors?: Record<string, string[]>;
    retryAfterSeconds?: number;
  } = {},
): NextResponse {
  const headers: Record<string, string> = { ...NO_STORE_HEADERS };

  if (options.retryAfterSeconds !== undefined) {
    headers["Retry-After"] = String(options.retryAfterSeconds);
  }

  const body: AuthErrorResponse = {
    message,
    ...(options.errors ? { errors: options.errors } : {}),
    ...(options.retryAfterSeconds !== undefined
      ? { retryAfterSeconds: options.retryAfterSeconds }
      : {}),
  };

  return NextResponse.json(body, { status, headers });
}

export function isTrustedMutation(request: NextRequest): boolean {
  const origin = request.headers.get("origin");

  if (origin !== null) {
    // Compare against the Host the request actually arrived on, not Next's
    // canonical origin: the same server is reached as both localhost:3000 and
    // 127.0.0.1:3000 in development, and nextUrl.origin only matches one.
    const host = request.headers.get("host");

    if (!host) return false;

    try {
      return new URL(origin).host === host;
    } catch {
      return false;
    }
  }

  const fetchSite = request.headers.get("sec-fetch-site");

  return fetchSite === null || fetchSite === "same-origin" || fetchSite === "none";
}

/** Every state-changing auth endpoint requires a same-origin, CSRF-proof POST. */
export function guardMutation(request: NextRequest): NextResponse | null {
  if (!isTrustedMutation(request)) {
    return jsonError("Request origin could not be verified.", 403);
  }

  const cookieToken = request.cookies.get(CSRF_COOKIE_NAME)?.value;
  const headerToken = request.headers.get(CSRF_HEADER_NAME);

  if (!csrfTokensMatch(cookieToken, headerToken)) {
    return jsonError("Request verification failed.", 403, {
      errors: { request: ["verification_failed"] },
    });
  }

  return null;
}

export function setAuthCookies(response: NextResponse, token: string): void {
  response.cookies.set(SESSION_COOKIE_NAME, token, sessionCookieOptions());
  response.cookies.set(CSRF_COOKIE_NAME, generateCsrfToken(), csrfCookieOptions());
}

export function clearAuthCookies(response: NextResponse): void {
  response.cookies.set(SESSION_COOKIE_NAME, "", {
    ...sessionCookieOptions(),
    maxAge: 0,
  });
  response.cookies.set(CSRF_COOKIE_NAME, "", {
    ...csrfCookieOptions(),
    maxAge: 0,
  });
}

export function readSessionToken(request: NextRequest): string | null {
  return request.cookies.get(SESSION_COOKIE_NAME)?.value ?? null;
}

export function getOrCreateCsrfToken(request: NextRequest): string {
  const existing = request.cookies.get(CSRF_COOKIE_NAME)?.value;

  return isCsrfToken(existing) ? existing : generateCsrfToken();
}
