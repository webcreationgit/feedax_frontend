import type { Metadata } from "next";

import {
  loadFarmAnimalMilkRecords,
  loadFarmMilkRecords,
} from "@/features/admin/milk/data";
import {
  readEnumParam,
  readPage,
  readParam,
  type AdminSearchParams,
} from "@/features/admin/params";
import { loadLivestockPickerOptions } from "@/features/admin/picker-data";
import { loadDisplaySettings } from "@/features/admin/settings/data";
import { FarmerMilkView } from "@/features/farmer/farmer-milk-view";
import { requireRole } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = {
  title: "Milk Production · Farmer",
  robots: { index: false, follow: false },
};

const milkSessions = ["morning", "evening", "other"] as const;
const milkStatuses = ["recorded", "zero", "not_milked", "dry", "sick"] as const;

export default async function FarmerMilkPage({
  searchParams,
}: {
  searchParams: Promise<AdminSearchParams>;
}) {
  await requireRole("farmer", "/farmer/milk");
  const params = await searchParams;

  const [pickerOptions, displaySettings] = await Promise.all([
    loadLivestockPickerOptions(),
    loadDisplaySettings(),
  ]);

  const requestedFarm = readParam(params.farm);
  const selectedFarmCode = requestedFarm || pickerOptions.farms[0]?.farm_code || "";
  const initialAnimalCode = readParam(params.animal);

  const filters = {
    from: readParam(params.from),
    to: readParam(params.to),
    session: readEnumParam(params.session, milkSessions),
    status: readEnumParam(params.status, milkStatuses),
    animalCode: initialAnimalCode,
    farmCode: requestedFarm,
  };
  const page = readPage(params.page);

  // "All farms" loads each authorised farm; a farmer normally has only a few.
  const recordFarmCodes = requestedFarm
    ? [requestedFarm]
    : pickerOptions.farms.map((farm) => farm.farm_code);
  const [farmRecordResults, animalRecordResults] = await Promise.all([
    Promise.all(
      recordFarmCodes.map((farmCode) => loadFarmMilkRecords(farmCode, page, filters)),
    ),
    Promise.all(
      recordFarmCodes.map((farmCode) =>
        loadFarmAnimalMilkRecords(farmCode, page, filters),
      ),
    ),
  ]);
  const farmRecords = farmRecordResults.flatMap((result) =>
    result.status === "ok" ? result.rows : [],
  );
  const animalRecords = animalRecordResults.flatMap((result) =>
    result.status === "ok" ? result.rows : [],
  );

  return (
    <FarmerMilkView
      pickerOptions={pickerOptions}
      selectedFarmCode={selectedFarmCode}
      initialAnimalCode={initialAnimalCode}
      initialTab={readParam(params.tab)}
      filters={filters}
      farmRecords={farmRecords}
      animalRecords={animalRecords}
      displaySettings={displaySettings}
    />
  );
}
