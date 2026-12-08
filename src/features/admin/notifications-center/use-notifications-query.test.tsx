import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

// `./actions` is a "use server" boundary; the hooks only need a
// promise-returning function that can resolve or fail on demand.
const markOne = vi.fn();
const markAll = vi.fn();

vi.mock("./actions", () => ({
  markNotificationReadAction: (...args: unknown[]) => markOne(...args),
  markAllNotificationsReadAction: (...args: unknown[]) => markAll(...args),
}));

import type { AdminActionResult } from "@/features/admin/types";
import { queryKeys } from "@/lib/query/query-keys";

import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
} from "./use-notifications-query";
import type { AdminNotificationItem } from "./types";

const FILTERS = { page: 1 };
const ALREADY_READ = "2026-12-01T04:19:00Z";

function inboxRows(): AdminNotificationItem[] {
  return [
    {
      id: 1,
      notification_type: "data_quality",
      title: "Already read",
      message: null,
      read_at: ALREADY_READ,
      created_at: ALREADY_READ,
    },
    {
      id: 2,
      notification_type: "farmer_onboarding",
      title: "Pending approval",
      message: null,
      read_at: null,
      created_at: ALREADY_READ,
    },
  ];
}

function clientWithInbox(): QueryClient {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: Infinity },
      mutations: { retry: false },
    },
  });

  queryClient.setQueryData(queryKeys.admin.notifications(FILTERS), {
    status: "ok" as const,
    rows: inboxRows(),
    total: 2,
    page: 1,
    lastPage: 1,
  });

  return queryClient;
}

function readRows(queryClient: QueryClient): AdminNotificationItem[] {
  const data = queryClient.getQueryData<{
    status: "ok";
    rows: AdminNotificationItem[];
  }>(queryKeys.admin.notifications(FILTERS));

  return data?.rows ?? [];
}

function makeWrapper(queryClient: QueryClient) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
  };
}

describe("useMarkNotificationRead", () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it("marks the row read optimistically before the action settles", async () => {
    const queryClient = clientWithInbox();
    let resolveAction: ((value: AdminActionResult) => void) | undefined;

    markOne.mockImplementation(
      () =>
        new Promise<AdminActionResult>((resolve) => {
          resolveAction = resolve;
        }),
    );

    const { result } = renderHook(() => useMarkNotificationRead(), {
      wrapper: makeWrapper(queryClient),
    });

    let mutation: Promise<AdminActionResult> | undefined;

    act(() => {
      mutation = result.current.mutateAsync(2);
    });

    // The pill flips to read while the server action is still pending.
    await vi.waitFor(() =>
      expect(readRows(queryClient)[1]?.read_at).toEqual(expect.any(String)),
    );
    expect(result.current.isPending).toBe(true);

    await act(async () => {
      resolveAction?.({ success: true, message: "ok" });
      await mutation?.catch(() => undefined);
    });

    await vi.waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(markOne).toHaveBeenCalledTimes(1);
    expect(markOne).toHaveBeenCalledWith(2);
    expect(readRows(queryClient)[1]?.read_at).toEqual(expect.any(String));
  });

  it("rolls the optimistic change back when the action fails", async () => {
    const queryClient = clientWithInbox();
    let rejectAction: ((reason: Error) => void) | undefined;

    markOne.mockImplementation(
      () =>
        new Promise<AdminActionResult>((_resolve, reject) => {
          rejectAction = reject;
        }),
    );

    const { result } = renderHook(() => useMarkNotificationRead(), {
      wrapper: makeWrapper(queryClient),
    });

    let mutation: Promise<unknown> | undefined;

    act(() => {
      mutation = result.current.mutateAsync(2).catch(() => undefined);
    });

    await vi.waitFor(() =>
      expect(readRows(queryClient)[1]?.read_at).toEqual(expect.any(String)),
    );

    await act(async () => {
      rejectAction?.(new Error("Server action failed"));
      await mutation;
    });

    await vi.waitFor(() => expect(result.current.isError).toBe(true));

    // Both rows come back exactly as they were before the optimistic write.
    expect(readRows(queryClient)).toEqual(inboxRows());
  });

  it("leaves other rows untouched when the action fails fast", async () => {
    const queryClient = clientWithInbox();

    markOne.mockRejectedValue(new Error("boom"));

    const { result } = renderHook(() => useMarkNotificationRead(), {
      wrapper: makeWrapper(queryClient),
    });

    await act(async () => {
      await result.current.mutateAsync(2).catch(() => undefined);
    });

    const rows = readRows(queryClient);
    expect(rows[0]).toEqual(inboxRows()[0]);
    expect(rows[1]).toEqual(inboxRows()[1]);
  });
});

describe("useMarkAllNotificationsRead", () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it("marks every row optimistically and restores them all on failure", async () => {
    const queryClient = clientWithInbox();
    let rejectAction: ((reason: Error) => void) | undefined;

    markAll.mockImplementation(
      () =>
        new Promise<AdminActionResult>((_resolve, reject) => {
          rejectAction = reject;
        }),
    );

    const { result } = renderHook(() => useMarkAllNotificationsRead(), {
      wrapper: makeWrapper(queryClient),
    });

    let mutation: Promise<unknown> | undefined;

    act(() => {
      mutation = result.current.mutateAsync().catch(() => undefined);
    });

    await vi.waitFor(() =>
      expect(readRows(queryClient).every((row) => row.read_at !== null)).toBe(true),
    );

    await act(async () => {
      rejectAction?.(new Error("Server action failed"));
      await mutation;
    });

    await vi.waitFor(() => expect(result.current.isError).toBe(true));
    expect(readRows(queryClient)).toEqual(inboxRows());
  });

  it("keeps the read state when the action succeeds", async () => {
    const queryClient = clientWithInbox();

    markAll.mockResolvedValue({
      success: true,
      message: "All notifications marked as read.",
    });

    const { result } = renderHook(() => useMarkAllNotificationsRead(), {
      wrapper: makeWrapper(queryClient),
    });

    await act(async () => {
      await result.current.mutateAsync().catch(() => undefined);
    });

    await vi.waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(readRows(queryClient).every((row) => row.read_at !== null)).toBe(true);
    expect(markAll).toHaveBeenCalledTimes(1);
  });
});
