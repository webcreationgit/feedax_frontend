import { cache } from "react";

import type { AdminAnimalGroup, AdminAnimalRow } from "@/features/admin/animals/types";
import { loadAdminArray, loadAdminList } from "@/features/admin/data";
import type { AdminFarmRow, AdminFarmerRow } from "@/features/admin/types";

export interface PickerFarmerOption {
  farmer_code: string;
  full_name: string;
  mobile: string;
}

export interface PickerFarmOption {
  farm_code: string;
  farm_name: string;
  owner_farmer_code: string | null;
  owner_name: string | null;
}

export interface PickerAnimalOption {
  animal_code: string;
  animal_name: string | null;
  ear_tag_number: string | null;
  animal_type: string | null;
  animal_status: string | null;
  gender: string | null;
  farm_code: string | null;
  farm_name: string | null;
  owner_farmer_code: string | null;
}

export interface LivestockPickerOptions {
  farmers: PickerFarmerOption[];
  farms: PickerFarmOption[];
  animals: PickerAnimalOption[];
}

export const loadLivestockPickerOptions = cache(
  async (): Promise<LivestockPickerOptions> => {
    const [farmersRes, farmsRes, animalsRes] = await Promise.all([
      loadAdminList<AdminFarmerRow>("/farmers?per_page=100&membership_status=active"),
      loadAdminList<AdminFarmRow>("/farms?per_page=100"),
      loadAdminList<AdminAnimalRow>("/animals?per_page=100"),
    ]);

    const farmOwnerByCode = new Map<string, { code: string | null; name: string | null }>();
    const farms: PickerFarmOption[] =
      farmsRes.status === "ok"
        ? farmsRes.rows.map((farm) => {
            const ownerCode = farm.owner?.farmer_code ?? null;
            const ownerName = farm.owner?.full_name ?? null;
            farmOwnerByCode.set(farm.farm_code, { code: ownerCode, name: ownerName });
            return {
              farm_code: farm.farm_code,
              farm_name: farm.farm_name,
              owner_farmer_code: ownerCode,
              owner_name: ownerName,
            };
          })
        : [];

    const farmers: PickerFarmerOption[] =
      farmersRes.status === "ok"
        ? farmersRes.rows.map((farmer) => ({
            farmer_code: farmer.farmer_code,
            full_name: farmer.full_name,
            mobile: farmer.mobile,
          }))
        : [];

    const animals: PickerAnimalOption[] =
      animalsRes.status === "ok"
        ? animalsRes.rows.map((animal) => {
            const farmCode = animal.farm?.farm_code ?? null;
            const ownerFromFarm = farmCode ? farmOwnerByCode.get(farmCode)?.code : null;
            return {
              animal_code: animal.animal_code,
              animal_name: animal.animal_name,
              ear_tag_number: animal.ear_tag_number,
              animal_type: animal.animal_type,
              animal_status: animal.animal_status,
              gender: animal.gender,
              farm_code: farmCode,
              farm_name: animal.farm?.farm_name ?? null,
              owner_farmer_code: animal.farm?.owner_farmer_code ?? ownerFromFarm ?? null,
            };
          })
        : [];

    return { farmers, farms, animals };
  },
);

export function loadFarmAnimalGroups(farmCode: string): Promise<AdminAnimalGroup[]> {
  if (!farmCode) return Promise.resolve([]);
  return loadAdminArray<AdminAnimalGroup>(
    `/farms/${encodeURIComponent(farmCode)}/animal-groups`,
  );
}
