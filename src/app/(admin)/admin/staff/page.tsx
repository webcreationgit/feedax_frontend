import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { PageLoading } from "@/components/common/page-loading";
import { loadAdminStaff, loadStaffCandidates } from "@/features/admin/data";
import { loadRegions } from "@/features/admin/farmers/data";
import {
  compactQuery,
  readEnumParam,
  readPage,
  readParam,
  type AdminSearchParams,
} from "@/features/admin/params";
import { AdminStaffView } from "@/features/admin/staff-view";
import { hasAdminPermission } from "@/features/navigation/admin-navigation";
import { requireRole } from "@/lib/auth/session";

export const instant = false;

export const metadata: Metadata = {
  title: "Staff · Admin",
  robots: { index: false, follow: false },
};

const employmentStatuses = ["active", "on_leave", "left"] as const;

async function AdminStaffData({
  filters,
  query,
  canViewUsers,
}: {
  filters: Parameters<typeof loadAdminStaff>[0];
  query: ReturnType<typeof compactQuery>;
  canViewUsers: boolean;
}) {
  const [result, regions, usersResult] = await Promise.all([
    loadAdminStaff(filters),
    loadRegions(),
    canViewUsers
      ? loadStaffCandidates()
      : Promise.resolve(null),
  ]);

  return (
    <AdminStaffView
      result={result}
      filters={filters}
      query={query}
      regions={regions}
      users={usersResult?.status === "ok" ? usersResult.rows : []}
    />
  );
}

export default async function AdminStaffPage({
  searchParams,
}: {
  searchParams: Promise<AdminSearchParams>;
}) {
  const user = await requireRole("admin", "/admin/staff");

  if (!hasAdminPermission(user.roles, user.permissions, "staff.view")) {
    redirect("/forbidden");
  }

  const params = await searchParams;
  const filters = {
    q: readParam(params.q),
    employmentStatus: readEnumParam(params.status, employmentStatuses),
    page: readPage(params.page),
  };
  const query = compactQuery({
    q: filters.q,
    status: filters.employmentStatus,
  });

  return (
    <Suspense fallback={<PageLoading />}>
      <AdminStaffData
        filters={filters}
        query={query}
        canViewUsers={hasAdminPermission(user.roles, user.permissions, "user.view")}
      />
    </Suspense>
  );
}
