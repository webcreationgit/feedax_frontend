import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { loadRegions } from "@/features/admin/farmers/data";
import { StaffForm } from "@/features/admin/staff/staff-form";
import { hasAdminPermission } from "@/features/navigation/admin-navigation";
import { requireRole } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = {
  title: "Create Staff Profile · Admin",
  robots: { index: false, follow: false },
};

export default async function AdminStaffCreatePage() {
  const user = await requireRole("admin", "/admin/staff/create");
  if (!hasAdminPermission(user.roles, user.permissions, "staff.manage")) {
    redirect("/forbidden");
  }

  const regions = await loadRegions();
  return <StaffForm mode="create" regions={regions} />;
}
