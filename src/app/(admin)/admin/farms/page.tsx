import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { PageLoading } from "@/components/common/page-loading";
import { AdminFarmsView } from "@/features/admin/farms-view";
import { loadAdminFarms } from "@/features/admin/data";
import { loadRegions } from "@/features/admin/farmers/data";
import {
  compactQuery,
  readEnumParam,
  readPage,
  readParam,
  type AdminSearchParams,
} from "@/features/admin/params";
import { hasAdminPermission } from "@/features/navigation/admin-navigation";
import { requireRole } from "@/lib/auth/session";

export const instant = false;

export const metadata: Metadata = {
  title: "Farms · Admin",
  robots: { index: false, follow: false },
};

const farmStatuses = ["active", "inactive"] as const;
const farmTypes = ["dairy", "mixed", "calf_rearing", "other"] as const;

async function AdminFarmsData({
  filters,
  query,
}: {
  filters: Parameters<typeof loadAdminFarms>[0];
  query: ReturnType<typeof compactQuery>;
}) {
  const [result, regions] = await Promise.all([
    loadAdminFarms(filters),
    loadRegions(),
  ]);

  return (
    <AdminFarmsView result={result} filters={filters} query={query} regions={regions} />
  );
}

export default async function AdminFarmsPage({
  searchParams,
}: {
  searchParams: Promise<AdminSearchParams>;
}) {
  const user = await requireRole("admin", "/admin/farms");

  if (!hasAdminPermission(user.roles, user.permissions, "farm.view")) {
    redirect("/forbidden");
  }

  const params = await searchParams;
  const regionParam = readParam(params.region, 10);
  const filters = {
    q: readParam(params.q),
    farmStatus: readEnumParam(params.status, farmStatuses),
    farmType: readEnumParam(params.type, farmTypes),
    farmerCode: readParam(params.farmer),
    regionId: /^\d+$/.test(regionParam) ? regionParam : "",
    page: readPage(params.page),
  };
  const query = compactQuery({
    q: filters.q,
    status: filters.farmStatus,
    type: filters.farmType,
    farmer: filters.farmerCode,
    region: filters.regionId,
  });

  return (
    <Suspense fallback={<PageLoading />}>
      <AdminFarmsData filters={filters} query={query} />
    </Suspense>
  );
}
