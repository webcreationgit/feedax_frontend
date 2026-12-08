import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { AccessControlView } from "@/features/admin/access-control/access-control-view";
import { loadAccessControlStats } from "@/features/admin/access-control/data";
import { hasAdminPermission } from "@/features/navigation/admin-navigation";
import { requireRole } from "@/lib/auth/session";

export const instant = false;

export const metadata: Metadata = {
  title: "Access Control Matrix · Admin",
  robots: { index: false, follow: false },
};

export default async function AdminAccessControlPage() {
  const user = await requireRole("admin", "/admin/access-control");

  if (!hasAdminPermission(user.roles, user.permissions, "user.view")) {
    redirect("/forbidden");
  }

  const stats = await loadAccessControlStats();

  return <AccessControlView stats={stats} />;
}
