import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { Alert } from "@/components/ui/alert";
import {
  readPage,
  type AdminSearchParams,
} from "@/features/admin/params";
import { loadReportData } from "@/features/admin/reports/data";
import { ReportDetailView } from "@/features/admin/reports/report-detail-view";
import { hasAdminPermission } from "@/features/navigation/admin-navigation";
import { requireRole } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = {
  title: "Analytics · Admin",
  robots: { index: false, follow: false },
};

const basePath = "/admin/analytics";
const emptyFilters = {
  page: 1,
  from: "",
  to: "",
  farmerCode: "",
  farmCode: "",
  animalCode: "",
  regionId: "",
  categoryId: "",
  brandId: "",
  staffId: "",
  status: "",
  priority: "",
};

export default async function AdminAnalyticsPage({
  searchParams,
}: {
  searchParams: Promise<AdminSearchParams>;
}) {
  const user = await requireRole("admin", "/admin/analytics");
  if (!hasAdminPermission(user.roles, user.permissions, "report.company_overview.view")) {
    redirect("/forbidden");
  }

  const params = await searchParams;
  const result = await loadReportData("company_overview", {
    ...emptyFilters,
    page: readPage(params.page),
  });
  if (result.status === "forbidden") redirect("/forbidden");
  if (result.status !== "ok") {
    return (
      <Alert tone="warning" title="Analytics">
        Company overview analytics are currently unavailable.
      </Alert>
    );
  }

  return (
    <ReportDetailView
      code="company_overview"
      report={result.report}
      basePath={basePath}
      query={{}}
      page={result.page}
      lastPage={result.lastPage}
      total={result.total}
    />
  );
}
