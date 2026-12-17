import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { PageLoading } from "@/components/common/page-loading";
import { loadAdminResource } from "@/features/admin/feedback-data";
import { readParam, type AdminSearchParams } from "@/features/admin/params";
import { loadReportCatalog, loadReportExports } from "@/features/admin/reports/data";
import { ReportsManagementView } from "@/features/admin/reports/reports-view";
import { hasAdminPermission } from "@/features/navigation/admin-navigation";
import { requireRole } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = {
  title: "Reports · Admin",
  robots: { index: false, follow: false },
};

async function AdminReportsData({ initialTab }: { initialTab: "reports" | "pdf" }) {
  const [catalog, exportsResult, farms] = await Promise.all([
    loadReportCatalog(),
    loadReportExports(),
    loadAdminResource<Array<{ farm_code: string; farm_name: string }>>("/farms?per_page=100", []),
  ]);

  return (
    <ReportsManagementView
      catalog={catalog}
      exportsResult={exportsResult}
      farms={Array.isArray(farms) ? farms : []}
      initialTab={initialTab}
    />
  );
}

export default async function AdminReportsPage({
  searchParams,
}: {
  searchParams: Promise<AdminSearchParams>;
}) {
  const user = await requireRole("admin", "/admin/reports");
  if (!hasAdminPermission(user.roles, user.permissions, ["report.company_overview.view", "report.pdf"])) {
    redirect("/forbidden");
  }

  const params = await searchParams;
  const initialTab = readParam(params.tab, 20) === "pdf" ? "pdf" : "reports";

  return (
    <Suspense fallback={<PageLoading />}>
      <AdminReportsData initialTab={initialTab} />
    </Suspense>
  );
}
