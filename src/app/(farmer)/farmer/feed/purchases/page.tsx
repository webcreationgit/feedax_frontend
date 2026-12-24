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
  title: "Feed Purchases · Farmer",
  robots: { index: false, follow: false },
};

export default async function FarmerFeedPurchasesPage({
  searchParams,
}: {
  searchParams: Promise<AdminSearchParams>;
}) {
  await requireRole("farmer", "/farmer/feed/purchases");
  const params = await searchParams;

  const [pickerOptions, units, categories, productsResult] = await Promise.all([
    loadLivestockPickerOptions(),
    loadMeasurementUnits(),
    loadFeedCategories(),
    loadFeedProducts({ q: "", page: 1 }, 200),
  ]);

  return (
    <FarmerFeedingAutomation
      mode="purchases"
      farms={pickerOptions.farms}
      animals={pickerOptions.animals}
      products={productsResult.status === "ok" ? productsResult.rows : []}
      categories={categories}
      units={units}
      initialFarmCode={readParam(params.farm)}
      initialPurchaseOpen={readParam(params.add) === "1"}
    />
  );
}
