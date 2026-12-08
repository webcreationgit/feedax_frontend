import type { Metadata } from "next";
import { redirect } from "next/navigation";

import {
  loadBenefits,
  loadFarmerRecognitions,
  loadLoyaltyLevels,
} from "@/features/admin/loyalty/data";
import { LoyaltyManagementView } from "@/features/admin/loyalty/loyalty-view";
import { readParam, type AdminSearchParams } from "@/features/admin/params";
import { hasAdminPermission } from "@/features/navigation/admin-navigation";
import { requireRole } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = {
  title: "Loyalty & Recognition · Admin",
  robots: { index: false, follow: false },
};

export default async function AdminLoyaltyPage({
  searchParams,
}: {
  searchParams: Promise<AdminSearchParams>;
}) {
  const user = await requireRole("admin", "/admin/loyalty");
  if (!hasAdminPermission(user.roles, user.permissions, "loyalty.view")) {
    redirect("/forbidden");
  }

  const params = await searchParams;
  const farmerCode = readParam(params.farmer);
  const requestedTab = readParam(params.tab, 20);
  const initialTab =
    requestedTab === "recognition" || requestedTab === "benefits"
      ? requestedTab
      : "levels";
  const canManage =
    hasAdminPermission(user.roles, user.permissions, "loyalty.manage") ||
    hasAdminPermission(user.roles, user.permissions, "recognition.manage");

  const [levels, benefits, recognitions] = await Promise.all([
    loadLoyaltyLevels(),
    loadBenefits(),
    loadFarmerRecognitions(farmerCode),
  ]);

  return (
    <LoyaltyManagementView
      levels={levels}
      benefits={benefits}
      recognitions={recognitions}
      selectedFarmerCode={farmerCode}
      initialTab={initialTab}
      canManage={canManage}
    />
  );
}
