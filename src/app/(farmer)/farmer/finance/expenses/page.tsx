import type { Metadata } from "next";

import { readParam, type AdminSearchParams } from "@/features/admin/params";
import { loadLivestockPickerOptions } from "@/features/admin/picker-data";
import { FarmerFinanceWorkspace } from "@/features/finance/farmer-finance-workspace";
import { requireRole } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = {
  title: "Farm Expenses · Farmer",
  robots: { index: false, follow: false },
};

export default async function FarmerFinanceExpensesPage({
  searchParams,
}: {
  searchParams: Promise<AdminSearchParams>;
}) {
  await requireRole("farmer", "/farmer/finance/expenses");
  const params = await searchParams;
  const pickerOptions = await loadLivestockPickerOptions();

  return (
    <FarmerFinanceWorkspace
      farms={pickerOptions.farms}
      animals={pickerOptions.animals}
      initialFarmCode={readParam(params.farm)}
      initialTab="expenses"
      hideTabs
      openAddOnLoad={readParam(params.add) === "1"}
    />
  );
}
