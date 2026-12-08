"use client";

import {
  flexRender,
  getCoreRowModel,
  useReactTable,
  type ColumnDef,
  type VisibilityState,
} from "@tanstack/react-table";
import { useMemo, useState } from "react";

import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { SearchInput } from "@/components/ui/search-input";
import {
  AdminFilterField,
  AdminFilters,
  AdminListUnavailable,
  AdminPager,
  adminSelectClassName,
} from "@/features/admin/admin-ui";
import {
  RestronpStatusPill,
  statusToneForValue,
} from "@/features/admin/restronp-ui";
import { useTranslation } from "@/hooks/use-translation";
import { formatDateTime } from "@/lib/i18n/format";
import { cn } from "@/utils/cn";

import { useSentNotifications } from "./use-notifications-query";
import type {
  AdminSentNotification,
  AdminSentNotificationFilters,
} from "./types";

const PAGE_SIZE = 20;

/**
 * Sent-history grid on TanStack Table with server-side pagination.
 *
 * The backend returns newest-first with no sort parameters, so the table runs
 * in manual-pagination mode only: sorting controls are deliberately absent
 * rather than faked on a single page. Page/search/type stay in the URL (the
 * server prefetches each combination), while column visibility is local UI
 * state on top of the same rows.
 */
export function SentHistoryQueryTable({
  filters,
  query,
  basePath = "/admin/notifications",
}: {
  filters: AdminSentNotificationFilters;
  query: Record<string, string>;
  basePath?: string;
}) {
  const { t, locale } = useTranslation();
  const { data, isPending } = useSentNotifications(filters);
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});

  const columns = useMemo<ColumnDef<AdminSentNotification>[]>(
    () => [
      {
        id: "message",
        header: () => t("admin.columns.message"),
        cell: ({ row }) => {
          const item = row.original;

          return (
            <div className="min-w-0 max-w-md">
              <p className="font-semibold text-ink">{item.title ?? "—"}</p>
              {item.message && (
                <p className="mt-0.5 text-xs text-muted">{item.message}</p>
              )}
              <p className="mt-0.5 text-[11px] text-muted">
                {(item.notification_type ?? "").replace(/_/g, " ")}
              </p>
            </div>
          );
        },
      },
      {
        id: "recipient",
        header: () => t("admin.notifications.recipient"),
        cell: ({ row }) => {
          const recipient = row.original.recipient;

          return (
            <div>
              <p className="font-medium text-ink">{recipient?.name ?? "—"}</p>
              {recipient?.mobile && (
                <p className="text-[11px] text-muted" dir="ltr">
                  {recipient.mobile}
                </p>
              )}
            </div>
          );
        },
      },
      {
        id: "delivery",
        header: () => t("admin.columns.status"),
        cell: ({ row }) => {
          const deliveries = row.original.deliveries;

          if (!deliveries || deliveries.length === 0) {
            return (
              <RestronpStatusPill
                label={t("admin.notifications.queued")}
                tone="neutral"
              />
            );
          }

          return (
            <div className="flex flex-wrap gap-1">
              {deliveries.map((delivery, index) => (
                <RestronpStatusPill
                  key={`${delivery.channel}-${index}`}
                  label={`${delivery.channel}: ${delivery.delivery_status}`}
                  tone={statusToneForValue(delivery.delivery_status)}
                />
              ))}
            </div>
          );
        },
      },
      {
        id: "sent",
        header: () => t("admin.columns.detected"),
        cell: ({ row }) =>
          row.original.created_at
            ? formatDateTime(row.original.created_at, locale)
            : t("admin.value.notSet"),
      },
    ],
    [locale, t],
  );

  const rows = data?.status === "ok" ? data.rows : [];
  const pageCount = data?.status === "ok" ? Math.max(1, data.lastPage) : 1;

  const table = useReactTable({
    data: rows,
    columns,
    pageCount,
    state: {
      pagination: { pageIndex: filters.page - 1, pageSize: PAGE_SIZE },
      columnVisibility,
    },
    onColumnVisibilityChange: setColumnVisibility,
    // Server owns paging/sorting: the table only renders the current page.
    manualPagination: true,
    autoResetPageIndex: false,
    getCoreRowModel: getCoreRowModel(),
  });

  return (
    <div className="space-y-4">
      <PageHeader
        title={t("admin.notifications.sentTitle")}
        description={t("admin.notifications.sentDescription")}
      />

      <AdminFilters action={basePath} resetHref={basePath}>
        <SearchInput
          label={t("admin.filters.search")}
          name="q"
          defaultValue={filters.q}
          placeholder={`${t("admin.columns.message")} / ${t("admin.notifications.recipient")}`}
          className="sm:w-80 lg:w-96"
        />
        <AdminFilterField
          label={t("admin.columns.notificationType")}
          htmlFor="sent-type"
        >
          <input
            id="sent-type"
            name="notification_type"
            defaultValue={filters.notificationType}
            placeholder="support_ticket_message"
            className={adminSelectClassName}
          />
        </AdminFilterField>
        <input type="hidden" name="tab" value="sent" />
      </AdminFilters>

      {!data ? (
        <Card padded={false} className="overflow-hidden border border-line bg-surface">
          <div aria-busy="true" className="space-y-2 p-4">
            {[0, 1, 2].map((index) => (
              <div
                key={index}
                className="h-14 animate-pulse rounded-control bg-canvas"
              />
            ))}
          </div>
        </Card>
      ) : data.status !== "ok" ? (
        <AdminListUnavailable status={data.status} />
      ) : (
        <Card padded={false} className="overflow-hidden border border-line bg-surface">
          {rows.length === 0 ? (
            <EmptyState compact title={t("admin.notifications.sentEmpty")} />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <caption className="sr-only">
                  {t("admin.notifications.sentTitle")}
                </caption>
                <thead className="border-b border-line bg-canvas text-left text-xs uppercase tracking-wide text-muted">
                  {table.getHeaderGroups().map((headerGroup) => (
                    <tr key={headerGroup.id}>
                      {headerGroup.headers.map((header) => (
                        <th
                          key={header.id}
                          scope="col"
                          className="px-4 py-3 font-semibold"
                        >
                          {header.isPlaceholder
                            ? null
                            : flexRender(
                                header.column.columnDef.header,
                                header.getContext(),
                              )}
                        </th>
                      ))}
                    </tr>
                  ))}
                </thead>
                <tbody className="divide-y divide-line">
                  {table.getRowModel().rows.map((row, index) => (
                    <tr key={row.original.id} className="hover:bg-canvas">
                      {row.getVisibleCells().map((cell) => (
                        <td key={cell.id} className="px-4 py-3 align-top">
                          {cell.column.id === "message" && (
                            <span className="mr-2 text-xs text-subtle">
                              {(filters.page - 1) * PAGE_SIZE + index + 1}.
                            </span>
                          )}
                          {flexRender(
                            cell.column.columnDef.cell,
                            cell.getContext(),
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <fieldset className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-line px-4 pt-3">
            <legend className="sr-only">{t("admin.table.columns")}</legend>
            {table.getAllLeafColumns().map((column) => (
              <label
                key={column.id}
                className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-muted"
              >
                <input
                  type="checkbox"
                  checked={column.getIsVisible()}
                  onChange={column.getToggleVisibilityHandler()}
                  className="size-3.5 accent-brand-600"
                />
                {column.id === "message"
                  ? t("admin.columns.message")
                  : column.id === "recipient"
                    ? t("admin.notifications.recipient")
                    : column.id === "delivery"
                      ? t("admin.columns.status")
                      : t("admin.columns.detected")}
              </label>
            ))}
          </fieldset>

          <div
            className={cn(
              "border-t border-line px-4 pb-2",
              isPending && "pointer-events-none opacity-60",
            )}
            aria-busy={isPending || undefined}
          >
            <AdminPager
              basePath={basePath}
              query={{ ...query, tab: "sent" }}
              page={data.page}
              lastPage={data.lastPage}
              total={data.total}
            />
          </div>
        </Card>
      )}
    </div>
  );
}
