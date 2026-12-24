import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { loadVaccinationSchedules } from "@/features/admin/animals/data";
import { loadFeedProducts, loadMeasurementUnits } from "@/features/admin/feed/data";
import { HealthManagementView } from "@/features/admin/animals/health-management-view";
import {
  compactQuery,
  readEnumParam,
  readPage,
  readParam,
  type AdminSearchParams,
} from "@/features/admin/params";
import { loadLivestockPickerOptions } from "@/features/admin/picker-data";
import {
  loadDewormingOverview,
  loadFarmerHealth,
  loadVaccinationOverview,
} from "@/features/farmer/clinical";
import { hasAdminPermission } from "@/features/navigation/admin-navigation";
import { requireRole } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = {
  title: "Animal Health · Admin",
  robots: { index: false, follow: false },
};

const healthCategories = [
  "illness",
  "injury",
  "checkup",
  "treatment",
  "deworming",
  "other",
] as const;

export default async function AdminAnimalHealthPage({
  searchParams,
}: {
  searchParams: Promise<AdminSearchParams>;
}) {
  const user = await requireRole("admin", "/admin/animals/health");
  if (!hasAdminPermission(user.roles, user.permissions, "animal.view")) {
    redirect("/forbidden");
  }

  const params = await searchParams;
  const vaxStatus = readParam(params.vax_status);
  const initialTab = readParam(params.tab);
  const filters = {
    farmerCode: readParam(params.farmer_code),
    farmCode: readParam(params.farm_code),
    animalCode: readParam(params.animal_code),
    category: readEnumParam(params.health_category, healthCategories),
    healthStatus: readParam(params.health_status),
    page: readPage(params.page),
  };

  const [
    healthResult,
    vaccinationsResult,
    dewormingsResult,
    overdueRes,
    upcomingRes,
    vaccinationSchedules,
    pickerOptions,
    supplementProductsRes,
    measurementUnits,
  ] = await Promise.all([
    loadFarmerHealth(filters),
    loadVaccinationOverview({
      status: vaxStatus,
      farmerCode: filters.farmerCode,
      farmCode: filters.farmCode,
      animalCode: filters.animalCode,
      page: filters.page,
    }),
    loadDewormingOverview({
      farmerCode: filters.farmerCode,
      farmCode: filters.farmCode,
      animalCode: filters.animalCode,
      page: filters.page,
    }),
    loadVaccinationOverview({ status: "overdue", page: 1 }),
    loadVaccinationOverview({ status: "upcoming", page: 1 }),
    loadVaccinationSchedules(),
    loadLivestockPickerOptions(),
    loadFeedProducts({ q: "", page: 1 }, 200),
    loadMeasurementUnits(),
  ]);

  const supplementProducts = supplementProductsRes.status === "ok"
    ? supplementProductsRes.rows.filter(
        (p) =>
          p.is_active &&
          (p.product_type === "supplement" ||
            p.category?.kind === "supplement" ||
            p.category?.kind === "mineral"),
      )
    : [];

  const query = compactQuery({
    farmer_code: filters.farmerCode,
    farm_code: filters.farmCode,
    animal_code: filters.animalCode,
    health_category: filters.category,
    health_status: filters.healthStatus,
  });

  return (
    <HealthManagementView
      healthResult={healthResult}
      vaccinationsResult={vaccinationsResult}
      dewormingsResult={dewormingsResult}
      overdueVaccinations={overdueRes.status === "ok" ? overdueRes.rows : []}
      upcomingVaccinations={upcomingRes.status === "ok" ? upcomingRes.rows : []}
      vaccinationSchedules={vaccinationSchedules}
      pickerOptions={pickerOptions}
      supplementProducts={supplementProducts}
      measurementUnits={measurementUnits}
      filters={filters}
      vaxStatusFilter={vaxStatus}
      initialTab={initialTab}
      query={query}
    />
  );
}
