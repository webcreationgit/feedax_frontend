import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { loadAdminList, loadAdminStaff } from "@/features/admin/data";
import type { AdminActivityLogEntry } from "@/features/admin/activity-log/types";
import {
  loadFarmerAnimals,
  loadFarmerAssignments,
  loadFarmerChangeRequests,
  loadFarmerDetail,
  loadFarmerFarms,
  loadFarmerMembershipHistory,
  loadRegions,
} from "@/features/admin/farmers/data";
import { FarmerDetailsView } from "@/features/admin/farmers/farmer-details-view";
import { hasAdminPermission } from "@/features/navigation/admin-navigation";
import { requireRole } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = {
  title: "Farmer Profile · Admin",
  robots: { index: false, follow: false },
};

export default async function AdminFarmerDetailPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const user = await requireRole("admin", `/admin/farmers/${code}`);
  if (!hasAdminPermission(user.roles, user.permissions, "farmer.view")) {
    redirect("/forbidden");
  }

  const canAssign = hasAdminPermission(user.roles, user.permissions, "assignment.manage");
  const canVerify = hasAdminPermission(user.roles, user.permissions, "farmer.verify");
  const canViewAudit = hasAdminPermission(user.roles, user.permissions, "audit.view");

  const [farmer, membershipHistory, assignments, farms, animals, regions, staffResult, changeRequests] =
    await Promise.all([
      loadFarmerDetail(code),
      loadFarmerMembershipHistory(code),
      loadFarmerAssignments(code),
      loadFarmerFarms(code),
      loadFarmerAnimals(code),
      loadRegions(),
      canAssign
        ? loadAdminStaff({ q: "", employmentStatus: "active", page: 1 })
        : Promise.resolve(null),
      loadFarmerChangeRequests(code),
    ]);

  if (!farmer) notFound();

  let activityEntries: AdminActivityLogEntry[] = [];
  if (canViewAudit && farmer.primary_user?.id) {
    const activityResult = await loadAdminList<AdminActivityLogEntry>(
      `/activity-logs?causer_id=${farmer.primary_user.id}&per_page=20`,
    );
    if (activityResult.status === "ok") activityEntries = activityResult.rows;
  }

  return (
    <FarmerDetailsView
      farmer={farmer}
      membershipHistory={membershipHistory}
      assignments={assignments}
      farms={farms}
      animals={animals}
      regions={regions}
      staffOptions={staffResult?.status === "ok" ? staffResult.rows : []}
      changeRequests={changeRequests}
      activityEntries={activityEntries}
      canReviewChanges={canVerify}
    />
  );
}
