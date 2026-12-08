import type { Metadata } from "next";
import { redirect } from "next/navigation";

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
  readEnumParam,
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
  title: "Milk Production · Admin",
  robots: { index: false, follow: false },
};

const granularities = ["daily", "weekly", "15_day", "monthly"] as const;
const sessions = ["morning", "evening", "other"] as const;
const entryStatuses = ["recorded", "zero", "not_milked", "dry", "sick"] as const;

export default async function AdminMilkPage({
  searchParams,
}: {
  searchParams: Promise<AdminSearchParams>;
}) {
  const user = await requireRole("admin", "/admin/milk");
  if (!hasAdminPermission(user.roles, user.permissions, "milk.view")) {
    redirect("/forbidden");
  }

  const [params, displaySettings] = await Promise.all([
    searchParams,
    loadDisplaySettings(),
  ]);
  const farmerCode = readParam(params.farmer);
  const farmCode = readParam(params.farm);
  const granularity =
    readEnumParam(params.granularity, granularities) ||
    displaySettings?.milk_default_reporting_period ||
    "daily";
  const initialTab = readParam(params.tab);
  const page = readPage(params.page);
  const filters = {
    farmerCode,
    farmCode,
    from: readParam(params.from, 10),
    to: readParam(params.to, 10),
    session: readEnumParam(params.session, sessions),
    status: readEnumParam(params.status, entryStatuses),
    animalCode: readParam(params.animal),
  };

  const [
    pickerOptions,
    milkOverview,
    recordsResult,
    animalRecordsResult,
    summary,
    sessionRows,
    animalComparison,
  ] = await Promise.all([
    loadLivestockPickerOptions(),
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
      displaySettings={displaySettings}
    />
  );
}
