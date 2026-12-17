"use client";

import { PawPrint, Pencil, Plus } from "lucide-react";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/ui/page-header";
import { Select } from "@/components/ui/select";
import {
  AdminFilterField,
  AdminFilters,
  AdminListUnavailable,
  AdminPager,
  adminSelectClassName,
} from "@/features/admin/admin-ui";
import type {
  AdminAnimalFilters,
  AdminAnimalRow,
  AdminAnimalType,
} from "@/features/admin/animals/types";
import type { AdminFarmRow } from "@/features/admin/types";
import { farmerEnumLabel, farmerStatusTone } from "@/features/farmer/labels";
import { useTranslation } from "@/hooks/use-translation";
import { formatNumber } from "@/lib/i18n/format";

import { useFarmerAnimals } from "./use-farmer-animals-query";

const animalStatuses = ["active", "sold", "deceased", "transferred", "inactive"] as const;

/**
 * "My Animals" driven by TanStack Query.
 *
 * Filters and page stay in the URL (server-prefetched into the
 * HydrationBoundary), so filter forms, pagination links, the back button and
 * shared URLs behave exactly as before. The client cache adds instant
 * revisits and background refetch while the farmer taps through pages.
 */
export function FarmerAnimalsQueryView({
  filters,
  query,
  types,
  farms = [],
  canCreate,
}: {
  filters: AdminAnimalFilters;
  query: Record<string, string>;
  types: AdminAnimalType[];
  farms?: AdminFarmRow[];
  canCreate: boolean;
}) {
  const { t, locale } = useTranslation();
  const { data, isPending } = useFarmerAnimals({
    q: filters.q,
    farmCode: filters.farmCode ?? "",
    animalType: filters.animalType,
    animalStatus: filters.animalStatus,
    page: filters.page,
  });

  const breedLabel = (row: AdminAnimalRow) =>
    row.breed
      ? locale === "ne"
        ? row.breed.name_ne
        : row.breed.name_en
      : (row.animal_type_other ?? row.animal_type_name ?? row.animal_type);

  const ageLabel = (row: AdminAnimalRow) =>
    row.approximate_age_months !== null
      ? `${formatNumber(row.approximate_age_months, locale)} ${t("farmer.animals.monthsShort")}`
      : t("admin.value.notSet");

  return (
    <div className="space-y-5">
      <PageHeader
        title={t("farmer.animals.title")}
        description={t("farmer.animals.description")}
        actions={
          canCreate ? (
            <Link href="/farmer/animals/create" className={buttonStyles({ size: "md" })}>
              <Plus aria-hidden="true" />
              {t("farmer.animals.add")}
            </Link>
          ) : undefined
        }
      />

      <AdminFilters action="/farmer/animals" resetHref="/farmer/animals">
        <AdminFilterField
          label={t("admin.filters.search")}
          htmlFor="farmer-animal-search"
        >
          <Input
            id="farmer-animal-search"
            name="q"
            defaultValue={filters.q}
            placeholder={t("admin.filters.searchAnimals")}
            className="sm:w-56"
          />
        </AdminFilterField>
        {farms.length > 0 && (
          <AdminFilterField label={t("admin.columns.farm")} htmlFor="farmer-animal-farm">
            <Select
              id="farmer-animal-farm"
              name="farm"
              defaultValue={filters.farmCode ?? ""}
              className={adminSelectClassName}
            >
              <option value="">{t("farmer.panel.allFarms")}</option>
              {farms.map((farm) => (
                <option key={farm.farm_code} value={farm.farm_code}>
                  {farm.farm_name}
                </option>
              ))}
            </Select>
          </AdminFilterField>
        )}
        <AdminFilterField label={t("admin.filters.type")} htmlFor="farmer-animal-type">
          <Select
            id="farmer-animal-type"
            name="type"
            defaultValue={filters.animalType}
            className={adminSelectClassName}
          >
            <option value="">{t("admin.filters.all")}</option>
            {types.map((type) => (
              <option key={type.code} value={type.code}>
                {locale === "ne" ? type.name_ne : type.display_name}
              </option>
            ))}
          </Select>
        </AdminFilterField>
        <AdminFilterField
          label={t("admin.filters.status")}
          htmlFor="farmer-animal-status"
        >
          <Select
            id="farmer-animal-status"
            name="status"
            defaultValue={filters.animalStatus}
            className={adminSelectClassName}
          >
            <option value="">{t("admin.filters.all")}</option>
            {animalStatuses.map((status) => (
              <option key={status} value={status}>
                {farmerEnumLabel(t, "animalStatus", status)}
              </option>
            ))}
          </Select>
        </AdminFilterField>
      </AdminFilters>

      {!data ? (
        <Card padded={false}>
          <div aria-busy="true" className="space-y-2 p-4">
            {[0, 1, 2].map((index) => (
              <div
                key={index}
                className="h-16 animate-pulse rounded-control bg-canvas"
              />
            ))}
          </div>
        </Card>
      ) : data.status !== "ok" ? (
        <AdminListUnavailable status={data.status} />
      ) : data.rows.length === 0 ? (
        <Card padded={false}>
          <EmptyState
            icon={<PawPrint />}
            title={t("farmer.animals.empty")}
            description={t("farmer.animals.emptyDescription")}
          />
          {canCreate && (
            <div className="border-t border-line p-4 text-center">
              <Link
                href="/farmer/animals/create"
                className={buttonStyles({ size: "lg" })}
              >
                <Plus aria-hidden="true" />
                {t("farmer.animals.addFirst")}
              </Link>
            </div>
          )}
        </Card>
      ) : (
        <>
          {/* Mobile cards */}
          <ul className="space-y-3 md:hidden">
            {data.rows.map((row) => {
              const encoded = encodeURIComponent(row.animal_code);
              const breed = breedLabel(row);

              return (
                <li key={row.animal_code}>
                  <Card className="p-4">
                    <Link href={`/farmer/animals/${encoded}`} className="flex gap-3">
                      {row.has_photo ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={`/api/photos/animals/${encoded}`}
                          alt={row.animal_name || row.animal_code}
                          loading="lazy"
                          decoding="async"
                          className="size-14 shrink-0 rounded-lg border border-line object-cover"
                        />
                      ) : (
                        <div className="grid size-14 shrink-0 place-items-center rounded-lg bg-[#f3fbf7] text-brand-600">
                          <PawPrint className="size-6" aria-hidden="true" />
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <p className="truncate text-base font-bold text-ink">
                            {row.animal_name || row.animal_code}
                          </p>
                          {row.animal_status && (
                            <Badge tone={farmerStatusTone(row.animal_status)}>
                              {farmerEnumLabel(t, "animalStatus", row.animal_status)}
                            </Badge>
                          )}
                        </div>
                        <p className="mt-0.5 font-mono text-[11px] text-muted">
                          {row.animal_code}
                        </p>
                        <p className="mt-1 truncate text-sm text-ink">
                          {breed || "—"} · {farmerEnumLabel(t, "gender", row.gender)} ·{" "}
                          {ageLabel(row)}
                        </p>
                        <p className="truncate text-xs text-muted">
                          {row.farm?.farm_name ?? "—"}
                        </p>
                      </div>
                    </Link>
                    <div className="mt-3 flex items-center justify-between gap-2 border-t border-line pt-3">
                      <Link
                        href={`/farmer/animals/${encoded}/edit`}
                        className="inline-flex min-h-10 items-center gap-1.5 rounded-lg px-3 text-sm font-semibold text-muted hover:text-ink"
                      >
                        <Pencil className="size-4" aria-hidden="true" />
                        {t("farmer.farms.edit")}
                      </Link>
                      <Link
                        href={`/farmer/animals/${encoded}`}
                        className={buttonStyles({ size: "md" })}
                      >
                        {t("farmer.animals.viewProfile")}
                      </Link>
                    </div>
                  </Card>
                </li>
              );
            })}
          </ul>

          {/* Desktop table */}
          <Card padded={false} className="hidden overflow-x-auto md:block">
            <table className="w-full text-sm">
              <thead className="border-b border-line bg-[#f8faf9] text-left text-xs uppercase tracking-wide text-muted">
                <tr>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    {t("farmer.animals.name")}
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    {t("admin.columns.code")}
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    {t("admin.columns.breed")}
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    {t("admin.columns.gender")}
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    {t("admin.columns.age")}
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    {t("admin.columns.farm")}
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
                {data.rows.map((row) => {
                  const encoded = encodeURIComponent(row.animal_code);

                  return (
                    <tr key={row.animal_code} className="hover:bg-[#fafcfb]">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          {row.has_photo ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={`/api/photos/animals/${encoded}`}
                              alt=""
                              loading="lazy"
                              decoding="async"
                              className="size-9 shrink-0 rounded-lg border border-line object-cover"
                            />
                          ) : (
                            <div className="grid size-9 shrink-0 place-items-center rounded-lg bg-[#f3fbf7] text-brand-600">
                              <PawPrint className="size-4" aria-hidden="true" />
                            </div>
                          )}
                          <Link
                            href={`/farmer/animals/${encoded}`}
                            className="font-semibold text-ink hover:text-brand-600"
                          >
                            {row.animal_name || row.animal_code}
                          </Link>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-muted">
                        {row.animal_code}
                      </td>
                      <td className="px-4 py-3">{breedLabel(row) || "—"}</td>
                      <td className="px-4 py-3">
                        {farmerEnumLabel(t, "gender", row.gender)}
                      </td>
                      <td className="px-4 py-3">{ageLabel(row)}</td>
                      <td className="px-4 py-3">{row.farm?.farm_name ?? "—"}</td>
                      <td className="px-4 py-3">
                        {row.animal_status ? (
                          <Badge tone={farmerStatusTone(row.animal_status)}>
                            {farmerEnumLabel(t, "animalStatus", row.animal_status)}
                          </Badge>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-1">
                          <Link
                            href={`/farmer/animals/${encoded}`}
                            className={buttonStyles({ variant: "ghost", size: "sm" })}
                          >
                            {t("farmer.animals.viewProfile")}
                          </Link>
                          <Link
                            href={`/farmer/animals/${encoded}/edit`}
                            className={buttonStyles({ variant: "ghost", size: "sm" })}
                          >
                            <Pencil aria-hidden="true" />
                            {t("farmer.farms.edit")}
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </Card>

          <div aria-busy={isPending || undefined}>
            <AdminPager
              basePath="/farmer/animals"
              query={query}
              page={data.page}
              lastPage={data.lastPage}
              total={data.total}
            />
          </div>
        </>
      )}
    </div>
  );
}
