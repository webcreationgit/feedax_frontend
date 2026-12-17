import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { PageLoading } from "@/components/common/page-loading";
import { loadAdminUsers } from "@/features/admin/data";
import {
  compactQuery,
  readEnumParam,
  readPage,
  readParam,
  type AdminSearchParams,
} from "@/features/admin/params";
import { loadAdminUserStats } from "@/features/admin/users/data";
import { UserTable } from "@/features/admin/users/user-table";
import { hasAdminPermission } from "@/features/navigation/admin-navigation";
import { requireRole } from "@/lib/auth/session";

export const instant = false;

export const metadata: Metadata = {
  title: "User Management · Admin",
  robots: { index: false, follow: false },
};

const userStatuses = ["active", "inactive", "suspended"] as const;
const roles = [
  "super_admin",
  "admin",
  "manager",
  "supervisor",
  "field_officer",
  "technical_officer",
  "support_staff",
  "data_analyst",
  "farmer",
] as const;

async function AdminUsersData({
  filters,
  query,
}: {
  filters: Parameters<typeof loadAdminUsers>[0];
  query: ReturnType<typeof compactQuery>;
}) {
  const [result, stats] = await Promise.all([
    loadAdminUsers(filters),
    loadAdminUserStats(),
  ]);

  return <UserTable result={result} filters={filters} query={query} stats={stats} />;
}

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<AdminSearchParams>;
}) {
  const user = await requireRole("admin", "/admin/users");

  if (!hasAdminPermission(user.roles, user.permissions, "user.view")) {
    redirect("/forbidden");
  }

  const params = await searchParams;
  const filters = {
    q: readParam(params.q),
    status: readEnumParam(params.status, userStatuses),
    role: readEnumParam(params.role, roles),
    page: readPage(params.page),
  };
  const query = compactQuery({
    q: filters.q,
    status: filters.status,
    role: filters.role,
  });

  return (
    <Suspense fallback={<PageLoading />}>
      <AdminUsersData filters={filters} query={query} />
    </Suspense>
  );
}
