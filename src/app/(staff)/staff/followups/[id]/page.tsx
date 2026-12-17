import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { loadFollowUpDetail } from "@/features/admin/followups/data";
import { FollowUpDetailView } from "@/features/admin/followups/followup-detail-view";
import { requirePermission } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = {
  title: "Follow-up Details · Staff",
  robots: { index: false, follow: false },
};

export default async function StaffFollowUpDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  await requirePermission("staff", `/staff/followups/${id}`, "followup.view");

  const followup = await loadFollowUpDetail(id);
  if (!followup) notFound();

  return <FollowUpDetailView followup={followup} basePath="/staff/followups" />;
}
