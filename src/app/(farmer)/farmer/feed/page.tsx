import type { Metadata } from "next";
import { redirect } from "next/navigation";

import {
  loadFeedOverview,
  loadMeasurementUnits,
} from "@/features/admin/feed/data";
import {
  compactQuery,
  readPage,
  readParam,
  type AdminSearchParams,
} from "@/features/admin/params";
import { loadLivestockPickerOptions } from "@/features/admin/picker-data";
import { FarmerFeedView } from "@/features/farmer/farmer-feed-view";
import { requireRole } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = {
  title: "Feed Records · Farmer",
  robots: { index: false, follow: false },
};

export default async function FarmerFeedPage({
  searchParams,
}: {
  searchParams: Promise<AdminSearchParams>;
}) {
  await requireRole("farmer", "/farmer/feed");
  const params = await searchParams;

  if (readParam(params.tab) === "add") {
    const createParams = new URLSearchParams();
    const farm = readParam(params.farm);
    const animal = readParam(params.animal);
    const category = readParam(params.category);
    if (farm) createParams.set("farm", farm);
    if (animal) createParams.set("animal", animal);
    if (category) createParams.set("category", category);
    const qs = createParams.toString();
    redirect(qs ? `/farmer/feed/create?${qs}` : "/farmer/feed/create");
  }

  const filters = {
    q: readParam(params.q),
    farmCode: readParam(params.farm),
    animalCode: readParam(params.animal),
    categoryGroup: readParam(params.category),
    ongoing: readParam(params.ongoing),
    page: readPage(params.page),
  };

  const [pickerOptions, feedOverview, units] = await Promise.all([
    loadLivestockPickerOptions(),
    loadFeedOverview(filters),
    loadMeasurementUnits(),
  ]);

  const query = compactQuery({
    q: filters.q,
    farm: filters.farmCode,
    animal: filters.animalCode,
    category: filters.categoryGroup,
    ongoing: filters.ongoing,
  });

  return (
    <FarmerFeedView
      pickerOptions={pickerOptions}
      recordsResult={feedOverview.records}
      healthSupplements={feedOverview.healthSupplements}
      measurementUnits={units}
      filters={filters}
      query={query}
    />
  );
}
