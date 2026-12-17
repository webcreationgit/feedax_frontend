import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { loadAdminStaff } from "@/features/admin/data";
import { loadFollowUpDetail } from "@/features/admin/followups/data";
import { FollowUpDetailView } from "@/features/admin/followups/followup-detail-view";
import { hasAdminPermission } from "@/features/navigation/admin-navigation";
import { requireRole } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = {
  title: "Follow-up Details · Admin",
  robots: { index: false, follow: false },
};

export default async function AdminFollowUpDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await requireRole("admin", `/admin/followups/${id}`);
  if (!hasAdminPermission(user.roles, user.permissions, "followup.view")) {
    redirect("/forbidden");
  }

  const [followup, staffResult] = await Promise.all([
    loadFollowUpDetail(id),
    loadAdminStaff({ q: "", employmentStatus: "active", page: 1 }),
  ]);
  if (!followup) notFound();

  return (
    <FollowUpDetailView
      followup={followup}
      staffOptions={staffResult.status === "ok" ? staffResult.rows : []}
    />
  );
}
