import type { Metadata } from "next";

import { loadAdminResource } from "@/features/admin/feedback-data";
import { ShedEnvironmentsView, type ShedEnvironmentRow } from "@/features/admin/feedback/shed-environments-view";
import { requirePermission } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = { title: "Shed environments · Admin", robots: { index: false, follow: false } };

export default async function AdminShedEnvironmentsPage() {
  await requirePermission("admin", "/admin/settings/shed-environments", "environment.manage");
  const environments = await loadAdminResource<ShedEnvironmentRow[]>("/shed-environments", []);
  return <ShedEnvironmentsView environments={Array.isArray(environments) ? environments : []} />;
}
