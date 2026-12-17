"use client";

import Link from "next/link";

import { Alert } from "@/components/ui/alert";
import type { DataTableColumn } from "@/components/ui/data-table";
import {
  RestronpActions,
  RestronpDirectory,
  RestronpSnCell,
  RestronpStatusPill,
  statusToneForValue,
} from "@/features/admin/restronp-ui";
import type { AdminListResult } from "@/features/admin/types";
import { useTranslation } from "@/hooks/use-translation";

import type { AdminAnimalRow } from "./types";

export function AnimalScopeGateway({
  mode,
  result,
  query,
}: {
  mode: "health" | "reproduction";
  result: AdminListResult<AdminAnimalRow>;
  query: Record<string, string>;
}) {
  const { t, locale } = useTranslation();

  const title =
    mode === "health" ? t("admin.health.title") : t("admin.reproduction.title");
  const description =
    mode === "health"
      ? t("admin.health.description")
      : t("admin.reproduction.description");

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
        <Link
          href={`/admin/animals/${encodeURIComponent(row.animal_code)}`}
          className="font-semibold text-ink hover:text-brand-600"
        >
          {row.animal_name || row.animal_code}
        </Link>
      ),
    },
    {
      key: "breed",
      header: t("admin.columns.breed"),
      cell: (row) =>
        row.breed
          ? locale === "ne"
            ? row.breed.name_ne
            : row.breed.name_en
          : (row.animal_type_name ?? row.animal_type ?? t("admin.value.notSet")),
    },
    {
      key: "farm",
      header: t("admin.columns.farm"),
      cell: (row) => row.farm?.farm_name ?? t("admin.value.notSet"),
    },
    {
      key: "status",
      header: t("admin.columns.status"),
      cell: (row) =>
        row.animal_status ? (
          <RestronpStatusPill
            label={row.animal_status}
            tone={statusToneForValue(row.animal_status)}
          />
        ) : (
          t("admin.value.notSet")
        ),
    },
    {
      key: "actions",
      header: t("admin.columns.actions"),
      cell: (row) => (
        <RestronpActions
          viewHref={`/admin/animals/${encodeURIComponent(row.animal_code)}`}
          viewLabel={t("admin.actions.view")}
        />
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <Alert tone="info" title={title}>
        {description}
      </Alert>
      <RestronpDirectory
        title={title}
        description={description}
        basePath={
          mode === "health" ? "/admin/animals/health" : "/admin/animals/reproduction"
        }
        query={query}
        result={result}
        columns={columns}
        rowKey={(row) => row.animal_code}
        emptyTitle={t("admin.animals.empty")}
      />
    </div>
  );
}
