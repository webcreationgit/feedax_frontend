"use client";

import type { DataTableColumn } from "@/components/ui/data-table";
import { DataTable } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { SearchInput } from "@/components/ui/search-input";
import { Card } from "@/components/ui/card";
import {
  AdminFilterField,
  AdminFilters,
  AdminPager,
  adminSelectClassName,
} from "@/features/admin/admin-ui";
import { RestronpSnCell } from "@/features/admin/restronp-ui";
import type { AdminListResult } from "@/features/admin/types";
import { useTranslation } from "@/hooks/use-translation";
import { formatDateTime } from "@/lib/i18n/format";

import type { AdminActivityLogEntry, AdminActivityLogFilters } from "./types";

export function ActivityLogTable({
  result,
  filters,
  query,
  basePath = "/admin/activity-log",
  showFilters = true,
}: {
  result: AdminListResult<AdminActivityLogEntry>;
  filters: AdminActivityLogFilters;
  query: Record<string, string>;
  basePath?: string;
  showFilters?: boolean;
}) {
  const { t, locale } = useTranslation();

  const columns: DataTableColumn<AdminActivityLogEntry>[] = [
    { key: "sn", header: "S.N", cell: (r) => <RestronpSnCell value={r.id} /> },
    {
      key: "action",
      header: t("admin.activity.action"),
      cell: (r) => (
        <div className="min-w-0 max-w-sm">
          <p className="font-semibold text-ink">{r.description.replace(/_/g, " ")}</p>
          <p className="mt-0.5 text-[11px] text-muted">
            {[r.log_name, r.subject_type, r.subject_id ? `#${r.subject_id}` : null]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>
      ),
    },
    {
      key: "actor",
      header: t("admin.activity.actor"),
      cell: (r) => r.causer_name ?? t("admin.value.notSet"),
    },
    {
      key: "at",
      header: t("admin.activity.at"),
      cell: (r) =>
        r.created_at ? formatDateTime(r.created_at, locale) : t("admin.value.notSet"),
    },
  ];

  return (
    <div className="space-y-4">
      {showFilters && (
        <AdminFilters action={basePath} resetHref={basePath}>
          <SearchInput
            label={t("admin.filters.search")}
            name="q"
            defaultValue={filters.q}
            placeholder={t("admin.activity.searchPlaceholder")}
            className="sm:w-72 lg:w-80"
          />
          <AdminFilterField label={t("admin.activity.logName")} htmlFor="activity-log-name">
            <input
              id="activity-log-name"
              name="log_name"
              defaultValue={filters.logName}
              className={adminSelectClassName}
            />
          </AdminFilterField>
          <AdminFilterField label={t("admin.activity.subject")} htmlFor="activity-subject">
            <input
              id="activity-subject"
              name="subject_type"
              defaultValue={filters.subjectType}
              placeholder="Farm"
              className={adminSelectClassName}
            />
          </AdminFilterField>
          <AdminFilterField label={t("admin.columns.from")} htmlFor="activity-from">
            <input
              id="activity-from"
              name="from"
              type="date"
              defaultValue={filters.from}
              className={adminSelectClassName}
            />
          </AdminFilterField>
          <AdminFilterField label={t("admin.columns.to")} htmlFor="activity-to">
            <input
              id="activity-to"
              name="to"
              type="date"
              defaultValue={filters.to}
              className={adminSelectClassName}
            />
          </AdminFilterField>
        </AdminFilters>
      )}

      {result.status === "ok" && (
        <Card padded={false} className="overflow-hidden border border-line bg-surface">
          <DataTable
            columns={columns}
            rows={result.rows}
            rowKey={(r) => String(r.id)}
            caption={t("admin.activity.title")}
            empty={<EmptyState compact title={t("admin.activity.empty")} />}
          />
          <div className="border-t border-line px-4 pb-2">
            <AdminPager
              basePath={basePath}
              query={query}
              page={result.page}
              lastPage={result.lastPage}
              total={result.total}
            />
          </div>
        </Card>
      )}
    </div>
  );
}
