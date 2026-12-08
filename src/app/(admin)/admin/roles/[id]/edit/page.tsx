import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { loadRoleDetails } from "@/features/admin/access-control/data";
import { RoleForm } from "@/features/admin/access-control/role-form";
import { hasAdminPermission } from "@/features/navigation/admin-navigation";
import { requireRole } from "@/lib/auth/session";

export const instant = false;

export const metadata: Metadata = {
  title: "Edit Role · Admin",
  robots: { index: false, follow: false },
};

export default async function RoleEditPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await requireRole("admin", `/admin/roles/${id}/edit`);

  if (!hasAdminPermission(user.roles, user.permissions, "role.manage") && !user.roles.includes("super_admin")) {
    redirect("/forbidden");
  }

  const { role } = await loadRoleDetails(id);

  if (!role) {
    notFound();
  }

  return <RoleForm initialRole={role} isEditing />;
}
