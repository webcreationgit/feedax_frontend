"use client";

import { ArrowLeft, Eye, Pencil, Plus, Search } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { Card } from "@/components/ui/card";
import type { DataTableColumn } from "@/components/ui/data-table";
import { DataTable } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { dashboardLabel } from "@/features/dashboard/labels";
import { useTranslation } from "@/hooks/use-translation";

import {
  AdminListUnavailable,
  AdminPager,
  useSoftFilterNavigation,
} from "./admin-ui";
import type { AdminStaffFilters } from "./data";
import { adminRegionName } from "./format";
import {
  RestronpStatusPill,
  statusToneForValue,
} from "./restronp-ui";
import { StaffDrawer, type StaffDrawerMode } from "./staff/staff-drawer";
import type {
  AdminListResult,
  AdminRegion,
  AdminStaffRow,
  AdminUserRow,
} from "./types";

const employmentStatuses = ["active", "on_leave", "left"] as const;

export function AdminStaffView({
  result,
  filters,
  query,
  regions = [],
  users = [],
}: {
  result: AdminListResult<AdminStaffRow>;
  filters: AdminStaffFilters;
  query: Record<string, string>;
  regions?: AdminRegion[];
  users?: AdminUserRow[];
}) {
  const { t, locale } = useTranslation();
  const { isPending, handleSubmit, handleChange } = useSoftFilterNavigation("/admin/staff");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerMode, setDrawerMode] = useState<StaffDrawerMode>("view");
  const [selectedStaff, setSelectedStaff] = useState<AdminStaffRow | null>(null);

  const openDrawer = (mode: StaffDrawerMode, row: AdminStaffRow | null) => {
    setDrawerMode(mode);
    setSelectedStaff(row);
    setDrawerOpen(true);
  };

  const columns: DataTableColumn<AdminStaffRow>[] = [
    {
      key: "sn",
      header: "S.N",
      cell: (_row, index) => (
        <span className="text-xs text-ink">
          {(result.status === "ok" ? (result.page - 1) * 20 : 0) + index + 1}
        </span>
      ),
    },
    {
      key: "staff",
      header: t("admin.columns.staff"),
      sortable: true,
      cell: (row) => (
        <div className="min-w-0">
          <button
            type="button"
            onClick={() => openDrawer("view", row)}
            className="cursor-pointer truncate text-left font-semibold text-ink transition-colors hover:text-brand-600"
          >
            {row.user?.name ?? row.employee_code}
          </button>
          <p className="mt-0.5 font-mono text-[11px] text-muted">{row.employee_code}</p>
        </div>
      ),
    },
    {
      key: "contact",
      header: t("admin.columns.mobile"),
      sortable: true,
      cell: (row) =>
        row.user?.mobile ? (
          <span dir="ltr" className="font-mono text-xs">
            {row.user.mobile}
          </span>
        ) : (
          <span className="text-muted">{t("admin.value.notSet")}</span>
        ),
    },
    {
      key: "role",
      header: t("admin.columns.department"),
      sortable: true,
      cell: (row) => (
        <div className="min-w-0">
          <p className="truncate text-sm">{row.designation || t("admin.value.notSet")}</p>
          {row.department && (
            <p className="mt-0.5 truncate text-[11px] text-muted">{row.department}</p>
          )}
        </div>
      ),
    },
    {
      key: "region",
      header: t("admin.columns.region"),
      sortable: true,
      cell: (row) =>
        adminRegionName(row.region, locale) || (
          <span className="text-muted">{t("admin.value.notSet")}</span>
        ),
    },
    {
      key: "status",
      header: t("admin.columns.status"),
      sortable: true,
      cell: (row) =>
        row.employment_status ? (
          row.employment_status === "active" ? (
            <span className="text-xs text-brand-600">
              {dashboardLabel(t, "employmentStatus", row.employment_status)}
            </span>
          ) : (
            <RestronpStatusPill
              label={dashboardLabel(t, "employmentStatus", row.employment_status)}
              tone={statusToneForValue(row.employment_status)}
            />
          )
        ) : (
          <span className="text-muted">{t("admin.value.notSet")}</span>
        ),
    },
    {
      key: "actions",
      header: "Action",
      cell: (row) => (
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => openDrawer("view", row)}
            className="grid size-7 cursor-pointer place-items-center rounded-control bg-sky-500 text-white transition-colors hover:bg-sky-600"
            title={t("admin.actions.view")}
            aria-label={t("admin.actions.view")}
          >
            <Eye className="size-3.5" />
          </button>
          <button
            type="button"
            onClick={() => openDrawer("edit", row)}
            className="grid size-7 cursor-pointer place-items-center rounded-control bg-brand-600 text-white transition-colors hover:bg-brand-700"
            title={t("admin.actions.edit")}
            aria-label={t("admin.actions.edit")}
          >
            <Pencil className="size-3.5" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4 font-['Nunito',sans-serif]">
      <div className="flex items-center gap-2">
        <Link
          href="/admin"
          className="grid size-7 place-items-center rounded text-ink transition-colors hover:bg-gray-100"
          aria-label={t("common.back")}
        >
          <ArrowLeft className="size-4" />
        </Link>
        <h1 className="text-base font-bold text-ink">{t("admin.staff.title")}</h1>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <form
          action="/admin/staff"
          method="get"
          onSubmit={handleSubmit}
          onChange={handleChange}
          aria-busy={isPending || undefined}
          className="flex flex-wrap items-center gap-2.5"
        >
          <div className="relative w-full sm:w-80 lg:w-96">
            <input
              type="search"
              name="q"
              defaultValue={filters.q}
              placeholder={t("admin.filters.searchStaff")}
              className="h-9 w-full rounded-control border border-line bg-surface pl-3 pr-9 text-sm text-ink placeholder:text-subtle focus:border-brand-600 focus:outline-none"
            />
            <button
              type="submit"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer text-subtle hover:text-brand-600"
              aria-label={t("admin.filters.search")}
            >
              <Search className="size-4" />
            </button>
          </div>

          <select
            name="status"
            defaultValue={filters.employmentStatus}
            aria-label={t("admin.filters.status")}
            className="h-9 rounded-control border border-line bg-surface px-2.5 text-sm text-ink focus:border-brand-600 focus:outline-none"
          >
            <option value="">{t("admin.filters.all")}</option>
            {employmentStatuses.map((status) => (
              <option key={status} value={status}>
                {dashboardLabel(t, "employmentStatus", status)}
              </option>
            ))}
          </select>
        </form>

        <button
          type="button"
          onClick={() => openDrawer("create", null)}
          className="ml-auto inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-control bg-brand-600 px-4 py-1.5 text-sm font-medium text-white transition-colors hover:bg-brand-700"
        >
          <Plus className="size-4" />
          <span>New</span>
        </button>
      </div>

      {result.status !== "ok" ? (
        <AdminListUnavailable status={result.status} />
      ) : (
        <div className={isPending ? "opacity-60 transition-opacity" : "transition-opacity"}>
          <Card padded={false} className="overflow-hidden rounded-[6px] border border-line bg-surface">
            <DataTable
              showDragHandle
              columns={columns}
              rows={result.rows}
              rowKey={(row) => String(row.id)}
              caption={t("admin.staff.title")}
              empty={<EmptyState compact title={t("admin.staff.empty")} />}
            />
          </Card>
          <AdminPager
            basePath="/admin/staff"
            query={query}
            page={result.page}
            lastPage={result.lastPage}
            total={result.total}
          />
        </div>
      )}

      {drawerOpen && (
        <StaffDrawer
          key={`${drawerMode}-${selectedStaff?.id ?? "new"}`}
          open={drawerOpen}
          mode={drawerMode}
          staff={selectedStaff}
          regions={regions}
          users={users}
          onClose={() => setDrawerOpen(false)}
          onSwitchToEdit={() => setDrawerMode("edit")}
        />
      )}
    </div>
  );
}
