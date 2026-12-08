import type { Metadata } from "next";

import { VisitCreateForm } from "@/features/admin/visits/visit-form";
import { requirePermission } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = {
  title: "Schedule Visit · Staff",
  robots: { index: false, follow: false },
};

export default async function StaffVisitCreatePage() {
  await requirePermission("staff", "/staff/visits/create", "visit.create");

  return <VisitCreateForm basePath="/staff/visits" />;
}
