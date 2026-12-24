import type { Metadata } from "next";

import { AdminFarmersView } from "@/features/admin/farmers-view";
import { loadAdminFarmers } from "@/features/admin/data";
import {
  compactQuery,
  readEnumParam,
  readPage,
  readParam,
  type AdminSearchParams,
} from "@/features/admin/params";
import { requirePermission } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = {
  title: "Assigned Farmers · Staff",
  robots: { index: false, follow: false },
};

const membershipStatuses = ["pending", "active", "suspended", "inactive", "closed"] as const;
const farmerTypes = ["feedax", "non_feedax", "unknown"] as const;

export default async function StaffFarmersPage({
  searchParams,
}: {
  searchParams: Promise<AdminSearchParams>;
}) {
  const user = await requirePermission("staff", "/staff/farmers", "farmer.view");

  const params = await searchParams;
  const filters = {
    q: readParam(params.q),
    membershipStatus: readEnumParam(params.membership, membershipStatuses),
    farmerType: readEnumParam(params.type, farmerTypes),
    page: readPage(params.page),
  };
  const result = await loadAdminFarmers(filters);
  const query = compactQuery({
    q: filters.q,
    membership: filters.membershipStatus,
    type: filters.farmerType,
  });

  return (
    <AdminFarmersView
      result={result}
      filters={filters}
      query={query}
      basePath="/staff/farmers"
      canCreate={user.permissions.includes("farmer.create") || user.roles.includes("super_admin")}
      canEdit={false}
    />
  );
}
