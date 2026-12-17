import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { AdminListUnavailable } from "@/features/admin/admin-ui";
import { loadEmailLogs } from "@/features/admin/notifications-center/data";
import { EmailLogsView } from "@/features/admin/notifications-center/email-logs-view";
import {
  compactQuery,
  readPage,
  readParam,
  type AdminSearchParams,
} from "@/features/admin/params";
import { hasAdminPermission } from "@/features/navigation/admin-navigation";
import { requireRole } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = {
  title: "Email Logs · Notifications · Admin",
  robots: { index: false, follow: false },
};

export default async function AdminEmailLogsPage({
  searchParams,
}: {
  searchParams: Promise<AdminSearchParams>;
}) {
  const user = await requireRole("admin", "/admin/notifications/email-logs");
  if (!hasAdminPermission(user.roles, user.permissions, "notification.manage")) {
    redirect("/forbidden");
  }

  const params = await searchParams;
  const filters = {
    q: readParam(params.q),
    status: readParam(params.status),
    provider: readParam(params.provider),
    notification_type: readParam(params.notification_type),
    from: readParam(params.from),
    to: readParam(params.to),
    sort_by: readParam(params.sort_by),
    sort_dir: readParam(params.sort_dir),
    page: readPage(params.page),
  };

  const result = await loadEmailLogs(filters);
  if (result.status !== "ok") {
    return <AdminListUnavailable status={result.status} />;
  }

  return (
    <EmailLogsView
      result={result}
      query={compactQuery({
        q: filters.q,
        status: filters.status,
        provider: filters.provider,
        notification_type: filters.notification_type,
        from: filters.from,
        to: filters.to,
        sort_by: filters.sort_by,
        sort_dir: filters.sort_dir,
      })}
    />
  );
}
