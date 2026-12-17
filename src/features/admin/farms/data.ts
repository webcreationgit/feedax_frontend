import { loadAdminArray, loadAdminItem, loadAdminList } from "@/features/admin/data";
import type { AdminAnimalGroup, AdminAnimalRow } from "@/features/admin/animals/types";
import type { AdminFarmDetail } from "@/features/admin/types";

export async function loadFarmDetail(code: string): Promise<AdminFarmDetail | null> {
  return loadAdminItem<AdminFarmDetail>(`/farms/${encodeURIComponent(code)}`);
}

export async function loadFarmAnimals(code: string): Promise<AdminAnimalRow[]> {
  const res = await loadAdminList<AdminAnimalRow>(
    `/animals?farm_code=${encodeURIComponent(code)}&per_page=100`,
  );
  return res.status === "ok" ? res.rows : [];
}

export async function loadFarmAnimalSummary(
  code: string,
): Promise<Record<string, unknown> | null> {
  return loadAdminItem<Record<string, unknown>>(
    `/farms/${encodeURIComponent(code)}/animal-summary`,
  );
}

export async function loadFarmMilkSummary(
  code: string,
): Promise<Record<string, unknown> | null> {
  return loadAdminItem<Record<string, unknown>>(
    `/farms/${encodeURIComponent(code)}/milk-summary`,
  );
}

export async function loadFarmFeedSummary(
  code: string,
): Promise<Record<string, unknown> | null> {
  return loadAdminItem<Record<string, unknown>>(
    `/farms/${encodeURIComponent(code)}/feed-summary`,
  );
}

export async function loadFarmAnimalGroups(code: string): Promise<AdminAnimalGroup[]> {
  return loadAdminArray<AdminAnimalGroup>(
    `/farms/${encodeURIComponent(code)}/animal-groups`,
  );
}

export async function loadFarmAccessList(
  code: string,
): Promise<Array<Record<string, unknown>>> {
  return loadAdminArray<Record<string, unknown>>(
    `/farms/${encodeURIComponent(code)}/access`,
  );
}
