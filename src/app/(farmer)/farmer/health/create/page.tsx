import type { Metadata } from "next";

import { loadVaccinationSchedules } from "@/features/admin/animals/data";
import {
  loadFeedCategories,
  loadFeedProducts,
  loadMeasurementUnits,
} from "@/features/admin/feed/data";
import { readParam, type AdminSearchParams } from "@/features/admin/params";
import { loadLivestockPickerOptions } from "@/features/admin/picker-data";
import {
  FarmerHealthCreateView,
  type HealthCreateMode,
} from "@/features/farmer/farmer-health-create-view";
import { requireRole } from "@/lib/auth/session";

export const instant = false;

export const metadata: Metadata = {
  title: "Add Animal Health Record · Farmer",
  robots: { index: false, follow: false },
};

export default async function FarmerHealthCreatePage({
  searchParams,
}: {
  searchParams: Promise<AdminSearchParams>;
}) {
  await requireRole("farmer", "/farmer/health/create");

  const params = await searchParams;
  const rawType = readParam(params.type) || readParam(params.kind);
  const initialMode: HealthCreateMode =
    rawType === "vaccination" || rawType === "vaccine"
      ? "vaccination"
      : rawType === "supplement"
        ? "supplement"
        : rawType === "deworming"
          ? "deworming"
          : "health";

  const [pickerOptions, schedules, productsRes, units, categories] = await Promise.all([
    loadLivestockPickerOptions(),
    loadVaccinationSchedules(),
    loadFeedProducts({ q: "", page: 1 }, 200),
    loadMeasurementUnits(),
    loadFeedCategories(),
  ]);

  const supplementProducts = (
    productsRes.status === "ok" ? productsRes.rows : []
  ).filter(
    (product) =>
      product.is_active !== false &&
      (product.product_type === "supplement" ||
        product.category?.kind === "supplement" ||
        product.category?.kind === "mineral"),
  );

  return (
    <FarmerHealthCreateView
      pickerOptions={pickerOptions}
      schedules={schedules}
      supplementProducts={supplementProducts}
      supplementCategories={categories}
      measurementUnits={units}
      initialMode={initialMode}
      initialFarmCode={readParam(params.farm, 30)}
      initialAnimalCode={
        readParam(params.animal, 30) || readParam(params.animal_code, 30)
      }
    />
  );
}
