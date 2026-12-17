import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { loadAdminStaff } from "@/features/admin/data";
import { loadFarmOptions } from "@/features/admin/visits/data";
import { VisitCreateForm } from "@/features/admin/visits/visit-form";
import { hasAdminPermission } from "@/features/navigation/admin-navigation";
import { requireRole } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = {
  title: "Schedule Visit · Admin",
  robots: { index: false, follow: false },
};

export default async function AdminVisitCreatePage() {
  const user = await requireRole("admin", "/admin/visits/create");
  if (!hasAdminPermission(user.roles, user.permissions, "visit.create")) {
    redirect("/forbidden");
  }

  const [farms, staffResult] = await Promise.all([
    loadFarmOptions(),
    loadAdminStaff({ q: "", employmentStatus: "active", page: 1 }),
  ]);

  return (
    <VisitCreateForm
      farms={farms}
      staffOptions={staffResult.status === "ok" ? staffResult.rows : []}
    />
  );
}
