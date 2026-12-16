import { notFound, redirect } from "next/navigation";

import { AnimalDetailsView } from "@/features/admin/animals/animal-details-view";
import {
  loadAnimalCalvingRecords,
  loadAnimalDetail,
  loadAnimalHealthRecords,
  loadAnimalOwnershipHistory,
  loadAnimalProfileSummary,
  loadAnimalReproductiveRecords,
  loadAnimalStatusHistory,
  loadAnimalVaccinations,
  loadVaccinationSchedules,
} from "@/features/admin/animals/data";
import { loadAdminFarms, loadAdminStaff, loadAdminUsers } from "@/features/admin/data";
import {
  loadFarmerAnimals,
  loadFarmerAssignments,
  loadFarmerDetail,
  loadFarmerFarms,
  loadFarmerMembershipHistory,
  loadRegions,
} from "@/features/admin/farmers/data";
import { FarmerDetailsView } from "@/features/admin/farmers/farmer-details-view";
import {
  loadFarmAccessList,
  loadFarmAnimalGroups,
  loadFarmAnimals,
  loadFarmAnimalSummary,
  loadFarmDetail,
  loadFarmFeedSummary,
  loadFarmMilkSummary,
} from "@/features/admin/farms/data";
import { FarmDetailsView } from "@/features/admin/farms/farm-details-view";
import {
  loadFeedBrands,
  loadFeedCategories,
  loadFeedOverview,
  loadFeedProducts,
  loadMeasurementUnits,
} from "@/features/admin/feed/data";
import { FeedManagementView } from "@/features/admin/feed/feed-view";
import {
  loadFarmAnimalMilkRecords,
  loadFarmMilkAnimalComparison,
  loadFarmMilkOverview,
  loadFarmMilkRecords,
  loadFarmMilkSessions,
  loadMilkOverview,
} from "@/features/admin/milk/data";
import { MilkManagementView } from "@/features/admin/milk/milk-view";
import {
  compactQuery,
  readEnumParam,
  readPage,
  readParam,
  type AdminSearchParams,
} from "@/features/admin/params";
import { loadLivestockPickerOptions } from "@/features/admin/picker-data";
import { loadDisplaySettings } from "@/features/admin/settings/data";
import { hasPermission } from "@/lib/auth/permissions";
import { getSession } from "@/lib/auth/session";

const milkGranularities = ["daily", "weekly", "15_day", "monthly"] as const;
const milkSessions = ["morning", "evening", "other"] as const;
const milkStatuses = ["recorded", "zero", "not_milked", "dry", "sick"] as const;

/** Shared Milk workspace loader + view usable across admin, staff, and farmer shells. */
export async function SharedMilkWorkspace({
  params,
  basePath,
  autoSelectFirstFarm = false,
}: {
  params: AdminSearchParams;
  basePath: string;
  autoSelectFirstFarm?: boolean;
}) {
  const [pickerOptions, displaySettings, session] = await Promise.all([
    loadLivestockPickerOptions(),
    loadDisplaySettings(),
    getSession(),
  ]);
  // Recording is a write; viewers without it keep the read-only workspace.
  const canWrite =
    session.status === "authenticated" &&
    hasPermission(session.user.roles, session.user.permissions, "milk.create");
  const farmerCode = readParam(params.farmer);
  const requestedFarm = readParam(params.farm);
  const farmCode =
    requestedFarm ||
    (autoSelectFirstFarm ? pickerOptions.farms[0]?.farm_code ?? "" : "");
  const granularity =
    readEnumParam(params.granularity, milkGranularities) ||
    displaySettings?.milk_default_reporting_period ||
    "daily";
  const initialTab = readParam(params.tab);
  const page = readPage(params.page);
  const filters = {
    farmerCode,
    farmCode,
    from: readParam(params.from, 10),
    to: readParam(params.to, 10),
    session: readEnumParam(params.session, milkSessions),
    status: readEnumParam(params.status, milkStatuses),
    animalCode: readParam(params.animal),
  };

  const [
    milkOverview,
    recordsResult,
    animalRecordsResult,
    summary,
    sessionRows,
    animalComparison,
  ] = await Promise.all([
    loadMilkOverview(filters),
    farmCode ? loadFarmMilkRecords(farmCode, page, filters) : Promise.resolve(null),
    farmCode
      ? loadFarmAnimalMilkRecords(farmCode, page, filters)
      : Promise.resolve(null),
    farmCode ? loadFarmMilkOverview(farmCode, granularity, filters) : Promise.resolve(null),
    farmCode ? loadFarmMilkSessions(farmCode, filters) : Promise.resolve([]),
    farmCode ? loadFarmMilkAnimalComparison(farmCode, filters) : Promise.resolve([]),
  ]);

  return (
    <MilkManagementView
      pickerOptions={pickerOptions}
      milkOverview={milkOverview}
      selectedFarmerCode={farmerCode}
      selectedFarmCode={farmCode}
      initialTab={initialTab}
      granularity={granularity}
      filters={filters}
      recordsResult={recordsResult}
      animalRecordsResult={animalRecordsResult}
      summary={summary}
      sessionRows={sessionRows}
      animalComparison={animalComparison}
      basePath={basePath}
      displaySettings={displaySettings}
      canWrite={canWrite}
    />
  );
}

