import type { Metadata } from "next";

import { loadAdminResource } from "@/features/admin/feedback-data";
import { ReportsPanel } from "@/features/farmer/reports-panel";
import { requirePermission } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = { title: "PDF reports · Admin", robots: { index: false, follow: false } };

export default async function AdminPdfReportsPage() {
  await requirePermission("admin", "/admin/pdf-reports", ["report.pdf", "report.company_overview.view"]);
  const farms = await loadAdminResource<Array<{ farm_code: string; farm_name: string }>>("/farms?per_page=100", []);
  return <ReportsPanel farms={Array.isArray(farms) ? farms : []} />;
}
