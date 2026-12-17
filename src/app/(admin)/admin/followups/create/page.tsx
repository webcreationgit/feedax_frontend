import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { loadAdminStaff } from "@/features/admin/data";
import { FollowUpCreateForm } from "@/features/admin/followups/followup-form";
import { hasAdminPermission } from "@/features/navigation/admin-navigation";
import { requireRole } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = {
  title: "New Follow-up · Admin",
  robots: { index: false, follow: false },
};

export default async function AdminFollowUpCreatePage() {
  const user = await requireRole("admin", "/admin/followups/create");
  if (!hasAdminPermission(user.roles, user.permissions, "followup.create")) {
    redirect("/forbidden");
  }

  const staffResult = await loadAdminStaff({
    q: "",
    employmentStatus: "active",
    page: 1,
  });

  return (
    <FollowUpCreateForm
      staffOptions={staffResult.status === "ok" ? staffResult.rows : []}
    />
  );
}
