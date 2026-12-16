import type { Metadata } from "next";

import { loadAdminPage } from "@/features/admin/feedback-data";
import { SmsReportsView, type FarmSmsReportRow } from "@/features/admin/feedback/sms-reports-view";
import { requirePermission } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = { title: "Automated SMS reports · Admin", robots: { index: false, follow: false } };

export default async function AdminSmsReportsPage() {
  await requirePermission("admin", "/admin/sms-reports", "sms.manage");
  const res = await loadAdminPage<FarmSmsReportRow>("/sms/reports?per_page=30", { rows: [] });
  const meta = (res.meta ?? {}) as { summary?: { total: number; sent: number; failed: number } };
  return <SmsReportsView reports={res.rows} summary={meta.summary ?? null} />;
}