/** Shared Feed workspace loader + view usable across admin, staff, and farmer shells. */
export async function SharedFeedWorkspace({
  params,
  basePath,
  allowCatalogManage,
  autoSelectFirstFarm = false,
}: {
  params: AdminSearchParams;
  basePath: string;
  allowCatalogManage: boolean;
  autoSelectFirstFarm?: boolean;
}) {
  const selectedFarmerCode = readParam(params.farmer);
  const requestedFarm = readParam(params.farm);
  const selectedAnimalCode = readParam(params.animal);
  const ongoing = readParam(params.ongoing);
  const initialTab = readParam(params.tab);

  if (initialTab === "add") {
    const createParams = new URLSearchParams();
    if (selectedFarmerCode) createParams.set("farmer", selectedFarmerCode);
    if (requestedFarm) createParams.set("farm", requestedFarm);
    if (selectedAnimalCode) createParams.set("animal", selectedAnimalCode);
    const qs = createParams.toString();
    redirect(qs ? `${basePath}/create?${qs}` : `${basePath}/create`);
  }

  const [pickerOptions, session] = await Promise.all([
    loadLivestockPickerOptions(),
    getSession(),
  ]);
  // Recording and correcting feed is a write; viewers keep the read-only view.
  const canWrite =
    session.status === "authenticated" &&
    hasPermission(session.user.roles, session.user.permissions, "feed.create");
  const selectedFarmCode =
    requestedFarm ||
    (autoSelectFirstFarm ? pickerOptions.farms[0]?.farm_code ?? "" : "");

  const filters = {
    q: readParam(params.q),
    farmerCode: selectedFarmerCode,
    farmCode: selectedFarmCode,
    animalCode: selectedAnimalCode,
    ongoing,
    page: readPage(params.page),
  };

  const [
    productsResult,
    categories,
    brands,
    units,
    overview,
    farmGroups,
    displaySettings,
  ] = await Promise.all([
    loadFeedProducts({ q: "", page: 1 }, 100),
    loadFeedCategories(),
    loadFeedBrands(),
    loadMeasurementUnits(),
    loadFeedOverview(filters),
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
      filters={filters}
      query={compactQuery({
        q: filters.q,
        farmer: selectedFarmerCode,
        farm: selectedFarmCode,
        animal: selectedAnimalCode,
        ongoing,
      })}
      basePath={basePath}
      allowCatalogManage={allowCatalogManage}
      displaySettings={displaySettings}
      canWrite={canWrite}
    />
  );
}

/** Shared Farmer detail loader + view reusable across admin and staff shells. */
export async function SharedFarmerDetailView({
  code,
  routes,
  canEdit,
  canAssignStaff = false,
}: {
  code: string;
  routes: { farmers: string; farms: string; animals: string };
  canEdit: boolean;
  canAssignStaff?: boolean;
}) {
  const [farmer, membershipHistory, assignments, farms, animals, regions, staffResult] =
    await Promise.all([
      loadFarmerDetail(code),
      loadFarmerMembershipHistory(code),
      loadFarmerAssignments(code),
      loadFarmerFarms(code),
      loadFarmerAnimals(code),
      loadRegions(),
      canAssignStaff
        ? loadAdminStaff({ q: "", employmentStatus: "active", page: 1 })
        : Promise.resolve(null),
    ]);

  if (!farmer) notFound();

  return (
    <FarmerDetailsView
      farmer={farmer}
      membershipHistory={membershipHistory}
      assignments={assignments}
      farms={farms}
      animals={animals}
      regions={regions}
      staffOptions={staffResult?.status === "ok" ? staffResult.rows : []}
      routes={routes}
      canEdit={canEdit}
    />
  );
}

/** Shared Farm detail loader + view reusable across admin, staff, and farmer shells. */
export async function SharedFarmDetailView({
  code,
  routes,
  canEdit,
  canLoadUsers = false,
}: {
  code: string;
  routes: {
    farms: string;
    farmers: string | null;
    animals: string;
    milk: string;
    feed: string;
  };
  canEdit: boolean;
  canLoadUsers?: boolean;
}) {
  const [farm, animals, animalSummary, milkSummary, feedSummary, accessList, usersResult] =
    await Promise.all([
      loadFarmDetail(code),
      loadFarmAnimals(code),
      loadFarmAnimalSummary(code),
      loadFarmMilkSummary(code),
      loadFarmFeedSummary(code),
      loadFarmAccessList(code),
      canLoadUsers
        ? loadAdminUsers({ q: "", status: "active", role: "", page: 1 })
        : Promise.resolve(null),
    ]);

  if (!farm) notFound();

  return (
    <FarmDetailsView
      farm={farm}
      animals={animals}
      animalSummary={animalSummary}
      milkSummary={milkSummary}
      feedSummary={feedSummary}
      accessList={accessList}
      userOptions={usersResult?.status === "ok" ? usersResult.rows : []}
      routes={routes}
      canEdit={canEdit}
    />
  );
}

/** Shared Animal detail loader + view reusable across admin, staff, and farmer shells. */
export async function SharedAnimalDetailView({
  code,
  routes,
  canEdit,
}: {
  code: string;
  routes: { animals: string; farms: string };
  canEdit: boolean;
}) {
  const [
    animal,
    profileSummary,
    healthRecords,
    vaccinations,
    reproductiveRecords,
    calvingRecords,
    statusHistory,
    ownershipHistory,
    vaccinationSchedules,
    farmsResult,
  ] = await Promise.all([
    loadAnimalDetail(code),
    loadAnimalProfileSummary(code),
    loadAnimalHealthRecords(code),
    loadAnimalVaccinations(code),
    loadAnimalReproductiveRecords(code),
    loadAnimalCalvingRecords(code),
    loadAnimalStatusHistory(code),
    loadAnimalOwnershipHistory(code),
    loadVaccinationSchedules(),
    loadAdminFarms({ q: "", farmStatus: "active", farmType: "", page: 1 }),
  ]);

  if (!animal) notFound();

  const farmAnimals = animal.farm?.farm_code
    ? await loadFarmAnimals(animal.farm.farm_code)
    : [];

  return (
    <AnimalDetailsView
      animal={animal}
      profileSummary={profileSummary}
      healthRecords={healthRecords}
      vaccinations={vaccinations}
      vaccinationSchedules={vaccinationSchedules}
      reproductiveRecords={reproductiveRecords}
      calvingRecords={calvingRecords}
      statusHistory={statusHistory}
      ownershipHistory={ownershipHistory}
      farmAnimals={farmAnimals}
      farms={farmsResult.status === "ok" ? farmsResult.rows : []}
      routes={routes}
      canEdit={canEdit}
    />
  );
}
