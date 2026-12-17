"use client";

import Link from "next/link";

import type { DataTableColumn } from "@/components/ui/data-table";
import { SearchInput } from "@/components/ui/search-input";
import {
  AdminFilterField,
  AdminFilters,
  adminSelectClassName,
} from "@/features/admin/admin-ui";
import {
  RestronpActions,
  RestronpDirectory,
  RestronpSnCell,
  RestronpStatusPill,
  statusToneForValue,
} from "@/features/admin/restronp-ui";
import type { AdminListResult } from "@/features/admin/types";
import { dashboardLabel } from "@/features/dashboard/labels";
import { useTranslation } from "@/hooks/use-translation";
import { formatBusinessDate } from "@/lib/i18n/format";

import type { AdminFollowUpFilters, AdminFollowUpRow } from "./types";

const statuses = ["open", "in_progress", "done", "cancelled"] as const;
const priorities = ["low", "normal", "high", "urgent"] as const;

export function FollowUpsTable({
  result,
  filters,
  query,
  basePath = "/admin/followups",
  staffOptions = [],
  canCreate = true,
}: {
  result: AdminListResult<AdminFollowUpRow>;
  filters: AdminFollowUpFilters;
  query: Record<string, string>;
  basePath?: string;
  staffOptions?: Array<{ id: number; employee_code: string; user?: { name?: string | null } | null }>;
  /** Scheduling follow-ups needs `followup.manage`; viewers get the list only. */
  canCreate?: boolean;
}) {
  const { t, locale } = useTranslation();

  const columns: DataTableColumn<AdminFollowUpRow>[] = [
    { key: "sn", header: "S.N", cell: (r) => <RestronpSnCell value={r.id} /> },
    {
      key: "title",
      header: t("admin.columns.subject"),
      cell: (r) => (
        <div className="min-w-0">
          <Link
            href={`${basePath}/${r.id}`}
            className="truncate font-semibold text-ink hover:text-brand-600"
          >
            {r.title}
          </Link>
          <p className="text-[11px] text-muted">
            {r.farmer?.full_name ?? ""} {r.farm ? `· ${r.farm.farm_name}` : ""}
          </p>
        </div>
      ),
    },
    {
      key: "assigned",
      header: t("admin.columns.assignedTo"),
      cell: (r) =>
        r.assigned_staff?.name ??
        r.assigned_staff?.employee_code ??
        t("admin.value.notSet"),
    },
    {
      key: "due",
      header: t("admin.columns.dueDate"),
      cell: (r) => (
        <span className={r.is_overdue ? "font-semibold text-rose-600" : undefined}>
          {r.due_date ? formatBusinessDate(r.due_date, locale) : t("admin.value.notSet")}
          {r.is_overdue && ` (${t("dash.followup.overdue")})`}
        </span>
      ),
    },
    {
      key: "priority",
      header: t("admin.columns.priority"),
      cell: (r) =>
        r.priority ? (
          <RestronpStatusPill
            label={dashboardLabel(t, "priority", r.priority)}
            tone={statusToneForValue(r.priority)}
          />
        ) : (
          t("admin.value.notSet")
        ),
    },
    {
      key: "status",
      header: t("admin.columns.status"),
      cell: (r) =>
        r.status ? (
          <RestronpStatusPill
            label={dashboardLabel(t, "followupStatus", r.status)}
            tone={statusToneForValue(r.status)}
          />
        ) : (
          t("admin.value.notSet")
        ),
    },
    {
      key: "actions",
      header: t("admin.columns.actions"),
      cell: (r) => (
        <RestronpActions
          viewHref={`${basePath}/${r.id}`}
          viewLabel={t("admin.actions.view")}
        />
      ),
    },
  ];

  return (
    <RestronpDirectory
      title={t("admin.followups.title")}
      description={t("admin.followups.description")}
      basePath={basePath}
      query={query}
      result={result}
      columns={columns}
      rowKey={(r) => String(r.id)}
      emptyTitle={t("admin.followups.empty")}
      createHref={canCreate ? `${basePath}/create` : undefined}
      createLabel={t("admin.followups.newFollowUp")}
      filters={
        <AdminFilters action={basePath} resetHref={basePath}>
          <SearchInput
            label={t("admin.filters.search")}
            name="q"
            defaultValue={filters.q}
            placeholder={t("admin.filters.search")}
            className="sm:w-80 lg:w-96"
          />
          <AdminFilterField label={t("admin.filters.status")} htmlFor="fu-status">
            <select
              id="fu-status"
              name="status"
              defaultValue={filters.status}
              className={adminSelectClassName}
            >
              <option value="">{t("admin.filters.all")}</option>
              {statuses.map((s) => (
                <option key={s} value={s}>
                  {dashboardLabel(t, "followupStatus", s)}
                </option>
              ))}
            </select>
          </AdminFilterField>
          <AdminFilterField label={t("admin.columns.priority")} htmlFor="fu-priority">
            <select
              id="fu-priority"
              name="priority"
              defaultValue={filters.priority}
              className={adminSelectClassName}
            >
              <option value="">{t("admin.filters.all")}</option>
              {priorities.map((p) => (
                <option key={p} value={p}>
                  {dashboardLabel(t, "priority", p)}
                </option>
              ))}
            </select>
          </AdminFilterField>
          {staffOptions.length > 0 && (
            <AdminFilterField label={t("admin.columns.assignedTo")} htmlFor="fu-staff">
              <select
                id="fu-staff"
                name="staff"
                defaultValue={filters.staffId}
                className={adminSelectClassName}
              >
                <option value="">{t("admin.filters.all")}</option>
                {staffOptions.map((staff) => (
                  <option key={staff.id} value={String(staff.id)}>
                    {staff.user?.name ?? staff.employee_code} ({staff.employee_code})
                  </option>
                ))}
              </select>
            </AdminFilterField>
          )}
          <AdminFilterField label={t("admin.columns.farmer")} htmlFor="fu-farmer">
            <input
              id="fu-farmer"
              name="farmer"
              defaultValue={filters.farmerCode}
              placeholder="FMR-0001"
              className={adminSelectClassName}
            />
          </AdminFilterField>
          <AdminFilterField label={t("admin.columns.overdue")} htmlFor="fu-overdue">
            <select
              id="fu-overdue"
              name="overdue"
              defaultValue={filters.overdueOnly ? "1" : ""}
              className={adminSelectClassName}
            >
              <option value="">{t("admin.filters.all")}</option>
              <option value="1">{t("admin.filters.overdueOnly")}</option>
            </select>
          </AdminFilterField>
        </AdminFilters>
      }
    />
  );
}
