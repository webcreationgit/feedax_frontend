import type { Metadata } from "next";

import { readParam, type AdminSearchParams } from "@/features/admin/params";
import { loadLivestockPickerOptions } from "@/features/admin/picker-data";
import { FarmerFinanceWorkspace } from "@/features/finance/farmer-finance-workspace";
import { requireRole } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = {
  title: "Profit & Loss · Farmer",
  robots: { index: false, follow: false },
};

export default async function FarmerFinancePnlPage({
  searchParams,
}: {
  searchParams: Promise<AdminSearchParams>;
}) {
  await requireRole("farmer", "/farmer/finance/profit-loss");
  const params = await searchParams;
  const pickerOptions = await loadLivestockPickerOptions();

  return (
    <FarmerFinanceWorkspace
      farms={pickerOptions.farms}
      animals={pickerOptions.animals}
      initialFarmCode={readParam(params.farm)}
      initialTab="pnl"
      hideTabs
    />
  );
}
