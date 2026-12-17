"use client";

import { CheckCheck } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { DataTableColumn } from "@/components/ui/data-table";
import { AdminListUnavailable } from "@/features/admin/admin-ui";
import {
  RestronpDirectory,
  RestronpSnCell,
  RestronpStatusPill,
} from "@/features/admin/restronp-ui";
import { useTranslation } from "@/hooks/use-translation";
import { formatDateTime } from "@/lib/i18n/format";

import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotificationsList,
} from "./use-notifications-query";
import type { AdminNotificationItem } from "./types";

/**
 * Admin notification inbox driven by TanStack Query.
 *
 * `page` comes from the URL (server-prefetched into the HydrationBoundary),
 * so pagination links, the back button and shared URLs behave exactly as
 * before. The client cache adds instant revisits, background refetch and
 * optimistic read-state updates on top.
 */
export function NotificationsInboxQueryView({ page }: { page: number }) {
  const { t, locale } = useTranslation();
  const { data, isPending: listPending } = useNotificationsList({ page });
  const markOne = useMarkNotificationRead();
  const markAll = useMarkAllNotificationsRead();

  const pending = markOne.isPending || markAll.isPending;
  const result = data ?? { status: "unavailable" as const };

  const columns: DataTableColumn<AdminNotificationItem>[] = [
    { key: "sn", header: "S.N", cell: (r) => <RestronpSnCell value={r.id} /> },
    {
      key: "title",
      header: t("admin.columns.message"),
      cell: (r) => (
        <div className="min-w-0 max-w-md">
          <p className="font-semibold text-ink">{r.title ?? t("admin.value.notSet")}</p>
          {r.message && <p className="mt-0.5 text-xs text-muted">{r.message}</p>}
        </div>
      ),
    },
    {
      key: "type",
      header: t("admin.columns.notificationType"),
      cell: (r) => r.notification_type ?? t("admin.value.notSet"),
    },
    {
      key: "status",
      header: t("admin.columns.read"),
      cell: (r) => (
        <RestronpStatusPill
          label={r.read_at ? t("admin.columns.read") : "Unread"}
          tone={r.read_at ? "neutral" : "emerald"}
        />
      ),
    },
    {
      key: "created",
      header: t("admin.columns.detected"),
      cell: (r) =>
        r.created_at ? formatDateTime(r.created_at, locale) : t("admin.value.notSet"),
    },
    {
      key: "actions",
      header: t("admin.columns.actions"),
      cell: (r) =>
        !r.read_at ? (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            disabled={pending}
            onClick={() => markOne.mutate(r.id)}
          >
            {t("admin.columns.read")}
          </Button>
        ) : null,
    },
  ];

  if (!data) {
    // Only reachable when the server prefetch was skipped; the query is
    // already in flight and will populate the view on success.
    if (listPending) {
      return (
        <div
          aria-busy="true"
          aria-label={t("common.loading")}
          className="space-y-3"
        >
          {[0, 1, 2].map((index) => (
            <div
              key={index}
              className="h-16 animate-pulse rounded-control bg-surface"
            />
          ))}
        </div>
      );
    }

    return <AdminListUnavailable status="unavailable" />;
  }

  return (
    <RestronpDirectory
      title={t("admin.notifications.title")}
      description={t("admin.notifications.description")}
      basePath="/admin/notifications"
      query={{}}
      result={result}
      columns={columns}
      rowKey={(row) => String(row.id)}
      emptyTitle={t("admin.notifications.empty")}
      headerActions={
        <Button
          type="button"
          size="sm"
          disabled={pending}
          onClick={() => markAll.mutate()}
          className="bg-brand-600 text-white hover:bg-brand-700"
        >
          <CheckCheck className="mr-1.5 size-4" />
          {t("admin.notifications.markAllRead")}
        </Button>
      }
    />
  );
}
