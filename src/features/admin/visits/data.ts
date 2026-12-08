import { loadAdminArray, loadAdminItem, loadAdminList, queryString } from "@/features/admin/data";
import type { AdminFarmRow, AdminListResult } from "@/features/admin/types";

import type { AdminVisitFilters, AdminVisitRow } from "./types";

export function loadAdminVisits(
  filters: AdminVisitFilters,
): Promise<AdminListResult<AdminVisitRow>> {
  const query = queryString({
    q: filters.q,
    status: filters.status,
    visit_type: filters.visitType,
    staff_id: filters.staffId,
    farmer_code: filters.farmerCode,
    farm_code: filters.farmCode,
    from: filters.from,
    to: filters.to,
    page: filters.page,
    per_page: 20,
  });

  return loadAdminList<AdminVisitRow>(`/farm-visits?${query}`);
}

export function loadVisitDetail(id: string | number): Promise<AdminVisitRow | null> {
  return loadAdminItem<AdminVisitRow>(`/farm-visits/${id}`);
}

export function loadFarmOptions(): Promise<AdminFarmRow[]> {
  return loadAdminArray<AdminFarmRow>("/farms?farm_status=active&per_page=100");
}
