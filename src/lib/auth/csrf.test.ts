import { describe, expect, it } from "vitest";

import { csrfTokensMatch, generateCsrfToken, isCsrfToken } from "./csrf";

describe("CSRF tokens", () => {
  it("generates a random base64url token", () => {
    const first = generateCsrfToken();
    const second = generateCsrfToken();

    expect(isCsrfToken(first)).toBe(true);
    expect(first).toHaveLength(43);
    expect(first).not.toBe(second);
  });

  it("matches only identical valid tokens", () => {
    const token = generateCsrfToken();

    expect(csrfTokensMatch(token, token)).toBe(true);
    expect(csrfTokensMatch(token, generateCsrfToken())).toBe(false);
    const changedLastCharacter = token.endsWith("A")
      ? `${token.slice(0, -1)}B`
      : `${token.slice(0, -1)}A`;

    expect(csrfTokensMatch(token, changedLastCharacter)).toBe(false);
    expect(csrfTokensMatch(token, "short")).toBe(false);
    expect(csrfTokensMatch(undefined, token)).toBe(false);
  });
});
