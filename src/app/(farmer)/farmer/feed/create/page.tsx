import type { Metadata } from "next";

import type { AdminAnimalGroup } from "@/features/admin/animals/types";
import { loadFarmAnimalGroups } from "@/features/admin/farms/data";
import {
  loadFeedCategories,
  loadFeedProducts,
  loadMeasurementUnits,
} from "@/features/admin/feed/data";
import { readParam, type AdminSearchParams } from "@/features/admin/params";
import { loadLivestockPickerOptions } from "@/features/admin/picker-data";
import { loadDisplaySettings } from "@/features/admin/settings/data";
import {
  FeedRecordForm,
  type FeedCategoryGroup,
} from "@/features/farmer/feed-record-form";
import { requireRole } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = {
  title: "Add Feeding Record · Farmer",
  robots: { index: false, follow: false },
};

export default async function FarmerFeedCreatePage({
  searchParams,
}: {
  searchParams: Promise<AdminSearchParams>;
}) {
  await requireRole("farmer", "/farmer/feed/create");
  const params = await searchParams;
  const rawCategory = readParam(params.category);
  const initialCategory: FeedCategoryGroup =
    rawCategory === "supplement" || rawCategory === "forage" ? rawCategory : "feed";

  const [pickerOptions, productsRes, categories, units, displaySettings] =
    await Promise.all([
      loadLivestockPickerOptions(),
      loadFeedProducts({ q: "", page: 1 }, 200),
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

  return (
    <FeedRecordForm
      mode="farmer"
      backHref="/farmer/feed/records"
      pickerOptions={pickerOptions}
      farmGroupsMap={Object.fromEntries(groupEntries)}
      feedProducts={productsRes.status === "ok" ? productsRes.rows : []}
      feedCategories={categories}
      measurementUnits={units}
      displaySettings={displaySettings}
      initialFarmCode={readParam(params.farm)}
      initialAnimalCode={readParam(params.animal)}
      initialCategoryGroup={initialCategory}
    />
  );
}
