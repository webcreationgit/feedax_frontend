import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { PermissionTable } from "@/features/admin/access-control/permission-table";
import { hasAdminPermission } from "@/features/navigation/admin-navigation";
import { requireRole } from "@/lib/auth/session";

export const instant = false;

export const metadata: Metadata = {
  title: "Permission Directory · Admin",
  robots: { index: false, follow: false },
};

export default async function AdminPermissionsPage() {
  const user = await requireRole("admin", "/admin/permissions");

  if (!hasAdminPermission(user.roles, user.permissions, "user.view")) {
    redirect("/forbidden");
  }

  return <PermissionTable />;
}
