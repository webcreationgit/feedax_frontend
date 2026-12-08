import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { loadVisitDetail } from "@/features/admin/visits/data";
import { VisitDetailView } from "@/features/admin/visits/visit-detail-view";
import { requirePermission } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = {
  title: "Visit Details · Staff",
  robots: { index: false, follow: false },
};

export default async function StaffVisitDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  await requirePermission("staff", `/staff/visits/${id}`, "visit.view");

  const visit = await loadVisitDetail(id);
  if (!visit) notFound();

  return <VisitDetailView visit={visit} basePath="/staff/visits" />;
}
