import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { AdminListUnavailable } from "@/features/admin/admin-ui";
import { loadSmsLogs } from "@/features/admin/notifications-center/data";
import { SmsLogsView } from "@/features/admin/notifications-center/sms-logs-view";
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
  title: "SMS Logs · Notifications · Admin",
  robots: { index: false, follow: false },
};

export default async function AdminSmsLogsPage({
  searchParams,
}: {
  searchParams: Promise<AdminSearchParams>;
}) {
  const user = await requireRole("admin", "/admin/notifications/sms-logs");
  if (
    !hasAdminPermission(user.roles, user.permissions, [
      "notification.manage",
      "sms.manage",
    ])
  ) {
    redirect("/forbidden");
  }

  const params = await searchParams;
  const filters = {
    q: readParam(params.q),
    status: readParam(params.status),
    provider: readParam(params.provider),
    country_code: readParam(params.country_code),
    purpose: readParam(params.purpose),
    from: readParam(params.from),
    to: readParam(params.to),
    sort_by: readParam(params.sort_by),
    sort_dir: readParam(params.sort_dir),
    page: readPage(params.page),
  };

  const result = await loadSmsLogs(filters);
  if (result.status !== "ok") {
    return <AdminListUnavailable status={result.status} />;
  }

  return (
    <SmsLogsView
      result={result}
      query={compactQuery({
        q: filters.q,
        status: filters.status,
        provider: filters.provider,
        country_code: filters.country_code,
        purpose: filters.purpose,
        from: filters.from,
        to: filters.to,
        sort_by: filters.sort_by,
        sort_dir: filters.sort_dir,
      })}
    />
  );
}
