import type { Metadata } from "next";

import {
  compactQuery,
  readEnumParam,
  readPage,
  readParam,
  type AdminSearchParams,
} from "@/features/admin/params";
import { loadLivestockPickerOptions } from "@/features/admin/picker-data";
import {
  loadCalvingOverview,
  loadFarmerReproduction,
  type FarmerReproductionFilters,
} from "@/features/farmer/clinical";
import { FarmerReproductionView } from "@/features/farmer/farmer-reproduction-view";
import { requireRole } from "@/lib/auth/session";

export const instant = false;

export const metadata: Metadata = {
  title: "Reproduction · Farmer",
  robots: { index: false, follow: false },
};

const eventTypes = [
  "heat",
  "insemination",
  "natural_service",
  "pregnancy_confirmed",
  "pregnancy_loss",
  "dry_off",
] as const;

export default async function FarmerReproductionPage({
  searchParams,
}: {
  searchParams: Promise<AdminSearchParams>;
}) {
  await requireRole("farmer", "/farmer/reproduction");

  const params = await searchParams;
  const filters: FarmerReproductionFilters = {
    farmCode: readParam(params.farm, 30),
    animalCode: readParam(params.animal, 30) || readParam(params.animal_code, 30),
    eventType: readEnumParam(params.event_type, eventTypes),
    page: readPage(params.page),
  };

  const [pickerOptions, result, calvingsResult] = await Promise.all([
    loadLivestockPickerOptions(),
    loadFarmerReproduction(filters),
    loadCalvingOverview({
      farmCode: filters.farmCode,
      animalCode: filters.animalCode,
      page: filters.page,
    }),
  ]);

  const query = compactQuery({
    farm: filters.farmCode,
    animal_code: filters.animalCode,
    event_type: filters.eventType,
  });

  return (
    <FarmerReproductionView
      pickerOptions={pickerOptions}
      result={result}
      calvingsResult={calvingsResult}
      filters={filters}
      query={query}
      initialTab={readParam(params.tab)}
    />
  );
}
