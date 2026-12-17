import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { loadRoleDetails } from "@/features/admin/access-control/data";
import { RoleDetailsView } from "@/features/admin/access-control/role-details-view";
import { hasAdminPermission } from "@/features/navigation/admin-navigation";
import { requireRole } from "@/lib/auth/session";

export const instant = false;

export const metadata: Metadata = {
  title: "Role Details · Admin",
  robots: { index: false, follow: false },
};

export default async function RoleDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await requireRole("admin", `/admin/roles/${id}`);

  if (!hasAdminPermission(user.roles, user.permissions, "user.view")) {
    redirect("/forbidden");
  }

  const { role, assignedUsers } = await loadRoleDetails(id);

  if (!role) {
    notFound();
  }

  return <RoleDetailsView role={role} assignedUsers={assignedUsers} />;
}
