import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { loadFarmAnimalGroups } from "@/features/admin/farms/data";
import {
  loadFeedBrands,
  loadFeedCategories,
  loadFeedOverview,
  loadFeedProducts,
  loadMeasurementUnits,
} from "@/features/admin/feed/data";
import { FeedManagementView } from "@/features/admin/feed/feed-view";
import {
  compactQuery,
  readPage,
  readParam,
  type AdminSearchParams,
} from "@/features/admin/params";
import { loadLivestockPickerOptions } from "@/features/admin/picker-data";
import { loadDisplaySettings } from "@/features/admin/settings/data";
import { hasAdminPermission } from "@/features/navigation/admin-navigation";
import { requireRole } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = {
  title: "Feed Management · Admin",
  robots: { index: false, follow: false },
};

export default async function AdminFeedPage({
  searchParams,
}: {
  searchParams: Promise<AdminSearchParams>;
}) {
  const user = await requireRole("admin", "/admin/feed");
  if (!hasAdminPermission(user.roles, user.permissions, "feed.view")) {
    redirect("/forbidden");
  }

  const params = await searchParams;
  const selectedFarmerCode = readParam(params.farmer);
  const selectedFarmCode = readParam(params.farm);
  const selectedAnimalCode = readParam(params.animal);
  const categoryGroup = readParam(params.category);
  const ongoing = readParam(params.ongoing);
  const initialTab = readParam(params.tab);

  if (initialTab === "add") {
    const createParams = new URLSearchParams();
    if (selectedFarmerCode) createParams.set("farmer", selectedFarmerCode);
    if (selectedFarmCode) createParams.set("farm", selectedFarmCode);
    if (selectedAnimalCode) createParams.set("animal", selectedAnimalCode);
    if (categoryGroup) createParams.set("category", categoryGroup);
    const qs = createParams.toString();
    redirect(qs ? `/admin/feed/create?${qs}` : "/admin/feed/create");
  }
  const filters = {
    q: readParam(params.q),
    farmerCode: selectedFarmerCode,
    farmCode: selectedFarmCode,
    animalCode: selectedAnimalCode,
    categoryGroup,
    ongoing,
    page: readPage(params.page),
  };

  const [
    productsResult,
    categories,
    brands,
    units,
    overview,
    pickerOptions,
    farmGroups,
    displaySettings,
  ] = await Promise.all([
    loadFeedProducts({ q: "", page: 1 }, 100),
    loadFeedCategories(),
    loadFeedBrands(),
    loadMeasurementUnits(),
    loadFeedOverview(filters),
    loadLivestockPickerOptions(),
    selectedFarmCode ? loadFarmAnimalGroups(selectedFarmCode) : Promise.resolve([]),
    loadDisplaySettings(),
  ]);

  return (
    <FeedManagementView
      productsResult={productsResult}
      categories={categories}
      brands={brands}
      units={units}
      pickerOptions={pickerOptions}
      farmGroups={farmGroups}
      selectedFarmerCode={selectedFarmerCode}
      selectedFarmCode={selectedFarmCode}
      selectedAnimalCode={selectedAnimalCode}
      ongoingFilter={ongoing}
      initialTab={initialTab}
      overviewSummary={overview.summary}
      recordsResult={overview.records}
      healthSupplements={overview.healthSupplements}
      filters={filters}
      displaySettings={displaySettings}
      query={compactQuery({
        q: filters.q,
        farmer: selectedFarmerCode,
        farm: selectedFarmCode,
        animal: selectedAnimalCode,
        category: categoryGroup,
        ongoing,
      })}
    />
  );
}
