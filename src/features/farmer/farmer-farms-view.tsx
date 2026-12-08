"use client";

import { ArrowRight, Pencil, Plus, Warehouse } from "lucide-react";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { AdminListUnavailable, AdminPager } from "@/features/admin/admin-ui";
import type { AdminFarmRow, AdminListResult } from "@/features/admin/types";
import { dashboardLabel, dashboardTone } from "@/features/dashboard/labels";
import { useTranslation } from "@/hooks/use-translation";
import { formatNumber } from "@/lib/i18n/format";

export function FarmerFarmsView({
  result,
  query,
  canCreate,
}: {
  result: AdminListResult<AdminFarmRow>;
  query: Record<string, string>;
  canCreate: boolean;
}) {
  const { t, locale } = useTranslation();
  const farms = result.status === "ok" ? result.rows : [];
  const addHref = "/farmer/farms/create";

  return (
    <div className="space-y-5">
      <PageHeader
        title={t("farmer.nav.farms")}
        description={t("farmer.farms.description")}
        actions={
          canCreate ? (
            <Link href={addHref} className={buttonStyles({ size: "md" })}>
              <Plus aria-hidden="true" />
              {t("farmer.farms.add")}
            </Link>
          ) : undefined
        }
      />

      {result.status !== "ok" ? (
        <AdminListUnavailable status={result.status} />
      ) : farms.length === 0 ? (
        <Card padded={false}>
          <EmptyState
            title={t("farmer.panel.noFarms")}
            description={t("farmer.farms.emptyDescription")}
            icon={<Warehouse className="size-6" />}
          />
          {canCreate && (
            <div className="border-t border-line p-4 text-center">
              <Link href={addHref} className={buttonStyles({ size: "lg" })}>
                <Plus aria-hidden="true" />
                {t("farmer.farms.addFirst")}
              </Link>
            </div>
          )}
        </Card>
      ) : (
        <>
          {/* Mobile: one compact row per farm, no horizontal scrolling. */}
          <ul className="space-y-3 md:hidden">
            {farms.map((farm) => (
              <li key={farm.farm_code}>
                <Card className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-base font-bold text-ink">
                        {farm.farm_name}
                      </p>
                      <p className="mt-0.5 font-mono text-[11px] text-muted">
                        {farm.farm_code}
                      </p>
                    </div>
                    {farm.farm_status && (
                      <Badge tone={dashboardTone(farm.farm_status)}>
                        {dashboardLabel(t, "farmStatus", farm.farm_status)}
                      </Badge>
                    )}
                  </div>

                  <div className="flex items-center justify-between rounded-lg bg-[#f8faf9] px-3 py-2 text-sm">
                    <span className="text-muted">{t("farmer.farms.animals")}</span>
                    <span className="font-bold text-ink">
                      {formatNumber(farm.animals_count ?? 0, locale)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 border-t border-line pt-3">
                    <Link
                      href={`/farmer/farms/${encodeURIComponent(farm.farm_code)}/edit`}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-lg px-3 text-sm font-semibold text-muted hover:text-ink"
                    >
                      <Pencil className="size-4" aria-hidden="true" />
                      {t("farmer.farms.edit")}
                    </Link>
                    <Link
                      href={`/farmer/farms/${encodeURIComponent(farm.farm_code)}`}
                      className={buttonStyles({ size: "md" })}
                    >
                      {t("farmer.farms.view")}
                      <ArrowRight aria-hidden="true" />
                    </Link>
                  </div>
                </Card>
              </li>
            ))}
          </ul>

          {/* Desktop: compact comparison table. */}
          <Card padded={false} className="hidden overflow-hidden md:block">
            <table className="w-full text-sm">
              <thead className="border-b border-line bg-[#f8faf9] text-left text-xs uppercase tracking-wide text-muted">
                <tr>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    {t("farmer.farms.name")}
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    {t("farmer.farms.id")}
                  </th>
                  <th scope="col" className="px-4 py-3 text-right font-semibold">
                    {t("farmer.farms.animals")}
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    {t("farmer.farms.status")}
                  </th>
                  <th scope="col" className="px-4 py-3 text-right font-semibold">
                    {t("farmer.farms.actions")}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {farms.map((farm) => (
                  <tr key={farm.farm_code} className="hover:bg-[#fafcfb]">
                    <td className="px-4 py-3">
                      <Link
                        href={`/farmer/farms/${encodeURIComponent(farm.farm_code)}`}
                        className="font-semibold text-ink hover:text-brand-600"
                      >
                        {farm.farm_name}
                      </Link>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-muted">
                      {farm.farm_code}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-ink">
                      {formatNumber(farm.animals_count ?? 0, locale)}
                    </td>
                    <td className="px-4 py-3">
                      {farm.farm_status ? (
                        <Badge tone={dashboardTone(farm.farm_status)}>
                          {dashboardLabel(t, "farmStatus", farm.farm_status)}
                        </Badge>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1">
                        <Link
                          href={`/farmer/farms/${encodeURIComponent(farm.farm_code)}`}
                          className={buttonStyles({ variant: "ghost", size: "sm" })}
                        >
                          {t("farmer.farms.view")}
                        </Link>
                        <Link
                          href={`/farmer/farms/${encodeURIComponent(farm.farm_code)}/edit`}
                          className={buttonStyles({ variant: "ghost", size: "sm" })}
                        >
                          <Pencil aria-hidden="true" />
                          {t("farmer.farms.edit")}
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>

          <AdminPager
            basePath="/farmer/farms"
            query={query}
            page={result.page}
            lastPage={result.lastPage}
            total={result.total}
          />
        </>
      )}
    </div>
  );
}
