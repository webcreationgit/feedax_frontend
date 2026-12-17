import type { Metadata } from "next";

import {
  compactQuery,
  readEnumParam,
  readPage,
  readParam,
  type AdminSearchParams,
} from "@/features/admin/params";
import { loadAdminVisits } from "@/features/admin/visits/data";
import { VisitsTable } from "@/features/admin/visits/visits-table";
import { requirePermission } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = {
  title: "Farm Visits · Staff",
  robots: { index: false, follow: false },
};

const visitStatuses = ["scheduled", "completed", "missed", "cancelled"] as const;
const visitTypes = ["routine", "followup", "complaint", "training", "trial"] as const;

export default async function StaffVisitsPage({
  searchParams,
}: {
  searchParams: Promise<AdminSearchParams>;
}) {
  await requirePermission("staff", "/staff/visits", "visit.view");

  const params = await searchParams;
  const filters = {
    q: readParam(params.q),
    status: readEnumParam(params.status, visitStatuses),
    visitType: readEnumParam(params.type, visitTypes),
    page: readPage(params.page),
  };

  const result = await loadAdminVisits(filters);
  const query = compactQuery({
    q: filters.q,
    status: filters.status,
    type: filters.visitType,
  });

  return <VisitsTable result={result} filters={filters} query={query} basePath="/staff/visits" />;
}
