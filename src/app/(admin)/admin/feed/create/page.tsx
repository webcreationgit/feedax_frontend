import type { Metadata } from "next";
import { redirect } from "next/navigation";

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
import { hasAdminPermission } from "@/features/navigation/admin-navigation";
import { requireRole } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = {
  title: "Add Feeding Record · Admin",
  robots: { index: false, follow: false },
};

export default async function AdminFeedCreatePage({
  searchParams,
}: {
  searchParams: Promise<AdminSearchParams>;
}) {
  const user = await requireRole("admin", "/admin/feed/create");
  if (!hasAdminPermission(user.roles, user.permissions, "feed.create")) {
    redirect("/forbidden");
  }

  const params = await searchParams;
  const initialFarmCode = readParam(params.farm);
  const rawCategory = readParam(params.category);
  const initialCategory: FeedCategoryGroup =
    rawCategory === "supplement" || rawCategory === "forage" ? rawCategory : "feed";

  const [pickerOptions, productsRes, categories, units, displaySettings, initialGroups] =
    await Promise.all([
      loadLivestockPickerOptions(),
      loadFeedProducts({ q: "", page: 1 }, 200),
      loadFeedCategories(),
      loadMeasurementUnits(),
      loadDisplaySettings(),
      initialFarmCode ? loadFarmAnimalGroups(initialFarmCode) : Promise.resolve([]),
    ]);

  const farmGroupsMap: Record<string, AdminAnimalGroup[]> = initialFarmCode
    ? { [initialFarmCode]: initialGroups }
    : {};

  return (
    <FeedRecordForm
      mode="admin"
      backHref="/admin/feed"
      pickerOptions={pickerOptions}
      farmGroupsMap={farmGroupsMap}
      feedProducts={productsRes.status === "ok" ? productsRes.rows : []}
      feedCategories={categories}
      measurementUnits={units}
      displaySettings={displaySettings}
      initialFarmerCode={readParam(params.farmer)}
      initialFarmCode={initialFarmCode}
      initialAnimalCode={readParam(params.animal)}
      initialCategoryGroup={initialCategory}
    />
  );
}
