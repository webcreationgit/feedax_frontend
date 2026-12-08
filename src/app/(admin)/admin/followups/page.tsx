import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { loadAdminStaff } from "@/features/admin/data";
import { loadAdminFollowUps } from "@/features/admin/followups/data";
import { FollowUpsTable } from "@/features/admin/followups/followups-table";
import {
  compactQuery,
  readEnumParam,
  readPage,
  readParam,
  type AdminSearchParams,
} from "@/features/admin/params";
import { hasAdminPermission } from "@/features/navigation/admin-navigation";
import { requireRole } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = {
  title: "Follow-ups · Admin",
  robots: { index: false, follow: false },
};

const statuses = ["open", "in_progress", "done", "cancelled"] as const;
const priorities = ["low", "normal", "high", "urgent"] as const;

export default async function AdminFollowUpsPage({
  searchParams,
}: {
  searchParams: Promise<AdminSearchParams>;
}) {
  const user = await requireRole("admin", "/admin/followups");
  if (!hasAdminPermission(user.roles, user.permissions, "followup.view")) {
    redirect("/forbidden");
  }

  const params = await searchParams;
  const filters = {
    q: readParam(params.q),
    status: readEnumParam(params.status, statuses),
    priority: readEnumParam(params.priority, priorities),
    staffId: readParam(params.staff),
    farmerCode: readParam(params.farmer),
    overdueOnly: readParam(params.overdue) === "1",
    page: readPage(params.page),
  };

  const [result, staffResult] = await Promise.all([
    loadAdminFollowUps(filters),
    loadAdminStaff({ q: "", employmentStatus: "active", page: 1 }),
  ]);
  const query = compactQuery({
    q: filters.q,
    status: filters.status,
    priority: filters.priority,
    staff: filters.staffId,
    farmer: filters.farmerCode,
    ...(filters.overdueOnly ? { overdue: "1" } : {}),
  });

  return (
    <FollowUpsTable
      result={result}
      filters={filters}
      query={query}
      staffOptions={staffResult.status === "ok" ? staffResult.rows : []}
    />
  );
}
