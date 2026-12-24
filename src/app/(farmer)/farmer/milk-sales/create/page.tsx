import type { Metadata } from "next";

import { MilkSaleForm, type MilkSaleFarmOption } from "@/features/farmer/milk-sale-form";
import { loadFarmerFarms, loadFarmerResource } from "@/features/farmer/feedback-data";
import type { FarmerDashboardData } from "@/features/farmer/dashboard-view";
import { requireRole } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = {
  title: "Record milk sale · Farmer",
  robots: { index: false, follow: false },
};

export default async function FarmerMilkSaleCreatePage() {
  await requireRole("farmer", "/farmer/milk-sales/create");
  const [farms, dashboard] = await Promise.all([
    loadFarmerFarms(),
    loadFarmerResource<FarmerDashboardData | null>("/farmer/dashboard", null),
  ]);
  return (
    <MilkSaleForm
      farms={farms as MilkSaleFarmOption[]}
      currencyCode={dashboard?.currency ?? dashboard?.farmer?.currency ?? "NPR"}
      backHref="/farmer/milk-sales"
    />
  );
}
