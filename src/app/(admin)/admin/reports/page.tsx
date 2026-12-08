import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { PageLoading } from "@/components/common/page-loading";
import { loadReportCatalog, loadReportExports } from "@/features/admin/reports/data";
import { ReportsManagementView } from "@/features/admin/reports/reports-view";
import { hasAdminPermission } from "@/features/navigation/admin-navigation";
import { requireRole } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = {
  title: "Reports · Admin",
  robots: { index: false, follow: false },
};

async function AdminReportsData() {
  const [catalog, exportsResult] = await Promise.all([
    loadReportCatalog(),
    loadReportExports(),
  ]);

  return <ReportsManagementView catalog={catalog} exportsResult={exportsResult} />;
}

export default async function AdminReportsPage() {
  const user = await requireRole("admin", "/admin/reports");
  if (!hasAdminPermission(user.roles, user.permissions, "report.company_overview.view")) {
    redirect("/forbidden");
  }

  return (
    <Suspense fallback={<PageLoading />}>
      <AdminReportsData />
    </Suspense>
  );
}
