import { cache } from "react";

import { loadAdminArray } from "@/features/admin/data";

import type { AdminBenefit, AdminLoyaltyLevel, AdminRecognition } from "./types";

export const loadLoyaltyLevels = cache(
  (): Promise<AdminLoyaltyLevel[]> =>
    loadAdminArray<AdminLoyaltyLevel>("/loyalty-levels"),
);

export const loadBenefits = cache(
  (): Promise<AdminBenefit[]> => loadAdminArray<AdminBenefit>("/benefits"),
);

export function loadFarmerRecognitions(
  farmerCode: string,
): Promise<AdminRecognition[]> {
  if (!farmerCode) return Promise.resolve([]);

  return loadAdminArray<AdminRecognition>(
    `/farmers/${encodeURIComponent(farmerCode)}/recognition`,
  );
}
