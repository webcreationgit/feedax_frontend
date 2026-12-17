import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { loadAdminFarmers } from "@/features/admin/data";
import { readParam, type AdminSearchParams } from "@/features/admin/params";
import { VerificationTable } from "@/features/admin/verification/verification-table";
import { hasAdminPermission } from "@/features/navigation/admin-navigation";
import { requireRole } from "@/lib/auth/session";

export const instant = false;

export const metadata: Metadata = {
  title: "Farmer verification · Admin",
  robots: { index: false, follow: false },
};

const statuses = ["pending", "active", "closed", "suspended"] as const;

export default async function FarmerVerificationsPage({
  searchParams,
}: {
  searchParams: Promise<AdminSearchParams>;
}) {
  const user = await requireRole("admin", "/admin/farmer-verifications");

  if (!hasAdminPermission(user.roles, user.permissions, "farmer.verify")) {
    redirect("/forbidden");
  }

  const params = await searchParams;
  const requested = readParam(params.status);
  const status = statuses.includes(requested as (typeof statuses)[number])
    ? requested
    : "pending";

  const result = await loadAdminFarmers({
    q: "",
    membershipStatus: status,
    farmerType: "",
    page: 1,
  });

  const rows = result.status === "ok" ? result.rows : [];

  return (
    <VerificationTable
      rows={rows.filter((row) => row.membership_status === status)}
      status={status}
      total={result.status === "ok" ? result.total : 0}
    />
  );
}
