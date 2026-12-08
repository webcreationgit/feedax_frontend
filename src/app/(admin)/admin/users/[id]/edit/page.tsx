import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { loadAdminUser } from "@/features/admin/users/data";
import { UserEditForm } from "@/features/admin/users/user-edit-form";
import { hasAdminPermission } from "@/features/navigation/admin-navigation";
import { requireRole } from "@/lib/auth/session";

export const instant = false;

export const metadata: Metadata = {
  title: "Edit User · Admin",
  robots: { index: false, follow: false },
};

export default async function UserEditPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const userId = Number.parseInt(id, 10);

  if (!Number.isInteger(userId) || userId <= 0) {
    notFound();
  }

  const actor = await requireRole("admin", `/admin/users/${userId}/edit`);

  // Editing requires user.manage permission or admin role
  if (!hasAdminPermission(actor.roles, actor.permissions, "user.manage") && !actor.roles.includes("super_admin") && !actor.roles.includes("admin")) {
    redirect("/forbidden");
  }

  const res = await loadAdminUser(userId);

  if (res.status === "not_found") {
    notFound();
  }

  if (res.status === "forbidden") {
    redirect("/forbidden");
  }

  if (res.status !== "ok" || !res.user) {
    throw new Error("Unable to load user details for editing.");
  }

  return <UserEditForm user={res.user} />;
}
