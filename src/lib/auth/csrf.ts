import { randomBytes, timingSafeEqual } from "node:crypto";

export const CSRF_COOKIE_NAME = "feedax_csrf";
export const CSRF_HEADER_NAME = "x-csrf-token";

/** 32 random bytes encoded as base64url always produce 43 characters. */
const CSRF_TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;

export function generateCsrfToken(): string {
  return randomBytes(32).toString("base64url");
}

export function isCsrfToken(value: unknown): value is string {
  return typeof value === "string" && CSRF_TOKEN_PATTERN.test(value);
}

export function csrfTokensMatch(expected: unknown, received: unknown): boolean {
  if (!isCsrfToken(expected) || !isCsrfToken(received)) return false;

  const expectedBuffer = Buffer.from(expected);
  const receivedBuffer = Buffer.from(received);

  return (
    expectedBuffer.length === receivedBuffer.length &&
    timingSafeEqual(expectedBuffer, receivedBuffer)
  );
}
