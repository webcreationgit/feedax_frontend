import { NextResponse, type NextRequest } from "next/server";
import { describe, expect, it } from "vitest";

import {
  clearAuthCookies,
  csrfCookieOptions,
  isTrustedMutation,
  sessionCookieOptions,
  setAuthCookies,
} from "./bff";
import { SESSION_COOKIE_NAME } from "./constants";

function getSetCookies(response: NextResponse): string[] {
  const headers = response.headers as Headers & {
    getSetCookie?: () => string[];
  };

  return headers.getSetCookie?.() ?? [response.headers.get("set-cookie") ?? ""];
}

function requestWith(headers: Record<string, string>): NextRequest {
  return {
    headers: new Headers(headers),
    nextUrl: new URL("http://localhost:3000/api/auth/login"),
  } as unknown as NextRequest;
}

describe("isTrustedMutation", () => {
  it("accepts the origin the request actually arrived on", () => {
    // Same server, reached by IP: nextUrl.origin is localhost, Host is the IP.
    expect(
      isTrustedMutation(
        requestWith({ origin: "http://127.0.0.1:3000", host: "127.0.0.1:3000" }),
      ),
    ).toBe(true);

    expect(
      isTrustedMutation(
        requestWith({ origin: "http://localhost:3000", host: "localhost:3000" }),
      ),
    ).toBe(true);
  });

  it("rejects a foreign origin even when the Host matches nothing", () => {
    expect(
      isTrustedMutation(
        requestWith({ origin: "https://evil.example", host: "127.0.0.1:3000" }),
      ),
    ).toBe(false);

    expect(isTrustedMutation(requestWith({ origin: "http://127.0.0.1:3000" }))).toBe(
      false,
    );
  });

  it("falls back to Sec-Fetch-Site when no origin is sent", () => {
    expect(isTrustedMutation(requestWith({ "sec-fetch-site": "same-origin" }))).toBe(
      true,
    );
    expect(isTrustedMutation(requestWith({ "sec-fetch-site": "cross-site" }))).toBe(
      false,
    );
  });
});

describe("session cookies", () => {
  it("uses HttpOnly, SameSite=Lax and a 12-hour lifetime", () => {
    const options = sessionCookieOptions();

    expect(options).toMatchObject({
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 43_200,
    });
    expect(typeof options.secure).toBe("boolean");
  });

  it("keeps the CSRF cookie readable by the browser", () => {
    expect(csrfCookieOptions().httpOnly).toBe(false);
  });

  it("sets the session token and a CSRF token together", () => {
    const response = NextResponse.json({});
    setAuthCookies(response, "1|test-token");

    const cookies = getSetCookies(response).join("\n");

    expect(cookies).toContain(`${SESSION_COOKIE_NAME}=`);
    expect(cookies).toContain("feedax_csrf=");
    expect(cookies).toContain("HttpOnly");
    expect(cookies).toContain("SameSite=lax");
  });

  it("expires both cookies on logout", () => {
    const response = NextResponse.json({});
    clearAuthCookies(response);

    const cookies = getSetCookies(response).join("\n");

    expect(cookies).toContain(`${SESSION_COOKIE_NAME}=`);
    expect(cookies).toContain("feedax_csrf=");
    expect(cookies).toContain("Max-Age=0");
  });
});
