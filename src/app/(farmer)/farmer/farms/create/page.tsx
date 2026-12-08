import type { Metadata } from "next";

import { loadRegions } from "@/features/admin/farmers/data";
import { FarmerFarmForm } from "@/features/farmer/farmer-farm-form";
import { requireRole } from "@/lib/auth/session";

export const instant = false;

export const metadata: Metadata = {
  title: "Add Farm · Farmer",
  robots: { index: false, follow: false },
};

export default async function FarmerFarmCreatePage() {
  await requireRole("farmer", "/farmer/farms/create");
  const regions = await loadRegions();

  return <FarmerFarmForm mode="create" regions={regions} />;
}
