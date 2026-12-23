import type { Metadata } from "next";
import { redirect } from "next/navigation";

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
  title: "Today's Feeding · Farmer",
  robots: { index: false, follow: false },
};

export default async function FarmerFeedPage({
  searchParams,
}: {
  searchParams: Promise<AdminSearchParams>;
}) {
  await requireRole("farmer", "/farmer/feed");
  const params = await searchParams;

  const rawTab = readParam(params.tab);
  if (rawTab === "add") {
    redirect("/farmer/feed/create");
  }
  if (rawTab === "plans") {
    redirect("/farmer/feed/plans");
  }
  if (rawTab === "records") {
    redirect("/farmer/feed/records");
  }
  if (rawTab === "purchases") {
    redirect("/farmer/feed/purchases");
  }

  const [pickerOptions, units, categories, productsResult] = await Promise.all([
    loadLivestockPickerOptions(),
    loadMeasurementUnits(),
    loadFeedCategories(),
    loadFeedProducts({ q: "", page: 1 }, 100),
  ]);

  return (
    <FarmerFeedingAutomation
      mode="today"
      farms={pickerOptions.farms}
      animals={pickerOptions.animals}
      products={productsResult.status === "ok" ? productsResult.rows : []}
      categories={categories}
      units={units}
      initialFarmCode={readParam(params.farm)}
    />
  );
}
