import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { loadVisitDetail } from "@/features/admin/visits/data";
import { VisitDetailView } from "@/features/admin/visits/visit-detail-view";
import { hasAdminPermission } from "@/features/navigation/admin-navigation";
import { requireRole } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = {
  title: "Visit Details · Admin",
  robots: { index: false, follow: false },
};

export default async function AdminVisitDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await requireRole("admin", `/admin/visits/${id}`);
  if (!hasAdminPermission(user.roles, user.permissions, "visit.view")) {
    redirect("/forbidden");
  }

  const visit = await loadVisitDetail(id);
  if (!visit) notFound();

  const canEdit = hasAdminPermission(user.roles, user.permissions, "visit.manage");

  return <VisitDetailView visit={visit} canEdit={canEdit} />;
}
