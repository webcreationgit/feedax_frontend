import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { loadAdminUser } from "@/features/admin/users/data";
import { UserDetailsView } from "@/features/admin/users/user-details-view";
import { hasAdminPermission } from "@/features/navigation/admin-navigation";
import { requireRole } from "@/lib/auth/session";

export const instant = false;

export const metadata: Metadata = {
  title: "User Profile · Admin",
  robots: { index: false, follow: false },
};

export default async function UserDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const userId = Number.parseInt(id, 10);

  if (!Number.isInteger(userId) || userId <= 0) {
    notFound();
  }

  const actor = await requireRole("admin", `/admin/users/${userId}`);

  if (!hasAdminPermission(actor.roles, actor.permissions, "user.view")) {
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
    throw new Error("Unable to load user details.");
  }

  return <UserDetailsView user={res.user} />;
}
