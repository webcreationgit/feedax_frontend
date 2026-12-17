import type { Metadata } from "next";
import { Suspense } from "react";

import { AdminDashboardView } from "@/features/dashboard/admin-dashboard";
import { AdminDashboardLoading } from "@/features/dashboard/admin-dashboard-loading";
import { AdminDashboardRecents } from "@/features/dashboard/admin-dashboard-recents";
import { loadAdminDashboard } from "@/features/dashboard/data";
import { normalizeAdminDashboardDays } from "@/features/dashboard/period";
import { readParam, type AdminSearchParams } from "@/features/admin/params";
import { requireSession } from "@/lib/auth/session";

/** The page reads the authenticated session and must not be prerendered. */
export const instant = false;

export const metadata: Metadata = {
  title: "Admin dashboard",
  robots: { index: false, follow: false },
};

async function AdminDashboardData({ days }: { days: number }) {
  const data = await loadAdminDashboard(days);

  return (
    <div className="space-y-6">
      <AdminDashboardView data={data} />
      <AdminDashboardRecents recents={data.recents} />
    </div>
  );
}

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<AdminSearchParams>;
}) {
  // The session lookup is memoized per request; the dashboard itself makes a
  // single aggregated API call inside Suspense.
  await requireSession("/admin");
  const params = await searchParams;
  const requestedDays = Number.parseInt(readParam(params.days, 10), 10);
  const days = normalizeAdminDashboardDays(requestedDays);

  return (
    <Suspense fallback={<AdminDashboardLoading />}>
      <AdminDashboardData days={days} />
    </Suspense>
  );
}
