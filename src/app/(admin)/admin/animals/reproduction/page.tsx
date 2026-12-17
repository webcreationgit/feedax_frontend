import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { ReproductionManagementView } from "@/features/admin/animals/reproduction-management-view";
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
} from "@/features/farmer/clinical";
import { hasAdminPermission } from "@/features/navigation/admin-navigation";
import { requireRole } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = {
  title: "Reproduction · Admin",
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

export default async function AdminReproductionPage({
  searchParams,
}: {
  searchParams: Promise<AdminSearchParams>;
}) {
  const user = await requireRole("admin", "/admin/animals/reproduction");
  if (!hasAdminPermission(user.roles, user.permissions, "animal.view")) {
    redirect("/forbidden");
  }

  const params = await searchParams;
  const initialTab = readParam(params.tab);
  const filters = {
    farmerCode: readParam(params.farmer_code),
    farmCode: readParam(params.farm_code),
    animalCode: readParam(params.animal_code),
    eventType: readEnumParam(params.event_type, eventTypes),
    pregnancyStatus: readParam(params.pregnancy_status),
    page: readPage(params.page),
  };

  const [
    reproResult,
    heatResult,
    aiResult,
    naturalResult,
    pregConfirmedResult,
    pregLossResult,
    calvingResult,
    pickerOptions,
  ] = await Promise.all([
    loadFarmerReproduction(filters),
    loadFarmerReproduction({ ...filters, eventType: "heat", page: 1 }),
    loadFarmerReproduction({ ...filters, eventType: "insemination", page: 1 }),
    loadFarmerReproduction({ ...filters, eventType: "natural_service", page: 1 }),
    loadFarmerReproduction({ ...filters, eventType: "pregnancy_confirmed", page: 1 }),
    loadFarmerReproduction({ ...filters, eventType: "pregnancy_loss", page: 1 }),
    loadCalvingOverview({
      farmerCode: filters.farmerCode,
      farmCode: filters.farmCode,
      animalCode: filters.animalCode,
      page: filters.page,
    }),
    loadLivestockPickerOptions(),
  ]);

  const breedingRecords = [
    ...(aiResult.status === "ok" ? aiResult.data.records : []),
    ...(naturalResult.status === "ok" ? naturalResult.data.records : []),
  ].sort((a, b) => (b.event_date ?? "").localeCompare(a.event_date ?? ""));

  const pregRows = [
    ...(pregConfirmedResult.status === "ok" ? pregConfirmedResult.data.records : []),
    ...(pregLossResult.status === "ok" ? pregLossResult.data.records : []),
  ].sort((a, b) => (b.event_date ?? "").localeCompare(a.event_date ?? ""));

  const pregnancyResult =
    pregConfirmedResult.status === "ok"
      ? {
          ...pregConfirmedResult,
          data: { ...pregConfirmedResult.data, records: pregRows },
        }
      : pregConfirmedResult;

  const query = compactQuery({
    farmer_code: filters.farmerCode,
    farm_code: filters.farmCode,
    animal_code: filters.animalCode,
    event_type: filters.eventType,
    pregnancy_status: filters.pregnancyStatus,
  });

  return (
    <ReproductionManagementView
      reproResult={reproResult}
      heatResult={heatResult}
      breedingRecords={breedingRecords}
      pregnancyResult={pregnancyResult}
      calvingResult={calvingResult}
      pickerOptions={pickerOptions}
      filters={filters}
      initialTab={initialTab}
      query={query}
    />
  );
}
