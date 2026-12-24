import type { Metadata } from "next";

import {
  compactQuery,
  readPage,
  readParam,
  type AdminSearchParams,
} from "@/features/admin/params";
import { loadLivestockPickerOptions } from "@/features/admin/picker-data";
import {
  loadDewormingOverview,
  loadFarmerHealth,
  loadVaccinationOverview,
} from "@/features/farmer/clinical";
import { FarmerHealthView } from "@/features/farmer/farmer-health-view";
import { requireRole } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = {
  title: "Vaccination · Farmer",
  robots: { index: false, follow: false },
};

export default async function FarmerVaccinationPage({
  searchParams,
}: {
  searchParams: Promise<AdminSearchParams>;
}) {
  await requireRole("farmer", "/farmer/vaccination");
  const params = await searchParams;
  const farmParam = readParam(params.farm, 30);
  const animalParam = readParam(params.animal, 30) || readParam(params.animal_code, 30);
  const filters = {
    farmCode: farmParam,
    animalCode: animalParam,
    category: "",
    page: readPage(params.page),
  };

  const [pickerOptions, result, vaccinationsResult, dewormingsResult] = await Promise.all([
    loadLivestockPickerOptions(),
    loadFarmerHealth(filters),
    loadVaccinationOverview({
      farmCode: filters.farmCode,
      animalCode: filters.animalCode,
      page: filters.page,
    }),
    loadDewormingOverview({
      farmCode: filters.farmCode,
      animalCode: filters.animalCode,
      page: filters.page,
    }),
  ]);

  return (
    <FarmerHealthView
      pickerOptions={pickerOptions}
      result={result}
      vaccinationsResult={vaccinationsResult}
      dewormingsResult={dewormingsResult}
      filters={filters}
      query={compactQuery({ farm: filters.farmCode, animal_code: filters.animalCode })}
      initialTab="vaccines"
      hideTabs
    />
  );
}
