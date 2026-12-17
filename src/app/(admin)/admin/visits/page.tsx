import type { Metadata } from "next";
import { redirect } from "next/navigation";

import {
  compactQuery,
  readEnumParam,
  readPage,
  readParam,
  type AdminSearchParams,
} from "@/features/admin/params";
import { loadAdminStaff } from "@/features/admin/data";
import { loadAdminVisits } from "@/features/admin/visits/data";
import { VisitsTable } from "@/features/admin/visits/visits-table";
import { hasAdminPermission } from "@/features/navigation/admin-navigation";
import { requireRole } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = {
  title: "Farm Visits · Admin",
  robots: { index: false, follow: false },
};

const visitStatuses = ["scheduled", "completed", "missed", "cancelled"] as const;
const visitTypes = ["routine", "followup", "complaint", "training", "trial"] as const;

export default async function AdminVisitsPage({
  searchParams,
}: {
  searchParams: Promise<AdminSearchParams>;
}) {
  const user = await requireRole("admin", "/admin/visits");
  if (!hasAdminPermission(user.roles, user.permissions, "visit.view")) {
    redirect("/forbidden");
  }

  const params = await searchParams;
  const filters = {
    q: readParam(params.q),
    status: readEnumParam(params.status, visitStatuses),
    visitType: readEnumParam(params.type, visitTypes),
    staffId: readParam(params.staff),
    farmerCode: readParam(params.farmer),
    farmCode: readParam(params.farm),
    from: readParam(params.from, 10),
    to: readParam(params.to, 10),
    page: readPage(params.page),
  };

  const [result, staffResult] = await Promise.all([
    loadAdminVisits(filters),
    loadAdminStaff({
      q: "",
      employmentStatus: "active",
      page: 1,
    }),
  ]);
  const query = compactQuery({
    q: filters.q,
    status: filters.status,
    type: filters.visitType,
    staff: filters.staffId,
    farmer: filters.farmerCode,
    farm: filters.farmCode,
    from: filters.from,
    to: filters.to,
  });

  return (
    <VisitsTable
      result={result}
      filters={filters}
      query={query}
      staffOptions={
        staffResult.status === "ok" ? staffResult.rows : []
      }
    />
  );
}
