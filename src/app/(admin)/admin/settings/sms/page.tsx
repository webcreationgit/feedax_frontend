import type { Metadata } from "next";

import { loadAdminPage, loadAdminResource } from "@/features/admin/feedback-data";
import {
  SmsSettingsView,
  type SmsMessageRow,
  type SmsProviderRow,
  type SmsStats,
  type SmsTemplateRow,
} from "@/features/admin/feedback/sms-view";
import { requirePermission } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = { title: "SMS settings & logs · Admin", robots: { index: false, follow: false } };

export default async function AdminSmsPage() {
  await requirePermission("admin", "/admin/settings/sms", "sms.manage");
  const [providers, templates, messagesRes, stats] = await Promise.all([
    loadAdminResource<SmsProviderRow[]>("/sms/providers", []),
    loadAdminResource<SmsTemplateRow[]>("/sms/templates", []),
    loadAdminPage<SmsMessageRow>("/sms/messages?per_page=25", { rows: [] }),
    loadAdminResource<SmsStats | null>("/sms/stats", null),
  ]);
  return (
    <SmsSettingsView
      providers={Array.isArray(providers) ? providers : []}
      templates={Array.isArray(templates) ? templates : []}
      messages={messagesRes.rows}
      stats={stats}
    />
  );
}
