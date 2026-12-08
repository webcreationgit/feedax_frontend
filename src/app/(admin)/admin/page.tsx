import type { Metadata } from "next";
import { Suspense } from "react";

import { AdminDashboardView } from "@/features/dashboard/admin-dashboard";
import { AdminDashboardLoading } from "@/features/dashboard/admin-dashboard-loading";
import {
  AdminDashboardRecents as AdminDashboardRecentsPanel,
  type AdminDashboardRecents,
} from "@/features/dashboard/admin-dashboard-recents";
import { loadAdminFarmers, loadAdminFarms } from "@/features/admin/data";
import { loadAdminFollowUps } from "@/features/admin/followups/data";
import { loadAdminVisits } from "@/features/admin/visits/data";
import { loadAdminDashboard, type AdminDashboardAccess } from "@/features/dashboard/data";
import { normalizeAdminDashboardDays } from "@/features/dashboard/period";
import { readParam, type AdminSearchParams } from "@/features/admin/params";
import { hasAdminPermission } from "@/features/navigation/admin-navigation";
import { requireSession } from "@/lib/auth/session";

/** The page reads the authenticated session and must not be prerendered. */
export const instant = false;

export const metadata: Metadata = {
  title: "Admin dashboard",
  robots: { index: false, follow: false },
};

async function AdminDashboardData({
  access,
  days,
  recents,
}: {
  access: AdminDashboardAccess;
  days: number;
  recents: AdminDashboardRecents;
}) {
  const data = await loadAdminDashboard(access, days);

  return (
    <div className="space-y-6">
      <AdminDashboardView data={data} />
      <AdminDashboardRecentsPanel recents={recents} />
    </div>
  );
}

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<AdminSearchParams>;
}) {
  const user = await requireSession("/admin");
  const params = await searchParams;
  const requestedDays = Number.parseInt(readParam(params.days, 10), 10);
  const days = normalizeAdminDashboardDays(requestedDays);
  const can = (permission: string) =>
    hasAdminPermission(user.roles, user.permissions, permission);

  // All four recent lists are independent — fetch them in parallel so the
  // page waits for one round trip instead of four sequential ones.
  const [recentFarmers, recentFarms, recentVisits, recentFollowups] =
    await Promise.all([
      can("farmer.view")
        ? loadAdminFarmers({ q: "", membershipStatus: "", farmerType: "", page: 1 })
        : Promise.resolve(null),
      can("farm.view")
        ? loadAdminFarms({ q: "", farmStatus: "", farmType: "", page: 1 })
        : Promise.resolve(null),
      can("visit.view")
        ? loadAdminVisits({ q: "", status: "", visitType: "", page: 1 })
        : Promise.resolve(null),
      can("followup.view")
        ? loadAdminFollowUps({ q: "", status: "", priority: "", page: 1 })
        : Promise.resolve(null),
    ]);

  const recents: AdminDashboardRecents = {
    farmers:
      recentFarmers?.status === "ok"
        ? recentFarmers.rows.slice(0, 3).map((row) => ({
            code: row.farmer_code,
            name: row.full_name,
            at: row.registration_date,
          }))
        : [],
    farms:
      recentFarms?.status === "ok"
        ? recentFarms.rows.slice(0, 3).map((row) => ({
            code: row.farm_code,
            name: row.farm_name,
            at: null,
          }))
        : [],
    visits:
      recentVisits?.status === "ok"
        ? recentVisits.rows.slice(0, 3).map((row) => ({
            id: row.id,
            label:
              row.farm?.farm_name ??
              (row as { farmer?: { full_name: string } | null }).farmer?.full_name ??
              `#${row.id}`,
            at: row.visit_date,
            status: row.status,
          }))
        : [],
    followups:
      recentFollowups?.status === "ok"
        ? recentFollowups.rows.slice(0, 3).map((row) => ({
            id: row.id,
            label: row.title,
            at: row.due_date,
            status: row.status,
          }))
        : [],
  };

  const access: AdminDashboardAccess = {
    canViewFarmers: can("farmer.view"),
    canViewFarms: can("farm.view"),
    canViewAnimals: can("animal.view"),
    canViewStaff: can("staff.view"),
    canViewFollowups: can("followup.view"),
    canViewCompany: can("report.company_overview.view"),
    canViewStaffActivity: can("report.staff_activity.view"),
    canViewDataQuality: can("data.quality.view"),
  };

  return (
    <Suspense fallback={<AdminDashboardLoading />}>
      <AdminDashboardData access={access} days={days} recents={recents} />
    </Suspense>
  );
}
