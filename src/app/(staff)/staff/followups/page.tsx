import type { Metadata } from "next";

import { loadAdminFollowUps } from "@/features/admin/followups/data";
import { FollowUpsTable } from "@/features/admin/followups/followups-table";
import {
  compactQuery,
  readEnumParam,
  readPage,
  readParam,
  type AdminSearchParams,
} from "@/features/admin/params";
import { hasPermission } from "@/lib/auth/permissions";
import { requirePermission } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = {
  title: "Follow-ups · Staff",
  robots: { index: false, follow: false },
};

const statuses = ["open", "in_progress", "done", "cancelled"] as const;
const priorities = ["low", "normal", "high", "urgent"] as const;

export default async function StaffFollowUpsPage({
  searchParams,
}: {
  searchParams: Promise<AdminSearchParams>;
}) {
  const user = await requirePermission("staff", "/staff/followups", "followup.view");
  const canManage = hasPermission(user.roles, user.permissions, "followup.manage");

  const params = await searchParams;
  const filters = {
    q: readParam(params.q),
    status: readEnumParam(params.status, statuses),
    priority: readEnumParam(params.priority, priorities),
    page: readPage(params.page),
  };

  const result = await loadAdminFollowUps(filters);
  const query = compactQuery({
    q: filters.q,
    status: filters.status,
    priority: filters.priority,
  });

  return (
    <FollowUpsTable
      result={result}
      filters={filters}
      query={query}
      basePath="/staff/followups"
      canCreate={canManage}
    />
  );
}
