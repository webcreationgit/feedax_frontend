import type { Metadata } from "next";
import { notFound } from "next/navigation";

import {
  loadFarmerAnimals,
  loadFarmerDetail,
  loadFarmerFarms,
} from "@/features/admin/farmers/data";
import { loadConsentDecisions } from "@/features/farmer/consent/data";
import { loadFarmerProfile } from "@/features/farmer/data";
import { FarmerProfileView } from "@/features/farmer/farmer-profile-view";
import { requireRole } from "@/lib/auth/session";

export const instant = false;

export const metadata: Metadata = {
  title: "My Profile · Farmer",
  robots: { index: false, follow: false },
};

export default async function FarmerProfilePage() {
  const user = await requireRole("farmer", "/farmer/profile");

  // The session already carries the farmer code — skip the extra /farmers
  // lookup when it is present so the page saves one backend round trip.
  const farmerCode =
    user.farmerCode ?? (await loadFarmerProfile())?.farmer_code;
  if (!farmerCode) notFound();

  const [farmer, farms, animals, consents] = await Promise.all([
    loadFarmerDetail(farmerCode),
    loadFarmerFarms(farmerCode),
    loadFarmerAnimals(farmerCode),
    // The farmer's own decisions, so they can be reviewed and withdrawn here.
    loadConsentDecisions(user.farmerCode),
  ]);
  if (!farmer) notFound();

  return (
    <FarmerProfileView
      farmer={farmer}
      farms={farms}
      animals={animals}
      consentDecisions={consents}
    />
  );
}
