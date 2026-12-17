import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { loadRegions } from "@/features/admin/farmers/data";
import { FarmerForm } from "@/features/admin/farmers/farmer-form";
import { hasAdminPermission } from "@/features/navigation/admin-navigation";
import { requireRole } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = {
  title: "Register Farmer · Admin",
  robots: { index: false, follow: false },
};

export default async function AdminFarmerCreatePage() {
  const user = await requireRole("admin", "/admin/farmers/create");
  if (!hasAdminPermission(user.roles, user.permissions, "farmer.create")) {
    redirect("/forbidden");
  }

  const regions = await loadRegions();
  return <FarmerForm mode="create" regions={regions} />;
}
