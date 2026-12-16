import type { Metadata } from "next";

import { MilkSaleForm, type MilkSaleFarmOption } from "@/features/farmer/milk-sale-form";
import { loadFarmerFarms } from "@/features/farmer/feedback-data";
import { requireRole } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = {
  title: "Record milk sale · Farmer",
  robots: { index: false, follow: false },
};

export default async function FarmerMilkSaleCreatePage() {
  await requireRole("farmer", "/farmer/milk-sales/create");
  const farms = await loadFarmerFarms();
  return (
    <MilkSaleForm
      farms={farms as MilkSaleFarmOption[]}
      backHref="/farmer/milk-sales"
    />
  );
}
