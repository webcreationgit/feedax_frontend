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
import { formatDateTime } from "@/lib/i18n/format";

import type { AdminVisitFilters, AdminVisitRow } from "./types";

const visitStatuses = ["scheduled", "completed", "missed", "cancelled"] as const;
const visitTypes = ["routine", "followup", "complaint", "training", "trial"] as const;

export function VisitsTable({
  result,
  filters,
  query,
  basePath = "/admin/visits",
  staffOptions = [],
}: {
  result: AdminListResult<AdminVisitRow>;
  filters: AdminVisitFilters;
  query: Record<string, string>;
  basePath?: string;
  staffOptions?: Array<{ id: number; employee_code: string; user?: { name?: string | null } | null }>;
}) {
  const { t, locale } = useTranslation();

  const columns: DataTableColumn<AdminVisitRow>[] = [
    { key: "sn", header: "S.N", cell: (r) => <RestronpSnCell value={r.id} /> },
    {
      key: "date",
      header: t("admin.columns.visitDate"),
      cell: (r) => (
        <Link
          href={`${basePath}/${r.id}`}
          className="font-semibold text-ink hover:text-brand-600"
        >
          {r.visit_date ? formatDateTime(r.visit_date, locale) : t("admin.value.notSet")}
        </Link>
      ),
    },
    {
      key: "farm",
      header: t("admin.columns.farm"),
      cell: (r) => (
        <div>
          <p className="font-medium text-ink">{r.farm?.farm_name ?? t("admin.value.notSet")}</p>
          <p className="text-[11px] text-muted">{r.farmer?.full_name ?? ""}</p>
        </div>
      ),
    },
    {
      key: "staff",
      header: t("admin.columns.staff"),
      cell: (r) => r.staff?.name ?? r.staff?.employee_code ?? t("admin.value.notSet"),
    },
    {
      key: "type",
      header: t("admin.columns.visitType"),
      cell: (r) =>
        r.visit_type ? dashboardLabel(t, "visitType", r.visit_type) : t("admin.value.notSet"),
    },
    {
      key: "status",
      header: t("admin.columns.status"),
      cell: (r) =>
        r.status ? (
          <RestronpStatusPill
            label={dashboardLabel(t, "visitStatus", r.status)}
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
        <RestronpActions viewHref={`${basePath}/${r.id}`} viewLabel={t("admin.actions.view")} />
      ),
    },
  ];

  return (
    <RestronpDirectory
      title={t("admin.visits.title")}
      description={t("admin.visits.description")}
      basePath={basePath}
      query={query}
      result={result}
      columns={columns}
      rowKey={(r) => String(r.id)}
      emptyTitle={t("admin.visits.empty")}
      createHref={`${basePath}/create`}
      createLabel={t("admin.visits.newVisit")}
      filters={
        <AdminFilters action={basePath} resetHref={basePath}>
          <SearchInput
            label={t("admin.filters.search")}
            name="q"
            defaultValue={filters.q}
            placeholder={t("admin.filters.search")}
            className="sm:w-80 lg:w-96"
          />
          <AdminFilterField label={t("admin.filters.status")} htmlFor="visit-status">
            <select
              id="visit-status"
              name="status"
              defaultValue={filters.status}
              className={adminSelectClassName}
            >
              <option value="">{t("admin.filters.all")}</option>
              {visitStatuses.map((s) => (
                <option key={s} value={s}>
                  {dashboardLabel(t, "visitStatus", s)}
                </option>
              ))}
            </select>
          </AdminFilterField>
          <AdminFilterField label={t("admin.filters.type")} htmlFor="visit-type">
            <select
              id="visit-type"
              name="type"
              defaultValue={filters.visitType}
              className={adminSelectClassName}
            >
              <option value="">{t("admin.filters.all")}</option>
              {visitTypes.map((vt) => (
                <option key={vt} value={vt}>
                  {dashboardLabel(t, "visitType", vt)}
                </option>
              ))}
            </select>
          </AdminFilterField>
          {staffOptions.length > 0 && (
            <AdminFilterField label={t("admin.columns.staff")} htmlFor="visit-staff">
              <select
                id="visit-staff"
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
          <AdminFilterField label={t("admin.columns.farmer")} htmlFor="visit-farmer">
            <input
              id="visit-farmer"
              name="farmer"
              defaultValue={filters.farmerCode}
              placeholder="FMR-0001"
              className={adminSelectClassName}
            />
          </AdminFilterField>
          <AdminFilterField label={t("admin.columns.farm")} htmlFor="visit-farm">
            <input
              id="visit-farm"
              name="farm"
              defaultValue={filters.farmCode}
              placeholder="FRM-0001"
              className={adminSelectClassName}
            />
          </AdminFilterField>
          <AdminFilterField label={t("admin.columns.from")} htmlFor="visit-from">
            <input
              id="visit-from"
              name="from"
              type="date"
              defaultValue={filters.from}
              className={adminSelectClassName}
            />
          </AdminFilterField>
          <AdminFilterField label={t("admin.columns.to")} htmlFor="visit-to">
            <input
              id="visit-to"
              name="to"
              type="date"
              defaultValue={filters.to}
              className={adminSelectClassName}
            />
          </AdminFilterField>
        </AdminFilters>
      }
    />
  );
}
