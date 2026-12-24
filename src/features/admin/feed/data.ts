import { cache } from "react";

import { loadAdminArray, loadAdminItem, loadAdminList, queryString } from "@/features/admin/data";
import type { AdminListResult } from "@/features/admin/types";
import { withAdminCountryQuery } from "@/lib/admin-country";
import { callLaravel, LaravelError } from "@/lib/auth/backend";
import { getSessionToken } from "@/lib/auth/session";

import type {
  AdminBrand,
  AdminFeedCategory,
  AdminFeedFilters,
  AdminFeedOverviewSummary,
  AdminFeedProduct,
  AdminFeedRecord,
  AdminFeedSupplementUsage,
  AdminMeasurementUnit,
} from "./types";

const PAGE_SIZE = 20;

export function loadFeedProducts(
  filters: AdminFeedFilters,
  perPage = PAGE_SIZE,
): Promise<AdminListResult<AdminFeedProduct>> {
  const query = queryString({
    q: filters.q,
    page: filters.page,
    per_page: perPage,
    is_feedax_product: filters.isFeedaxProduct ? 1 : undefined,
    is_active: filters.isActive ? 1 : undefined,
  });
  return loadAdminList<AdminFeedProduct>(`/feed-products?${query}`);
}

export async function loadFeedProduct(id: string): Promise<AdminFeedProduct | null> {
  const product = await loadAdminItem<AdminFeedProduct>(`/feed-products/${encodeURIComponent(id)}`);
  if (product?.id) return product;

  // Some deployed APIs expose PATCH /feed-products/{id} without GET show.
  // The catalog list still returns the same product payload the edit form needs.
  const token = await getSessionToken();
  if (!token) return null;

  try {
    let page = 1;
    let lastPage = 1;

    do {
      const { data, meta } = await callLaravel<AdminFeedProduct[]>(
        `/feed-products?per_page=200&page=${page}`,
        { token },
      );
      const rows = Array.isArray(data) ? data : [];
      const match = rows.find((row) => String(row.id) === id);
      if (match) return match;
      lastPage = meta?.last_page ?? 1;
      page += 1;
    } while (page <= lastPage);
  } catch {
    return null;
  }

  return null;
}

export const loadFeedCategories = cache((): Promise<AdminFeedCategory[]> => {
  return loadAdminArray<AdminFeedCategory>("/feed-categories");
});

export const loadMeasurementUnits = cache((): Promise<AdminMeasurementUnit[]> => {
  return loadAdminArray<AdminMeasurementUnit>("/measurement-units");
});

export const loadFeedBrands = cache((): Promise<AdminBrand[]> => {
  return loadAdminArray<AdminBrand>("/brands");
});

export function loadFarmFeedRecords(
  farmCode: string,
  page = 1,
): Promise<AdminListResult<AdminFeedRecord>> {
  const query = queryString({ page, per_page: PAGE_SIZE });
  return loadAdminList<AdminFeedRecord>(
    `/farms/${encodeURIComponent(farmCode)}/feed-records?${query}`,
  );
}

export async function loadFeedOverview(filters: AdminFeedFilters): Promise<{
  summary: AdminFeedOverviewSummary | null;
  records: AdminListResult<AdminFeedRecord>;
  healthSupplements: AdminFeedSupplementUsage[];
}> {
  const token = await getSessionToken();
  if (!token) {
    return { summary: null, records: { status: "forbidden" }, healthSupplements: [] };
  }

  const query = queryString({
    farmer_code: filters.farmerCode,
    farm_code: filters.farmCode,
    animal_code: filters.animalCode,
    category_group: filters.categoryGroup,
    ongoing: filters.ongoing,
    q: filters.q,
    page: filters.page,
    per_page: PAGE_SIZE,
  });

  try {
    const { data, meta } = await callLaravel<{
      summary?: AdminFeedOverviewSummary;
      records?: AdminFeedRecord[];
      health_supplements?: AdminFeedSupplementUsage[];
    }>(await withAdminCountryQuery(`/feed-records?${query}`), { token });

    const rows = Array.isArray(data?.records) ? data.records : [];
    return {
      summary: data?.summary ?? null,
      records: {
        status: "ok",
        rows,
        total: meta?.total ?? rows.length,
        page: meta?.current_page ?? 1,
        lastPage: meta?.last_page ?? 1,
      },
      healthSupplements: Array.isArray(data?.health_supplements) ? data.health_supplements : [],
    };
  } catch (error) {
    if (error instanceof LaravelError && error.status === 403) {
      return { summary: null, records: { status: "forbidden" }, healthSupplements: [] };
    }
    return { summary: null, records: { status: "unavailable" }, healthSupplements: [] };
  }
}
