"use client";

import Link from "next/link";

import type { DataTableColumn } from "@/components/ui/data-table";
import { SearchInput } from "@/components/ui/search-input";
import { dashboardLabel } from "@/features/dashboard/labels";
import { useTranslation } from "@/hooks/use-translation";
import { formatBusinessDate, formatNumber } from "@/lib/i18n/format";

import { AdminFilterField, AdminFilters, adminSelectClassName } from "./admin-ui";
import type { AdminFarmerFilters } from "./data";
import { adminAddressLabel, primaryAddress } from "./format";
import {
  RestronpActions,
  RestronpDirectory,
  RestronpSnCell,
  RestronpStatusPill,
  statusToneForValue,
} from "./restronp-ui";
import type { AdminFarmerRow, AdminListResult } from "./types";

const membershipStatuses = [
  "pending",
  "active",
  "suspended",
  "inactive",
  "closed",
] as const;
const farmerTypes = ["feedax", "non_feedax", "unknown"] as const;

export function AdminFarmersView({
  result,
  filters,
  query,
  basePath = "/admin/farmers",
  canCreate = true,
  canEdit = true,
}: {
  result: AdminListResult<AdminFarmerRow>;
  filters: AdminFarmerFilters;
  query: Record<string, string>;
  basePath?: string;
  canCreate?: boolean;
  canEdit?: boolean;
}) {
  const { t, locale } = useTranslation();

  const columns: DataTableColumn<AdminFarmerRow>[] = [
    {
      key: "sn",
      header: "S.N",
      cell: (row) => <RestronpSnCell value={row.farmer_code} />,
    },
    {
      key: "farmer",
      header: t("admin.columns.farmer"),
      cell: (row) => {
        const address = primaryAddress(row.addresses);
        const detailHref = `${basePath}/${encodeURIComponent(row.farmer_code)}`;

        return (
          <div className="min-w-0">
            <Link
              href={detailHref}
              className="truncate font-semibold text-ink transition-colors hover:text-brand-600"
            >
              {row.full_name}
            </Link>
            <p className="mt-0.5 truncate text-[11px] text-muted">
              {adminAddressLabel(address, locale) || t("admin.value.notSet")}
            </p>
          </div>
        );
      },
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
      key: "type",
      header: t("admin.columns.type"),
      cell: (row) =>
        row.farmer_type ? (
          dashboardLabel(t, "farmerType", row.farmer_type)
        ) : (
          <span className="text-muted">{t("admin.value.notSet")}</span>
        ),
    },
    {
      key: "membership",
      header: t("admin.columns.membership"),
      cell: (row) =>
        row.membership_status ? (
          row.membership_status === "active" ? (
            <span className="text-xs text-brand-600">
              {dashboardLabel(t, "membership", row.membership_status)}
            </span>
          ) : (
            <RestronpStatusPill
              label={dashboardLabel(t, "membership", row.membership_status)}
              tone={statusToneForValue(row.membership_status)}
            />
          )
        ) : (
          <span className="text-muted">{t("admin.value.notSet")}</span>
        ),
    },
    {
      key: "farms",
      header: "Farms",
      align: "right",
      cell: (row) =>
        row.farms_count !== undefined ? (
          <span className="font-semibold text-ink">
            {formatNumber(row.farms_count, locale)}
          </span>
        ) : (
          <span className="text-muted">{t("admin.value.notSet")}</span>
        ),
    },
    {
      key: "registered",
      header: t("admin.columns.registration"),
      cell: (row) =>
        row.registration_date ? (
          formatBusinessDate(row.registration_date, locale)
        ) : (
          <span className="text-muted">{t("admin.value.notSet")}</span>
        ),
    },
    {
      key: "actions",
      header: t("admin.columns.actions"),
      cell: (row) => {
        const encoded = encodeURIComponent(row.farmer_code);
        return (
          <RestronpActions
            viewHref={`${basePath}/${encoded}`}
            viewLabel={t("admin.actions.view")}
            editHref={canEdit ? `${basePath}/${encoded}/edit` : undefined}
            editLabel={t("admin.actions.edit")}
          />
        );
      },
    },
  ];

  return (
    <RestronpDirectory
      title={t("admin.farmers.title")}
      description={t("admin.farmers.description")}
      basePath={basePath}
      query={query}
      result={result}
      columns={columns}
      rowKey={(row) => row.farmer_code}
      emptyTitle={t("admin.farmers.empty")}
      createHref={canCreate ? `${basePath}/create` : undefined}
      createLabel={t("admin.farmers.newFarmer")}
      filters={
        <AdminFilters action={basePath} resetHref={basePath}>
          <SearchInput
            label={t("admin.filters.search")}
            name="q"
            defaultValue={filters.q}
            placeholder={t("admin.filters.searchFarmers")}
            className="sm:w-80 lg:w-96"
          />
          <AdminFilterField
            label={t("admin.filters.membership")}
            htmlFor="farmer-membership"
          >
            <select
              id="farmer-membership"
              name="membership"
              defaultValue={filters.membershipStatus}
              className={adminSelectClassName}
            >
              <option value="">{t("admin.filters.all")}</option>
              {membershipStatuses.map((status) => (
                <option key={status} value={status}>
                  {dashboardLabel(t, "membership", status)}
                </option>
              ))}
            </select>
          </AdminFilterField>
          <AdminFilterField label={t("admin.filters.type")} htmlFor="farmer-type">
            <select
              id="farmer-type"
              name="type"
              defaultValue={filters.farmerType}
              className={adminSelectClassName}
            >
              <option value="">{t("admin.filters.all")}</option>
              {farmerTypes.map((type) => (
                <option key={type} value={type}>
                  {dashboardLabel(t, "farmerType", type)}
                </option>
              ))}
            </select>
          </AdminFilterField>
        </AdminFilters>
      }
    />
  );
}
