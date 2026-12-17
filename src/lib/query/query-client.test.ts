import { describe, expect, it } from "vitest";

import {
  getBrowserQueryClient,
  makeQueryClient,
  QUERY_GC_TIME_MS,
  QUERY_STALE_TIME_MS,
  resetBrowserQueryClient,
} from "./query-client";

describe("makeQueryClient", () => {
  it("uses conservative defaults for metered mobile connections", () => {
    const client = makeQueryClient();
    const defaults = client.getDefaultOptions().queries;

    expect(defaults?.staleTime).toBe(QUERY_STALE_TIME_MS.interactive);
    expect(defaults?.gcTime).toBe(QUERY_GC_TIME_MS);
    expect(defaults?.retry).toBe(1);
    // No silent refetch storms when the tab regains focus.
    expect(defaults?.refetchOnWindowFocus).toBe(false);
    expect(defaults?.refetchOnReconnect).toBe(true);
    // Views render their own loading/error states.
    expect(defaults?.throwOnError).toBe(false);

    client.clear();
  });

  it("prefers interactive lists fresh and reference data cached longer", () => {
    expect(QUERY_STALE_TIME_MS.reference).toBeGreaterThan(
      QUERY_STALE_TIME_MS.interactive,
    );
    expect(QUERY_STALE_TIME_MS.serverPrefetch).toBeGreaterThanOrEqual(
      QUERY_STALE_TIME_MS.interactive,
    );
  });
});

describe("browser query client isolation", () => {
  it("reuses one singleton and drops it on reset", () => {
    const first = getBrowserQueryClient();
    const second = getBrowserQueryClient();

    expect(second).toBe(first);

    resetBrowserQueryClient();

    expect(getBrowserQueryClient()).not.toBe(first);
    resetBrowserQueryClient();
  });
});
