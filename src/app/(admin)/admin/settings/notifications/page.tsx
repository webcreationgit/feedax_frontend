import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { AdminListUnavailable } from "@/features/admin/admin-ui";
import { loadAdminPage } from "@/features/admin/feedback-data";
import type { FarmSmsReportRow } from "@/features/admin/feedback/sms-reports-view";
import { loadNotificationSettingsBootstrap } from "@/features/admin/notifications-center/data";
import { NotificationSettingsView } from "@/features/admin/notifications-center/notification-settings-view";
import { readParam, type AdminSearchParams } from "@/features/admin/params";
import { hasAdminPermission } from "@/features/navigation/admin-navigation";
import { requireRole } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = {
  title: "Notification Settings · Admin",
  robots: { index: false, follow: false },
};

export default async function AdminNotificationSettingsPage({
  searchParams,
}: {
  searchParams: Promise<AdminSearchParams>;
}) {
  const user = await requireRole("admin", "/admin/settings/notifications");
  if (
    !hasAdminPermission(user.roles, user.permissions, [
      "notification.manage",
      "sms.manage",
    ])
  ) {
    redirect("/forbidden");
  }

  const [params, bootstrap, reportsPage] = await Promise.all([
    searchParams,
    loadNotificationSettingsBootstrap(),
    loadAdminPage<FarmSmsReportRow>("/sms/reports?per_page=15", { rows: [] }),
  ]);

  if (bootstrap.status !== "ok") {
    return <AdminListUnavailable status={bootstrap.status} />;
  }

  const reportMeta = (reportsPage.meta ?? {}) as {
    summary?: { total: number; sent: number; failed: number };
  };

  return (
    <NotificationSettingsView
      initialData={bootstrap.data}
      initialTab={readParam(params.tab)}
      canManageRegistration={hasAdminPermission(user.roles, user.permissions, ["role.manage", "user.manage"])}
      farmReports={reportsPage.rows}
      farmReportSummary={reportMeta.summary ?? null}
    />
  );
}
