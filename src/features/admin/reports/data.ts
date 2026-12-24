import { cache } from "react";

import {
  loadAdminArray,
  loadAdminList,
  queryString,
} from "@/features/admin/data";
import type { AdminListResult } from "@/features/admin/types";
import { withAdminCountryQuery } from "@/lib/admin-country";
import { callLaravel, LaravelError } from "@/lib/auth/backend";
import { getSessionToken } from "@/lib/auth/session";

import type {
  AdminReportCatalogItem,
  AdminReportExportLog,
  AdminReportFilters,
  AdminReportResult,
} from "./types";

export const loadReportCatalog = cache(
  (): Promise<AdminReportCatalogItem[]> =>
    loadAdminArray<AdminReportCatalogItem>("/reports"),
);

export function loadReportExports(): Promise<AdminListResult<AdminReportExportLog>> {
  return loadAdminList<AdminReportExportLog>("/reports/exports?per_page=20");
}

export type AdminReportDataResult =
  | {
      status: "ok";
      report: AdminReportResult;
      page: number;
      lastPage: number;
      total: number;
    }
  | { status: "forbidden" }
  | { status: "unavailable" };

export async function loadReportData(
  code: string,
  filters: AdminReportFilters,
): Promise<AdminReportDataResult> {
  const token = await getSessionToken();

  if (!token) return { status: "forbidden" };

  const query = queryString({
    page: filters.page,
    per_page: 25,
    from: filters.from || undefined,
    to: filters.to || undefined,
    farmer_code: filters.farmerCode || undefined,
    farm_code: filters.farmCode || undefined,
    animal_code: filters.animalCode || undefined,
    region_id: filters.regionId || undefined,
    category_id: filters.categoryId || undefined,
    brand_id: filters.brandId || undefined,
    staff_id: filters.staffId || undefined,
    status: filters.status || undefined,
    priority: filters.priority || undefined,
  });

  try {
    const { data, meta } = await callLaravel<AdminReportResult>(
      await withAdminCountryQuery(`/reports/${encodeURIComponent(code)}?${query}`),
      { token },
    );

    if (data === null || typeof data !== "object" || Array.isArray(data)) {
      return { status: "unavailable" };
    }

    return {
      status: "ok",
      report: data,
      page: meta?.current_page ?? filters.page,
      lastPage: meta?.last_page ?? 1,
      total: meta?.total ?? data.rows.length,
    };
  } catch (error) {
    if (error instanceof LaravelError && error.status === 403) {
      return { status: "forbidden" };
    }

    return { status: "unavailable" };
  }
}
