import {
  loadAdminFarms,
  loadAdminItem,
  loadAdminList,
  queryString,
} from "@/features/admin/data";
import type { AdminFarmRow, AdminListResult } from "@/features/admin/types";

import type {
  AdminAnimalMilkRecord,
  AdminFarmMilkRecord,
  AdminMilkFilters,
  MilkAnimalComparisonRow,
  MilkOverviewData,
  MilkSessionRow,
} from "./types";

export function loadMilkOverview(
  filters: AdminMilkFilters,
): Promise<MilkOverviewData | null> {
  const query = queryString({
    farmer_code: filters.farmerCode,
    farm_code: filters.farmCode,
    animal_code: filters.animalCode,
    from: filters.from,
    to: filters.to,
    entry_status: filters.status,
  });

  return loadAdminItem<MilkOverviewData>(`/milk-records?${query}`);
}

export async function loadFarmsForMilkSelector(): Promise<AdminFarmRow[]> {
  const result = await loadAdminFarms({
    q: "",
    farmStatus: "",
    farmType: "",
    page: 1,
  });
  return result.status === "ok" ? result.rows : [];
}

export function loadFarmMilkRecords(
  farmCode: string,
  page: number,
  filters: AdminMilkFilters = {
    from: "",
    to: "",
    session: "",
    status: "",
    animalCode: "",
  },
): Promise<AdminListResult<AdminFarmMilkRecord>> {
  const query = queryString({
    page,
    per_page: 20,
    from: filters.from,
    to: filters.to,
    session: filters.session,
    entry_status: filters.status,
  });
  return loadAdminList<AdminFarmMilkRecord>(
    `/farms/${encodeURIComponent(farmCode)}/milk-records?${query}`,
  );
}

export function loadFarmAnimalMilkRecords(
  farmCode: string,
  page: number,
  filters: AdminMilkFilters = {
    from: "",
    to: "",
    session: "",
    status: "",
    animalCode: "",
  },
): Promise<AdminListResult<AdminAnimalMilkRecord>> {
  const query = queryString({
    page,
    per_page: 20,
    from: filters.from,
    to: filters.to,
    session: filters.session,
    entry_status: filters.status,
    animal_code: filters.animalCode,
  });
  return loadAdminList<AdminAnimalMilkRecord>(
    `/farms/${encodeURIComponent(farmCode)}/animal-milk-records?${query}`,
  );
}

export function loadFarmMilkOverview(
  farmCode: string,
  granularity = "daily",
  filters: Pick<AdminMilkFilters, "from" | "to"> = { from: "", to: "" },
): Promise<Record<string, unknown> | null> {
  const query = queryString({
    granularity,
    compare_previous: 1,
    from: filters.from,
    to: filters.to,
  });
  return loadAdminItem<Record<string, unknown>>(
    `/farms/${encodeURIComponent(farmCode)}/milk-summary?${query}`,
  );
}

export async function loadFarmMilkSessions(
  farmCode: string,
  filters: Pick<AdminMilkFilters, "from" | "to"> = { from: "", to: "" },
): Promise<MilkSessionRow[]> {
  const query = queryString({ from: filters.from, to: filters.to });
  const res = await loadAdminItem<{ sessions?: MilkSessionRow[] }>(
    `/farms/${encodeURIComponent(farmCode)}/milk-summary/sessions?${query}`,
  );
  return Array.isArray(res?.sessions) ? res.sessions : [];
}

export async function loadFarmMilkAnimalComparison(
  farmCode: string,
  filters: Pick<AdminMilkFilters, "from" | "to"> = { from: "", to: "" },
): Promise<MilkAnimalComparisonRow[]> {
  const query = queryString({ from: filters.from, to: filters.to });
  const res = await loadAdminItem<{ animals?: MilkAnimalComparisonRow[] }>(
    `/farms/${encodeURIComponent(farmCode)}/milk-summary/animals?${query}`,
  );
  return Array.isArray(res?.animals) ? res.animals : [];
}
