import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { loadActivityLog } from "@/features/admin/activity-log/data";
import { ActivityLogTable } from "@/features/admin/activity-log/activity-log-table";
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
  title: "Activity Log · Admin",
  robots: { index: false, follow: false },
};

export default async function AdminActivityLogPage({
  searchParams,
}: {
  searchParams: Promise<AdminSearchParams>;
}) {
  const user = await requireRole("admin", "/admin/activity-log");
  if (!hasAdminPermission(user.roles, user.permissions, "audit.view")) {
    redirect("/forbidden");
  }

  const params = await searchParams;
  const filters = {
    q: readParam(params.q),
    logName: readParam(params.log_name),
    description: readParam(params.description),
    causerId: readParam(params.causer_id, 10),
    subjectType: readParam(params.subject_type),
    from: readParam(params.from, 10),
    to: readParam(params.to, 10),
    page: readPage(params.page),
  };

  const result = await loadActivityLog(filters);
  const query = compactQuery({
    q: filters.q,
    log_name: filters.logName,
    description: filters.description,
    causer_id: filters.causerId,
    subject_type: filters.subjectType,
    from: filters.from,
    to: filters.to,
  });

  if (result.status === "forbidden") redirect("/forbidden");

  return <ActivityLogTable result={result} filters={filters} query={query} />;
}
