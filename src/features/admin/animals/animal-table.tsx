"use client";

import Link from "next/link";

import type { DataTableColumn } from "@/components/ui/data-table";
import { SearchInput } from "@/components/ui/search-input";
import { ShortTerm } from "@/components/ui/tooltip";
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
import { useTranslation } from "@/hooks/use-translation";
import { formatNumber } from "@/lib/i18n/format";

import type {
  AdminAnimalBreed,
  AdminAnimalFilters,
  AdminAnimalRow,
  AdminAnimalType,
} from "./types";

const animalStatuses = ["active", "sold", "deceased", "transferred", "inactive"] as const;
const lactationStatuses = ["lactating", "dry", "heifer", "calf", "unknown"] as const;
const genders = ["female", "male", "unknown"] as const;

export function AnimalTable({
  result,
  filters,
  query,
  breeds = [],
  types = [],
}: {
  result: AdminListResult<AdminAnimalRow>;
  filters: AdminAnimalFilters;
  query: Record<string, string>;
  breeds?: AdminAnimalBreed[];
  types?: AdminAnimalType[];
}) {
  const { t, locale } = useTranslation();

  const columns: DataTableColumn<AdminAnimalRow>[] = [
    {
      key: "sn",
      header: "S.N",
      cell: (row) => <RestronpSnCell value={row.animal_code} />,
    },
    {
      key: "animal",
      header: t("admin.columns.animal"),
      cell: (row) => (
        <div className="min-w-0">
          <Link
            href={`/admin/animals/${encodeURIComponent(row.animal_code)}`}
            className="truncate font-semibold text-ink transition-colors hover:text-brand-600"
          >
            {row.animal_name || row.animal_code}
          </Link>
          <p className="mt-0.5 font-mono text-[11px] text-muted">
            {row.ear_tag_number
              ? `${t("admin.columns.tagNumber")}: ${row.ear_tag_number}`
              : row.animal_code}
          </p>
        </div>
      ),
    },
    {
      key: "typeBreed",
      header: t("admin.columns.breed"),
      cell: (row) => (
        <div className="min-w-0">
          <p className="truncate text-sm">
            {row.breed
              ? locale === "ne"
                ? row.breed.name_ne
                : row.breed.name_en
              : (row.animal_type_other ??
                row.animal_type_name ??
                row.animal_type ??
                t("admin.value.notSet"))}
          </p>
          <p className="mt-0.5 text-[11px] text-muted capitalize">
            {row.animal_type_other ?? row.animal_type_name ?? row.animal_type ?? ""}
          </p>
        </div>
      ),
    },
    {
      key: "farm",
      header: t("admin.columns.farm"),
      cell: (row) =>
        row.farm ? (
          <Link
            href={`/admin/farms/${encodeURIComponent(row.farm.farm_code)}`}
            className="text-sm font-medium text-ink hover:text-brand-600"
          >
            {row.farm.farm_name}
          </Link>
        ) : (
          <span className="text-muted">{t("admin.value.notSet")}</span>
        ),
    },
    {
      key: "gender",
      header: t("admin.columns.gender"),
      cell: (row) =>
        row.gender ? (
          <span className="capitalize">{row.gender}</span>
        ) : (
          <span className="text-muted">{t("admin.value.notSet")}</span>
        ),
    },
    {
      key: "age",
      header: t("admin.columns.age"),
      cell: (row) =>
        row.approximate_age_months !== null ? (
          <ShortTerm
            text={`${formatNumber(row.approximate_age_months, locale)} mo`}
            meaning={`${formatNumber(row.approximate_age_months, locale)} months old`}
          />
        ) : (
          <span className="text-muted">{t("admin.value.notSet")}</span>
        ),
    },
    {
      key: "status",
      header: t("admin.columns.status"),
      cell: (row) =>
        row.animal_status ? (
          row.animal_status === "active" ? (
            <span className="text-xs text-brand-600">Active</span>
          ) : (
            <RestronpStatusPill
              label={row.animal_status}
              tone={statusToneForValue(row.animal_status)}
            />
          )
        ) : (
          <span className="text-muted">{t("admin.value.notSet")}</span>
        ),
    },
    {
      key: "actions",
      header: t("admin.columns.actions"),
      cell: (row) => {
        const encoded = encodeURIComponent(row.animal_code);
        return (
          <RestronpActions
            viewHref={`/admin/animals/${encoded}`}
            viewLabel={t("admin.actions.view")}
            editHref={`/admin/animals/${encoded}/edit`}
            editLabel={t("admin.actions.edit")}
          />
        );
      },
    },
  ];

  return (
    <RestronpDirectory
      title={t("admin.animals.title")}
      description={t("admin.animals.description")}
      basePath="/admin/animals"
      query={query}
      result={result}
      columns={columns}
      rowKey={(row) => row.animal_code}
      emptyTitle={t("admin.animals.empty")}
      createHref="/admin/animals/create"
      createLabel={t("admin.animals.newAnimal")}
      headerActions={
        <Link
          href="/admin/animals/reference"
          className="inline-flex items-center gap-1.5 rounded-control border border-line bg-surface px-3 py-2 text-xs font-medium text-ink transition-colors hover:border-brand-600 hover:text-brand-600"
        >
          Types &amp; breeds
        </Link>
      }
      filters={
        <AdminFilters action="/admin/animals" resetHref="/admin/animals">
          <SearchInput
            label={t("admin.filters.search")}
            name="q"
            defaultValue={filters.q}
            placeholder={t("admin.filters.searchAnimals")}
            className="sm:w-80 lg:w-96"
          />
          <AdminFilterField label={t("admin.filters.type")} htmlFor="animal-type">
            <select
              id="animal-type"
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
            </select>
          </AdminFilterField>
          <AdminFilterField label={t("admin.filters.gender")} htmlFor="animal-gender">
            <select
              id="animal-gender"
              name="gender"
              defaultValue={filters.gender}
              className={adminSelectClassName}
            >
              <option value="">{t("admin.filters.all")}</option>
              {genders.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </AdminFilterField>
          <AdminFilterField label={t("admin.columns.breed")} htmlFor="animal-breed">
            <select
              id="animal-breed"
              name="breed"
              defaultValue={filters.breedId ?? ""}
              className={adminSelectClassName}
            >
              <option value="">{t("admin.filters.all")}</option>
              {breeds.map((breed) => (
                <option key={breed.id} value={breed.id}>
                  {locale === "ne" ? breed.name_ne : breed.name_en}
                </option>
              ))}
            </select>
          </AdminFilterField>
          <AdminFilterField label="Age group" htmlFor="animal-age">
            <select
              id="animal-age"
              name="age"
              defaultValue={filters.ageGroup ?? ""}
              className={adminSelectClassName}
            >
              <option value="">{t("admin.filters.all")}</option>
              <option value="calf">Calf (under 6 months)</option>
              <option value="young">Young (6–23 months)</option>
              <option value="adult">Adult (24+ months)</option>
            </select>
          </AdminFilterField>
          <AdminFilterField label={t("admin.filters.status")} htmlFor="animal-status">
            <select
              id="animal-status"
              name="status"
              defaultValue={filters.animalStatus}
              className={adminSelectClassName}
            >
              <option value="">{t("admin.filters.all")}</option>
              {animalStatuses.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </AdminFilterField>
          <AdminFilterField
            label={t("admin.columns.lactation")}
            htmlFor="animal-lactation"
          >
            <select
              id="animal-lactation"
              name="lactation"
              defaultValue={filters.lactationStatus ?? ""}
              className={adminSelectClassName}
            >
              <option value="">{t("admin.filters.all")}</option>
              {lactationStatuses.map((ls) => (
                <option key={ls} value={ls}>
                  {ls}
                </option>
              ))}
            </select>
          </AdminFilterField>
        </AdminFilters>
      }
    />
  );
}
