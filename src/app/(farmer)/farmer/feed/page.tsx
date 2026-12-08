import type { Metadata } from "next";

import type { AdminAnimalGroup } from "@/features/admin/animals/types";
import { loadFarmAnimalGroups } from "@/features/admin/farms/data";
import {
  loadFeedCategories,
  loadFeedOverview,
  loadFeedProducts,
  loadMeasurementUnits,
} from "@/features/admin/feed/data";
import {
  compactQuery,
  readPage,
  readParam,
  type AdminSearchParams,
} from "@/features/admin/params";
import { loadLivestockPickerOptions } from "@/features/admin/picker-data";
import { loadDisplaySettings } from "@/features/admin/settings/data";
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

  const filters = {
    q: readParam(params.q),
    farmCode: readParam(params.farm),
    animalCode: readParam(params.animal),
    ongoing: readParam(params.ongoing),
    page: readPage(params.page),
  };

  const [pickerOptions, feedOverview, productsRes, categories, units, displaySettings] =
    await Promise.all([
      loadLivestockPickerOptions(),
      loadFeedOverview(filters),
      loadFeedProducts({ q: "", page: 1 }),
      loadFeedCategories(),
      loadMeasurementUnits(),
      loadDisplaySettings(),
    ]);

  const groupEntries = await Promise.all(
    pickerOptions.farms.map(async (f) => {
      const groups = await loadFarmAnimalGroups(f.farm_code);
      return [f.farm_code, groups] as [string, AdminAnimalGroup[]];
    }),
  );
  const farmGroupsMap: Record<string, AdminAnimalGroup[]> =
    Object.fromEntries(groupEntries);

  const query = compactQuery({
    tab: readParam(params.tab),
    q: filters.q,
    farm: filters.farmCode,
    animal: filters.animalCode,
    ongoing: filters.ongoing,
  });

  return (
    <FarmerFeedView
      pickerOptions={pickerOptions}
      farmGroupsMap={farmGroupsMap}
      recordsResult={feedOverview.records}
      feedProducts={productsRes.status === "ok" ? productsRes.rows : []}
      feedCategories={categories}
      measurementUnits={units}
      filters={filters}
      query={query}
      initialFarmCode={filters.farmCode ?? ""}
      initialAnimalCode={filters.animalCode ?? ""}
      initialTab={readParam(params.tab)}
      displaySettings={displaySettings}
    />
  );
}
