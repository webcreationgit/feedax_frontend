import type { Metadata } from "next";

import {
  loadFeedCategories,
  loadFeedProducts,
  loadMeasurementUnits,
} from "@/features/admin/feed/data";
import { readParam, type AdminSearchParams } from "@/features/admin/params";
import { loadLivestockPickerOptions } from "@/features/admin/picker-data";
import { loadFarmerResource } from "@/features/farmer/feedback-data";
import { FarmerFeedingAutomation } from "@/features/finance/farmer-feeding-automation";
import { requireRole } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = {
  title: "Feeding Records · Farmer",
  robots: { index: false, follow: false },
};

export default async function FarmerFeedRecordsPage({
  searchParams,
}: {
  searchParams: Promise<AdminSearchParams>;
}) {
  await requireRole("farmer", "/farmer/feed/records");
  const params = await searchParams;

  const [pickerOptions, units, categories, productsResult, overview] = await Promise.all([
    loadLivestockPickerOptions(),
    loadMeasurementUnits(),
    loadFeedCategories(),
    loadFeedProducts({ q: "", page: 1 }, 200),
    loadFarmerResource<{ country_code: string }>("/subscriptions/overview", { country_code: "NP" }),
  ]);

  return (
    <FarmerFeedingAutomation
      mode="records"
      farms={pickerOptions.farms}
      animals={pickerOptions.animals}
      products={productsResult.status === "ok" ? productsResult.rows : []}
      categories={categories}
      units={units}
      initialFarmCode={readParam(params.farm)}
      timeZone={overview.country_code === "IN" ? "Asia/Kolkata" : "Asia/Kathmandu"}
    />
  );
}
