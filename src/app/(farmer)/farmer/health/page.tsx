import type { Metadata } from "next";
import { redirect } from "next/navigation";

import {
  compactQuery,
  readEnumParam,
  readPage,
  readParam,
  type AdminSearchParams,
} from "@/features/admin/params";
import { loadLivestockPickerOptions } from "@/features/admin/picker-data";
import {
  loadDewormingOverview,
  loadFarmerHealth,
  loadVaccinationOverview,
  type FarmerHealthFilters,
} from "@/features/farmer/clinical";
import { FarmerHealthView } from "@/features/farmer/farmer-health-view";
import { requireRole } from "@/lib/auth/session";

export const instant = false;

export const metadata: Metadata = {
  title: "Animal Health · Farmer",
  robots: { index: false, follow: false },
};

const healthCategories = [
  "illness",
  "injury",
  "checkup",
  "treatment",
  "deworming",
  "other",
] as const;

export default async function FarmerHealthPage({
  searchParams,
}: {
  searchParams: Promise<AdminSearchParams>;
}) {
  await requireRole("farmer", "/farmer/health");

  const params = await searchParams;
  const rawTab = readParam(params.tab);
  const farmParam = readParam(params.farm, 30);
  const animalParam =
    readParam(params.animal, 30) || readParam(params.animal_code, 30);

  if (rawTab === "vaccines" || rawTab === "vaccinations") {
    redirect("/farmer/vaccination");
  }
  if (rawTab === "deworming") {
    redirect("/farmer/deworming");
  }

  if (
    rawTab === "add-health" ||
    rawTab === "add" ||
    rawTab === "add-supplement" ||
    rawTab === "add-vaccine"
  ) {
    const createParams = new URLSearchParams();
    if (rawTab === "add-vaccine") createParams.set("type", "vaccination");
    else if (rawTab === "add-supplement") createParams.set("type", "supplement");
    if (farmParam) createParams.set("farm", farmParam);
    if (animalParam) createParams.set("animal", animalParam);
    const qs = createParams.toString();
    redirect(qs ? `/farmer/health/create?${qs}` : "/farmer/health/create");
  }

  const filters: FarmerHealthFilters = {
    farmCode: farmParam,
    animalCode: animalParam,
    category: readEnumParam(params.health_category, healthCategories),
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

  const query = compactQuery({
    farm: filters.farmCode,
    animal_code: filters.animalCode,
    health_category: filters.category,
  });

  return (
    <FarmerHealthView
      pickerOptions={pickerOptions}
      result={result}
      vaccinationsResult={vaccinationsResult}
      dewormingsResult={dewormingsResult}
      filters={filters}
      query={query}
      initialTab={rawTab}
    />
  );
}
