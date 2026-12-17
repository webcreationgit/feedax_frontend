import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { loadReportData } from "@/features/admin/reports/data";
import { loadStaffDetail } from "@/features/admin/staff/data";
import { StaffDetailsView } from "@/features/admin/staff/staff-details-view";
import { hasAdminPermission } from "@/features/navigation/admin-navigation";
import { requireRole } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = {
  title: "Staff Profile · Admin",
  robots: { index: false, follow: false },
};

export default async function AdminStaffDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await requireRole("admin", `/admin/staff/${id}`);
  if (!hasAdminPermission(user.roles, user.permissions, "staff.view")) {
    redirect("/forbidden");
  }

  const staff = await loadStaffDetail(id);
  if (!staff) notFound();

  const workloadResult = await loadReportData("staff_activity", {
    page: 1,
    from: "",
    to: "",
    farmerCode: "",
    farmCode: "",
    animalCode: "",
    regionId: "",
    categoryId: "",
    brandId: "",
    staffId: String(staff.id),
    status: "",
    priority: "",
  });
  const workload =
    workloadResult.status === "ok"
      ? (workloadResult.report.rows[0] as Record<string, unknown> | undefined)
      : undefined;

  return <StaffDetailsView staff={staff} workload={workload} />;
}
