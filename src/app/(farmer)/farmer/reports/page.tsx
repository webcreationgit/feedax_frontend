import type { Metadata } from "next";

import { loadFarmerFarms } from "@/features/farmer/feedback-data";
import { ReportsPanel } from "@/features/farmer/reports-panel";
import { requireRole } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = {
  title: "PDF reports · Farmer",
  robots: { index: false, follow: false },
};

export default async function FarmerReportsPage() {
  await requireRole("farmer", "/farmer/reports");
  const farms = await loadFarmerFarms();

  return <ReportsPanel farms={farms} />;
}
