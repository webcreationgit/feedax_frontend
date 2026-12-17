import type { Metadata } from "next";

import { AdminListUnavailable } from "@/features/admin/admin-ui";
import { loadInAppLogs } from "@/features/admin/notifications-center/data";
import { InAppLogsView } from "@/features/admin/notifications-center/in-app-logs-view";
import {
  compactQuery,
  readPage,
  readParam,
  type AdminSearchParams,
} from "@/features/admin/params";
import { requireRole } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = {
  title: "In-App Logs · Notifications · Admin",
  robots: { index: false, follow: false },
};

export default async function AdminInAppLogsPage({
  searchParams,
}: {
  searchParams: Promise<AdminSearchParams>;
}) {
  await requireRole("admin", "/admin/notifications/in-app-logs");

  const params = await searchParams;
  const filters = {
    q: readParam(params.q),
    category: readParam(params.category),
    source_module: readParam(params.source_module),
    read_status: readParam(params.read_status),
    from: readParam(params.from),
    to: readParam(params.to),
    sort_by: readParam(params.sort_by),
    sort_dir: readParam(params.sort_dir),
    page: readPage(params.page),
  };

  const result = await loadInAppLogs(filters);
  if (result.status !== "ok") {
    return <AdminListUnavailable status={result.status} />;
  }

  return (
    <InAppLogsView
      result={result}
      query={compactQuery({
        q: filters.q,
        category: filters.category,
        source_module: filters.source_module,
        read_status: filters.read_status,
        from: filters.from,
        to: filters.to,
        sort_by: filters.sort_by,
        sort_dir: filters.sort_dir,
      })}
    />
  );
}
