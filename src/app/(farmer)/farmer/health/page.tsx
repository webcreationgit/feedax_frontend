import type { Metadata } from "next";

import { loadVaccinationSchedules } from "@/features/admin/animals/data";
import { loadFeedProducts, loadMeasurementUnits } from "@/features/admin/feed/data";
import {
  compactQuery,
  readEnumParam,
  readPage,
  readParam,
  type AdminSearchParams,
} from "@/features/admin/params";
import { loadLivestockPickerOptions } from "@/features/admin/picker-data";
import {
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
  const filters: FarmerHealthFilters = {
    farmCode: readParam(params.farm, 30),
    animalCode: readParam(params.animal, 30) || readParam(params.animal_code, 30),
    category: readEnumParam(params.health_category, healthCategories),
    page: readPage(params.page),
  };

  const [pickerOptions, schedules, result, vaccinationsResult, productsRes, units] = await Promise.all([
    loadLivestockPickerOptions(),
    loadVaccinationSchedules(),
    loadFarmerHealth(filters),
    loadVaccinationOverview({
      farmCode: filters.farmCode,
      animalCode: filters.animalCode,
      page: filters.page,
    }),
    loadFeedProducts({ q: "", page: 1 }),
    loadMeasurementUnits(),
  ]);
  const supplementProducts = (productsRes.status === "ok" ? productsRes.rows : []).filter(
    (product) => product.is_feedax_product && product.is_active !== false && product.category?.kind === "supplement",
  );

  const query = compactQuery({
    farm: filters.farmCode,
    animal_code: filters.animalCode,
    health_category: filters.category,
  });

  return (
    <FarmerHealthView
      pickerOptions={pickerOptions}
      schedules={schedules}
      result={result}
      vaccinationsResult={vaccinationsResult}
      filters={filters}
      query={query}
      initialTab={readParam(params.tab)}
      supplementProducts={supplementProducts}
      measurementUnits={units}
    />
  );
}
