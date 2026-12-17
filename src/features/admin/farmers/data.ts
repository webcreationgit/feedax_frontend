import { cache } from "react";

import { loadAdminArray, loadAdminItem, loadAdminList } from "@/features/admin/data";
import type { AdminAnimalRow } from "@/features/admin/animals/types";
import type {
  AdminFarmerAssignmentRow,
  AdminFarmerDetail,
  AdminFarmRow,
  AdminMembershipHistoryRow,
  AdminRegion,
} from "@/features/admin/types";

export const loadFarmerDetail = cache(async (code: string): Promise<AdminFarmerDetail | null> => {
  return loadAdminItem<AdminFarmerDetail>(`/farmers/${encodeURIComponent(code)}`);
});

export const loadFarmerMembershipHistory = cache(async (
  code: string,
): Promise<AdminMembershipHistoryRow[]> => {
  return loadAdminArray<AdminMembershipHistoryRow>(
    `/farmers/${encodeURIComponent(code)}/membership-history`,
  );
});

export const loadFarmerAssignments = cache(async (
  code: string,
): Promise<AdminFarmerAssignmentRow[]> => {
  return loadAdminArray<AdminFarmerAssignmentRow>(
    `/farmers/${encodeURIComponent(code)}/assignments`,
  );
});

export const loadRegions = cache(async (): Promise<AdminRegion[]> => {
  return loadAdminArray<AdminRegion>("/regions?per_page=1000");
});

export async function loadFarmerFarms(farmerCode: string): Promise<AdminFarmRow[]> {
  const res = await loadAdminList<AdminFarmRow>(
    `/farms?owner_farmer_code=${encodeURIComponent(farmerCode)}&per_page=100`,
  );
  return res.status === "ok" ? res.rows : [];
}

export async function loadFarmerAnimals(farmerCode: string): Promise<AdminAnimalRow[]> {
  const res = await loadAdminList<AdminAnimalRow>(
    `/animals?owner_farmer_code=${encodeURIComponent(farmerCode)}&per_page=100`,
  );
  return res.status === "ok" ? res.rows : [];
}

export interface AdminProfileChangeRequest {
  id: number;
  field_name: string | null;
  old_value: string | null;
  requested_value: string | null;
  reason: string | null;
  status: string | null;
  requested_by: { name: string | null } | null;
  reviewed_by: { name: string | null } | null;
  reviewed_at: string | null;
  review_note: string | null;
  created_at: string | null;
}

export const loadFarmerChangeRequests = cache(async (
  code: string,
): Promise<AdminProfileChangeRequest[]> => {
  return loadAdminArray<AdminProfileChangeRequest>(
    `/farmers/${encodeURIComponent(code)}/change-requests?per_page=50`,
  );
});
