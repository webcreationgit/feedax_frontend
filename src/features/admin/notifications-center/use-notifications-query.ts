"use client";

import {
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
  type UseMutationResult,
  type UseQueryResult,
} from "@tanstack/react-query";

import type { AdminActionResult, AdminListResult } from "@/features/admin/types";
import { BffError, fetchBff } from "@/lib/query/bff-client";
import { QUERY_STALE_TIME_MS } from "@/lib/query/query-client";
import {
  queryKeys,
  type NotificationListFilters,
  type SentNotificationFilters,
} from "@/lib/query/query-keys";

import {
  markAllNotificationsReadAction,
  markNotificationReadAction,
} from "./actions";
import type { AdminNotificationItem, AdminSentNotification } from "./types";

function toListResult<T>(error: unknown): AdminListResult<T> {
  if (error instanceof BffError && (error.status === 401 || error.status === 403)) {
    return { status: "forbidden" };
  }

  return { status: "unavailable" };
}

/** Personal inbox shared by the notification bell and inbox pages. */
export function useNotificationsList(
  filters: NotificationListFilters,
  initialData?: AdminListResult<AdminNotificationItem>,
): UseQueryResult<AdminListResult<AdminNotificationItem>> {
  return useQuery({
    queryKey: queryKeys.admin.notifications(filters),
    queryFn: async ({ signal }) => {
      try {
        return await fetchBff<AdminListResult<AdminNotificationItem>>(
          `/api/bff/admin/notifications?page=${filters.page}${filters.unreadOnly ? "&unread=1" : ""}`,
          signal,
        );
      } catch (error) {
        return toListResult<AdminNotificationItem>(error);
      }
    },
    initialData,
    staleTime: 5_000,
    refetchInterval: (query) => query.state.data?.status === "forbidden" ? false : 5_000,
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: true,
    placeholderData: (previous) => previous,
  });
}

/** Admin sent-notification history with server-side search + pagination. */
export function useSentNotifications(
  filters: SentNotificationFilters,
): UseQueryResult<AdminListResult<AdminSentNotification>> {
  return useQuery({
    queryKey: queryKeys.admin.sentNotifications(filters),
    queryFn: async () => {
      const params = new URLSearchParams({
        page: String(filters.page),
      });

      if (filters.q) params.set("q", filters.q);
      if (filters.notificationType) {
        params.set("notification_type", filters.notificationType);
      }

      try {
        return await fetchBff<AdminListResult<AdminSentNotification>>(
          `/api/bff/admin/notifications/sent?${params.toString()}`,
        );
      } catch (error) {
        return toListResult<AdminSentNotification>(error);
      }
    },
    staleTime: QUERY_STALE_TIME_MS.reference,
    placeholderData: (previous) => previous,
  });
}

type InboxSnapshot = Array<
  [readonly unknown[], AdminListResult<AdminNotificationItem> | undefined]
>;

function snapshotInbox(queryClient: QueryClient): InboxSnapshot {
  return queryClient.getQueriesData<AdminListResult<AdminNotificationItem>>({
    queryKey: queryKeys.admin.notificationsRoot,
  });
}

function applyReadOptimistic(
  queryClient: QueryClient,
  ids: number[] | "all",
): void {
  const readAt = new Date().toISOString();

  for (const [key, data] of snapshotInbox(queryClient)) {
    if (!data || data.status !== "ok") continue;

    const next: AdminListResult<AdminNotificationItem> = {
      ...data,
      rows: data.rows.map((row) =>
        (ids === "all" || ids.includes(row.id)) && !row.read_at
          ? { ...row, read_at: readAt }
          : row,
      ),
    };
    queryClient.setQueryData(key, next);
  }
}

function rollbackInbox(queryClient: QueryClient, snapshot: InboxSnapshot): void {
  for (const [key, data] of snapshot) {
    queryClient.setQueryData(key, data);
  }
}

function invalidateInbox(queryClient: QueryClient): void {
  // Server actions already revalidate the RSC path; refresh the client cache
  // too so both rendering models agree (mut-invalidate-queries).
  void queryClient.invalidateQueries({
    queryKey: queryKeys.admin.notificationsRoot,
  });
}

/** Mark one inbox notification read with an optimistic pill update + rollback. */
export function useMarkNotificationRead(): UseMutationResult<
  AdminActionResult,
  Error,
  number
> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => markNotificationReadAction(id),
    onMutate: async (id) => {
      await queryClient.cancelQueries({
        queryKey: queryKeys.admin.notificationsRoot,
      });

      const snapshot = snapshotInbox(queryClient);
      applyReadOptimistic(queryClient, [id]);

      return { snapshot };
    },
    onError: (_error, _id, context) => {
      if (context) rollbackInbox(queryClient, context.snapshot);
    },
    onSettled: (result, _error, _id, context) => {
      if (result?.success === false && context) rollbackInbox(queryClient, context.snapshot);
      if (result?.success !== false) invalidateInbox(queryClient);
    },
  });
}

/** Mark the whole inbox read with an optimistic update + rollback. */
export function useMarkAllNotificationsRead(): UseMutationResult<
  AdminActionResult,
  Error,
  void
> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => markAllNotificationsReadAction(),
    onMutate: async () => {
      await queryClient.cancelQueries({
        queryKey: queryKeys.admin.notificationsRoot,
      });

      const snapshot = snapshotInbox(queryClient);
      applyReadOptimistic(queryClient, "all");

      return { snapshot };
    },
    onError: (_error, _variables, context) => {
      if (context) rollbackInbox(queryClient, context.snapshot);
    },
    onSettled: (result, _error, _variables, context) => {
      if (result?.success === false && context) rollbackInbox(queryClient, context.snapshot);
      if (result?.success !== false) invalidateInbox(queryClient);
    },
  });
}
