"use client";

import { Badge } from "@/components/ui/badge";
import type { DataTableColumn } from "@/components/ui/data-table";
import { SearchInput } from "@/components/ui/search-input";
import { dashboardLabel, dashboardTone } from "@/features/dashboard/labels";
import { useTranslation } from "@/hooks/use-translation";
import { formatDateTime } from "@/lib/i18n/format";

import {
  AdminDirectory,
  AdminFilterField,
  AdminFilters,
  adminSelectClassName,
} from "./admin-ui";
import type { AdminUserFilters } from "./data";
import type { AdminListResult, AdminUserRow } from "./types";

const userStatuses = ["active", "inactive", "suspended"] as const;
const roles = [
  "super_admin",
  "admin",
  "manager",
  "supervisor",
  "field_officer",
  "technical_officer",
  "support_staff",
  "data_analyst",
  "farmer",
] as const;

export function AdminUsersView({
  result,
  filters,
  query,
}: {
  result: AdminListResult<AdminUserRow>;
  filters: AdminUserFilters;
  query: Record<string, string>;
}) {
  const { t, locale } = useTranslation();

  const columns: DataTableColumn<AdminUserRow>[] = [
    {
      key: "user",
      header: t("admin.columns.user"),
      cell: (row) => (
        <div className="min-w-0">
          <p className="truncate font-semibold text-ink">{row.name}</p>
          <p className="mt-0.5 truncate text-[11px] text-muted">
            {row.email || t("admin.value.notSet")}
          </p>
        </div>
      ),
    },
    {
      key: "mobile",
      header: t("admin.columns.mobile"),
      cell: (row) => (
        <span dir="ltr" className="font-mono text-xs">
          {row.mobile}
        </span>
      ),
    },
    {
      key: "roles",
      header: t("admin.columns.roles"),
      cell: (row) =>
        row.roles.length === 0 ? (
          <span className="text-muted">{t("admin.value.notSet")}</span>
        ) : (
          <div className="flex flex-wrap gap-1">
            {row.roles.map((role) => (
              <Badge key={role} tone="neutral">
                {dashboardLabel(t, "role", role)}
              </Badge>
            ))}
          </div>
        ),
    },
    {
      key: "status",
      header: t("admin.columns.status"),
      cell: (row) =>
        row.status ? (
          <Badge tone={dashboardTone(row.status)}>
            {dashboardLabel(t, "userStatus", row.status)}
          </Badge>
        ) : (
          <span className="text-muted">{t("admin.value.notSet")}</span>
        ),
    },
    {
      key: "2fa",
      header: t("admin.columns.twoFactor"),
      cell: (row) => (
        <Badge tone={row.two_factor_enabled ? "success" : "warning"}>
          {row.two_factor_enabled ? t("admin.value.enabled") : t("admin.value.disabled")}
        </Badge>
      ),
    },
    {
      key: "lastLogin",
      header: t("admin.columns.lastLogin"),
      cell: (row) =>
        row.last_login_at ? (
          formatDateTime(row.last_login_at, locale)
        ) : (
          <span className="text-muted">{t("admin.value.never")}</span>
        ),
    },
  ];

  return (
    <AdminDirectory
      title={t("admin.users.title")}
      description={t("admin.users.description")}
      basePath="/admin/users"
      query={query}
      result={result}
      columns={columns}
      rowKey={(row) => String(row.id)}
      emptyTitle={t("admin.users.empty")}
      filters={
        <AdminFilters action="/admin/users" resetHref="/admin/users">
          <SearchInput
            label={t("admin.filters.search")}
            name="q"
            defaultValue={filters.q}
            placeholder={t("admin.filters.searchUsers")}
            className="sm:w-72"
          />
          <AdminFilterField label={t("admin.filters.status")} htmlFor="user-status">
            <select
              id="user-status"
              name="status"
              defaultValue={filters.status}
              className={adminSelectClassName}
            >
              <option value="">{t("admin.filters.all")}</option>
              {userStatuses.map((status) => (
                <option key={status} value={status}>
                  {dashboardLabel(t, "userStatus", status)}
                </option>
              ))}
            </select>
          </AdminFilterField>
          <AdminFilterField label={t("admin.filters.role")} htmlFor="user-role">
            <select
              id="user-role"
              name="role"
              defaultValue={filters.role}
              className={adminSelectClassName}
            >
              <option value="">{t("admin.filters.all")}</option>
              {roles.map((role) => (
                <option key={role} value={role}>
                  {dashboardLabel(t, "role", role)}
                </option>
              ))}
            </select>
          </AdminFilterField>
        </AdminFilters>
      }
    />
  );
}
