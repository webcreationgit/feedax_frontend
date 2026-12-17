import type { Metadata } from "next";
import { Suspense } from "react";

import { PageLoading } from "@/components/common/page-loading";
import { StaffDashboardView } from "@/features/dashboard/staff-dashboard";
import { loadStaffDashboard } from "@/features/dashboard/data";

export const metadata: Metadata = {
  title: "Staff",
};

async function StaffDashboardData() {
  const data = await loadStaffDashboard();

  return <StaffDashboardView data={data} />;
}

export default function StaffPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <StaffDashboardData />
    </Suspense>
  );
}
