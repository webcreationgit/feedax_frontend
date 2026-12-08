"use client";

import Link from "next/link";

import type { DataTableColumn } from "@/components/ui/data-table";
import { SearchInput } from "@/components/ui/search-input";
import { dashboardLabel } from "@/features/dashboard/labels";
import { useTranslation } from "@/hooks/use-translation";
import { formatNumber } from "@/lib/i18n/format";

import {
  AdminFilterField,
  AdminFilters,
  adminSelectClassName,
} from "./admin-ui";
import type { AdminFarmFilters } from "./data";
import { adminAddressLabel } from "./format";
import {
  RestronpActions,
  RestronpDirectory,
  RestronpSnCell,
  RestronpStatusPill,
  statusToneForValue,
} from "./restronp-ui";
import type { AdminFarmRow, AdminListResult, AdminRegion } from "./types";

const farmStatuses = ["active", "inactive"] as const;
const farmTypes = ["dairy", "mixed", "calf_rearing", "other"] as const;

export function AdminFarmsView({
  result,
  filters,
  query,
  basePath = "/admin/farms",
  farmerBasePath = "/admin/farmers",
  canCreate = true,
  canEdit = true,
  regions,
}: {
  result: AdminListResult<AdminFarmRow>;
  filters: AdminFarmFilters;
  query: Record<string, string>;
  basePath?: string;
  farmerBasePath?: string | null;
  canCreate?: boolean;
  canEdit?: boolean;
  regions?: AdminRegion[];
}) {
  const { t, locale } = useTranslation();

  const columns: DataTableColumn<AdminFarmRow>[] = [
    {
      key: "sn",
      header: "S.N",
      cell: (row) => <RestronpSnCell value={row.farm_code} />,
    },
    {
      key: "farm",
      header: t("admin.columns.farm"),
      cell: (row) => (
        <div className="min-w-0">
          <Link
            href={`${basePath}/${encodeURIComponent(row.farm_code)}`}
            className="truncate font-semibold text-ink transition-colors hover:text-brand-600"
          >
            {row.farm_name}
          </Link>
          <p className="mt-0.5 font-mono text-[11px] text-muted">{row.farm_code}</p>
        </div>
      ),
    },
    {
      key: "owner",
      header: t("admin.columns.owner"),
      cell: (row) =>
        row.owner ? (
          <div className="min-w-0">
            {farmerBasePath ? (
              <Link
                href={`${farmerBasePath}/${encodeURIComponent(row.owner.farmer_code)}`}
                className="truncate text-sm font-medium text-ink hover:text-brand-600"
              >
                {row.owner.full_name}
              </Link>
            ) : (
              <span className="truncate text-sm font-medium text-ink">
                {row.owner.full_name}
              </span>
            )}
            <p className="mt-0.5 font-mono text-[11px] text-muted">
              {row.owner.farmer_code}
            </p>
          </div>
        ) : (
          <span className="text-muted">{t("admin.value.notSet")}</span>
        ),
    },
    {
      key: "location",
      header: t("admin.columns.location"),
      cell: (row) =>
        adminAddressLabel(row.address, locale) || (
          <span className="text-muted">{t("admin.value.notSet")}</span>
        ),
    },
    {
      key: "type",
      header: t("admin.columns.type"),
      cell: (row) =>
        row.farm_type ? (
          dashboardLabel(t, "farmType", row.farm_type)
        ) : (
          <span className="text-muted">{t("admin.value.notSet")}</span>
        ),
    },
    {
      key: "status",
      header: t("admin.columns.status"),
      cell: (row) =>
        row.farm_status ? (
          row.farm_status === "active" ? (
            <span className="text-xs text-brand-600">
              {dashboardLabel(t, "farmStatus", row.farm_status)}
            </span>
          ) : (
            <RestronpStatusPill
              label={dashboardLabel(t, "farmStatus", row.farm_status)}
              tone={statusToneForValue(row.farm_status)}
            />
          )
        ) : (
          <span className="text-muted">{t("admin.value.notSet")}</span>
        ),
    },
    {
      key: "capacity",
      header: t("admin.columns.capacity"),
      align: "right",
      cell: (row) =>
        row.livestock_capacity === null ? (
          <span className="text-muted">{t("admin.value.notSet")}</span>
        ) : (
          formatNumber(row.livestock_capacity, locale)
        ),
    },
    {
      key: "actions",
      header: t("admin.columns.actions"),
      cell: (row) => {
        const encoded = encodeURIComponent(row.farm_code);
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
      title={t("admin.farms.title")}
      description={t("admin.farms.description")}
      basePath={basePath}
      query={query}
      result={result}
      columns={columns}
      rowKey={(row) => row.farm_code}
      emptyTitle={t("admin.farms.empty")}
      createHref={canCreate ? `${basePath}/create` : undefined}
      createLabel={t("admin.farms.newFarm")}
      filters={
        <AdminFilters action={basePath} resetHref={basePath}>
          <SearchInput
            label={t("admin.filters.search")}
            name="q"
            defaultValue={filters.q}
            placeholder={t("admin.filters.searchFarms")}
            className="sm:w-80 lg:w-96"
          />
          <AdminFilterField label={t("admin.filters.status")} htmlFor="farm-status">
            <select
              id="farm-status"
              name="status"
              defaultValue={filters.farmStatus}
              className={adminSelectClassName}
            >
              <option value="">{t("admin.filters.all")}</option>
              {farmStatuses.map((status) => (
                <option key={status} value={status}>
                  {dashboardLabel(t, "farmStatus", status)}
                </option>
              ))}
            </select>
          </AdminFilterField>
          <AdminFilterField label={t("admin.filters.type")} htmlFor="farm-type">
            <select
              id="farm-type"
              name="type"
              defaultValue={filters.farmType}
              className={adminSelectClassName}
            >
              <option value="">{t("admin.filters.all")}</option>
              {farmTypes.map((type) => (
                <option key={type} value={type}>
                  {dashboardLabel(t, "farmType", type)}
                </option>
              ))}
            </select>
          </AdminFilterField>
          {regions && (
            <>
              <AdminFilterField
                label={t("admin.columns.region")}
                htmlFor="farm-region"
              >
                <select
                  id="farm-region"
                  name="region"
                  defaultValue={filters.regionId}
                  className={adminSelectClassName}
                >
                  <option value="">{t("admin.filters.all")}</option>
                  {regions.map((region) => (
                    <option key={region.id} value={String(region.id)}>
                      {region.name_en || region.name_ne}
                    </option>
                  ))}
                </select>
              </AdminFilterField>
              <AdminFilterField
                label={t("admin.columns.farmerCode")}
                htmlFor="farm-farmer"
              >
                <input
                  id="farm-farmer"
                  name="farmer"
                  defaultValue={filters.farmerCode}
                  placeholder="FDX-F-0001"
                  className={adminSelectClassName}
                />
              </AdminFilterField>
            </>
          )}
        </AdminFilters>
      }
    />
  );
}
