import type { Metadata } from "next";

import {
  loadFeedCategories,
  loadFeedProducts,
  loadMeasurementUnits,
} from "@/features/admin/feed/data";
import { readParam, type AdminSearchParams } from "@/features/admin/params";
import { loadLivestockPickerOptions } from "@/features/admin/picker-data";
import { FarmerFeedingAutomation } from "@/features/finance/farmer-feeding-automation";
import { requireRole } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = {
  title: "Feeding Plans · Farmer",
  robots: { index: false, follow: false },
};

export default async function FarmerFeedPlansPage({
  searchParams,
}: {
  searchParams: Promise<AdminSearchParams>;
}) {
  await requireRole("farmer", "/farmer/feed/plans");
  const params = await searchParams;

  const [pickerOptions, units, categories, productsResult] = await Promise.all([
    loadLivestockPickerOptions(),
    loadMeasurementUnits(),
    loadFeedCategories(),
    loadFeedProducts({ q: "", page: 1 }, 100),
  ]);

  return (
    <FarmerFeedingAutomation
      mode="plans"
      farms={pickerOptions.farms}
      animals={pickerOptions.animals}
      products={productsResult.status === "ok" ? productsResult.rows : []}
      categories={categories}
      units={units}
      initialFarmCode={readParam(params.farm)}
    />
  );
}
