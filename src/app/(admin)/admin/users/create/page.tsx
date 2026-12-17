import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { UserCreateForm } from "@/features/admin/users/user-create-form";
import { hasAdminPermission } from "@/features/navigation/admin-navigation";
import { requireRole } from "@/lib/auth/session";

export const instant = false;

export const metadata: Metadata = {
  title: "Create User · Admin",
  robots: { index: false, follow: false },
};

export default async function CreateUserPage() {
  const user = await requireRole("admin", "/admin/users/create");

  // user.manage permission is required to create new accounts
  if (!hasAdminPermission(user.roles, user.permissions, "user.manage") && !user.roles.includes("super_admin") && !user.roles.includes("admin")) {
    redirect("/forbidden");
  }

  return <UserCreateForm />;
}
