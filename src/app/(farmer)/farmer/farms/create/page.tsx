import type { Metadata } from "next";

import { loadRegions } from "@/features/admin/farmers/data";
import { loadShedEnvironments } from "@/features/admin/feedback-data";
import { loadFarmerProfile } from "@/features/farmer/data";
import { FarmerFarmForm } from "@/features/farmer/farmer-farm-form";
import { requireRole } from "@/lib/auth/session";

export const instant = false;

export const metadata: Metadata = {
  title: "Add Farm · Farmer",
  robots: { index: false, follow: false },
};

export default async function FarmerFarmCreatePage() {
  await requireRole("farmer", "/farmer/farms/create");
  const [regions, shedEnvironments, farmerProfile] = await Promise.all([
    loadRegions(),
    loadShedEnvironments(),
    loadFarmerProfile(),
  ]);
  const primaryAddress =
    farmerProfile?.addresses?.find((a) => a.is_primary) ?? farmerProfile?.addresses?.[0] ?? null;

  return (
    <FarmerFarmForm
      mode="create"
      regions={regions}
      shedEnvironments={shedEnvironments}
      profileDefaults={
        farmerProfile
          ? {
              fullName: farmerProfile.full_name,
              mobile: farmerProfile.mobile,
              regionId: primaryAddress?.region?.id ?? null,
              wardNumber: primaryAddress?.ward_number ?? null,
              village: primaryAddress?.tole_or_village ?? null,
            }
          : undefined
      }
    />
  );
}
