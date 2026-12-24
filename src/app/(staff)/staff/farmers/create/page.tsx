import type { Metadata } from "next";

import { loadRegions } from "@/features/admin/farmers/data";
import { FarmerForm } from "@/features/admin/farmers/farmer-form";
import { requirePermission } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = {
  title: "Register Farmer · Staff",
  robots: { index: false, follow: false },
};

export default async function StaffFarmerCreatePage() {
  await requirePermission("staff", "/staff/farmers/create", "farmer.create");
  const regions = await loadRegions();
  return <FarmerForm mode="create" regions={regions} listPath="/staff/farmers" />;
}
