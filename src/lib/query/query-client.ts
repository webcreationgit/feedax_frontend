import { QueryClient } from "@tanstack/react-query";

/**
 * Central TanStack Query client factory.
 *
 * - Server Components / Route Handlers: call `makeQueryClient()` per request
 *   so prefetched data is never shared between users (ssr-per-request-client).
 * - Browser: use `getBrowserQueryClient()` for a single app-wide singleton.
 * - Login/logout/account switch: call `resetBrowserQueryClient()` so one
 *   user's personalized rows are never served to the next user.
 */

export const QUERY_STALE_TIME_MS = {
  /** Rapidly changing lists (inbox, animal lists). */
  interactive: 30_000,
  /** Slowly changing records (sent history, reference data). */
  reference: 5 * 60_000,
  /** Prefetch on the server: stay fresh through hydration. */
  serverPrefetch: 60_000,
} as const;

export const QUERY_GC_TIME_MS = 5 * 60_000;

export function makeQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: QUERY_STALE_TIME_MS.interactive,
        gcTime: QUERY_GC_TIME_MS,
        // One retry: Laravel validation/permission errors are final, and the
        // inline empty/error states already explain them. Retrying hides them.
        retry: 1,
        // Farmers are often on metered mobile data; do not refetch silently
        // when the tab regains focus. Explicit refresh controls refetch.
        refetchOnWindowFocus: false,
        refetchOnReconnect: true,
        // Views render their own loading/error/empty states from the
        // AdminListResult envelope; never throw into an error boundary.
        throwOnError: false,
      },
      mutations: {
        retry: false,
      },
    },
  });
}

let browserClient: QueryClient | undefined;

export function getBrowserQueryClient(): QueryClient {
  if (typeof window === "undefined") {
    // Rendered on the server outside a prefetch: return an isolated client.
    return makeQueryClient();
  }

  if (!browserClient) {
    browserClient = makeQueryClient();
  }

  return browserClient;
}

/**
 * Drop every cached query. Called after login, logout and OTP/account
 * switches so personalized data never leaks across users on one device.
 */
export function resetBrowserQueryClient(): void {
  browserClient?.clear();
  browserClient = undefined;
}
