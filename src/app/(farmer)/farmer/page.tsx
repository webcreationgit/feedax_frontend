import type { Metadata } from "next";

import {
  FarmerDashboardView,
  type FarmerDashboardData,
} from "@/features/farmer/dashboard-view";
import { loadFarmerResource } from "@/features/farmer/feedback-data";
import { requireRole } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = {
  title: "Farmer dashboard",
  robots: { index: false, follow: false },
};

export default async function FarmerHomePage() {
  await requireRole("farmer", "/farmer");
  const data = await loadFarmerResource<FarmerDashboardData | null>("/farmer/dashboard", null);

  return <FarmerDashboardView data={data} />;
}
