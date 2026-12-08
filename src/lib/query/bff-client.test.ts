import { afterEach, describe, expect, it, vi } from "vitest";

import { BffError, fetchBff } from "./bff-client";

function jsonResponse(payload: unknown, status: number): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("fetchBff", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("returns the parsed payload for same-origin GET requests", async () => {
    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      expect(url).toBe("/api/bff/farmer/animals?page=1");
      expect(init?.method).toBe("GET");
      expect(init?.credentials).toBe("same-origin");
      expect(init?.cache).toBe("no-store");

      return jsonResponse({ status: "ok", rows: [] }, 200);
    });
    vi.stubGlobal("fetch", fetchMock);

    const payload = await fetchBff<{ status: string }>(
      "/api/bff/farmer/animals?page=1",
    );

    expect(payload).toEqual({ status: "ok", rows: [] });
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it("throws a BffError with the server message on failure", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => jsonResponse({ message: "Sign in again." }, 401)),
    );

    const error = await fetchBff("/api/bff/farmer/animals").catch(
      (cause: unknown) => cause,
    );

    expect(error).toBeInstanceOf(BffError);
    expect((error as BffError).status).toBe(401);
    expect((error as BffError).message).toBe("Sign in again.");
  });

  it("throws a connection error when the network fails", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new TypeError("fetch failed");
      }),
    );

    const error = await fetchBff("/api/bff/farmer/animals").catch(
      (cause: unknown) => cause,
    );

    expect(error).toBeInstanceOf(BffError);
    expect((error as BffError).status).toBe(0);
  });
});
