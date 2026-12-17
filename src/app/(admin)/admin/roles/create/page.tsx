import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { RoleForm } from "@/features/admin/access-control/role-form";
import { hasAdminPermission } from "@/features/navigation/admin-navigation";
import { requireRole } from "@/lib/auth/session";

export const instant = false;

export const metadata: Metadata = {
  title: "Create Role · Admin",
  robots: { index: false, follow: false },
};

export default async function CreateRolePage() {
  const user = await requireRole("admin", "/admin/roles/create");

  if (!hasAdminPermission(user.roles, user.permissions, "role.manage") && !user.roles.includes("super_admin")) {
    redirect("/forbidden");
  }

  return <RoleForm />;
}
