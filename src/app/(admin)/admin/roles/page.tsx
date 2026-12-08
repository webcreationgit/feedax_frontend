import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { loadRolesWithStats } from "@/features/admin/access-control/data";
import { RoleTable } from "@/features/admin/access-control/role-table";
import { hasAdminPermission } from "@/features/navigation/admin-navigation";
import { requireRole } from "@/lib/auth/session";

export const instant = false;

export const metadata: Metadata = {
  title: "Role Management · Admin",
  robots: { index: false, follow: false },
};

export default async function AdminRolesPage({
  searchParams,
}: {
  searchParams: Promise<{ created?: string | string[]; updated?: string | string[] }>;
}) {
  const user = await requireRole("admin", "/admin/roles");

  if (!hasAdminPermission(user.roles, user.permissions, "user.view")) {
    redirect("/forbidden");
  }

  const roles = await loadRolesWithStats();
  const params = await searchParams;
  const created = Array.isArray(params.created) ? params.created[0] : params.created;
  const updated = Array.isArray(params.updated) ? params.updated[0] : params.updated;
  const notice = created
    ? `Role "${created}" created.`
    : updated
      ? `Role "${updated}" updated.`
      : null;

  return <RoleTable roles={roles} notice={notice} />;
}
