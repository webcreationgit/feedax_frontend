import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/auth/session", () => ({
  getSessionToken: async () => "session-token",
}));

import { setConsentDecision } from "./data";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe("setConsentDecision", () => {
  it("posts the decision to the farmer's own consent endpoint", async () => {
    const fetchMock = vi.fn<(_url: string, _init: RequestInit) => Promise<unknown>>(async () => ({
      ok: true,
      status: 201,
      headers: new Headers(),
      json: async () => ({ success: true, message: "Consent decision recorded." }),
    }));

    vi.stubGlobal("fetch", fetchMock);

    await expect(setConsentDecision("FDX-F-0001", 4, 41, "withdrawn")).resolves.toBe(
      true,
    );

    const [url, init] = fetchMock.mock.calls[0];

    expect(url).toContain("/farmers/FDX-F-0001/consents");
    expect(init.method).toBe("POST");
    expect(JSON.parse(String(init.body))).toEqual({
      consent_type_id: 4,
      consent_version_id: 41,
      decision: "withdrawn",
      method: "app",
    });
    expect((init.headers as Record<string, string>).Authorization).toBe(
      "Bearer session-token",
    );
  });

  it("reports failure when Laravel refuses the decision", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: false,
        status: 403,
        headers: new Headers(),
        json: async () => ({ success: false, message: "Forbidden." }),
      })),
    );

    await expect(setConsentDecision("FDX-F-0001", 4, 41, "granted")).resolves.toBe(
      false,
    );
  });
});
