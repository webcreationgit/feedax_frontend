import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { loadAdminFarmers } from "@/features/admin/data";
import { loadRegions } from "@/features/admin/farmers/data";
import { loadShedEnvironments } from "@/features/admin/feedback-data";
import { FarmForm } from "@/features/admin/farms/farm-form";
import { readParam, type AdminSearchParams } from "@/features/admin/params";
import { hasAdminPermission } from "@/features/navigation/admin-navigation";
import { requireRole } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = {
  title: "Register Farm · Admin",
  robots: { index: false, follow: false },
};

export default async function AdminFarmCreatePage({
  searchParams,
}: {
  searchParams: Promise<AdminSearchParams>;
}) {
  const user = await requireRole("admin", "/admin/farms/create");
  if (!hasAdminPermission(user.roles, user.permissions, "farm.create")) {
    redirect("/forbidden");
  }

  const [params, farmersResult, regions, shedEnvironments] = await Promise.all([
    searchParams,
    loadAdminFarmers({ q: "", membershipStatus: "", farmerType: "", page: 1 }),
    loadRegions(),
    loadShedEnvironments(),
  ]);

  const defaultFarmerCode = readParam(params.farmer);

  return (
    <FarmForm
      mode="create"
      farmers={farmersResult.status === "ok" ? farmersResult.rows : []}
      regions={regions}
      defaultFarmerCode={defaultFarmerCode}
      shedEnvironments={shedEnvironments}
    />
  );
}
