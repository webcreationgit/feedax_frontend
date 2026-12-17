import { dehydrate, HydrationBoundary } from "@tanstack/react-query";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { PageLoading } from "@/components/common/page-loading";
import { AdminFarmersQueryTable } from "@/features/admin/admin-farmers-query-table";
import { loadAdminFarmers } from "@/features/admin/data";
import {
  compactQuery,
  readEnumParam,
  readPage,
  readParam,
  type AdminSearchParams,
} from "@/features/admin/params";
import { hasAdminPermission } from "@/features/navigation/admin-navigation";
import { requireRole } from "@/lib/auth/session";
import {
  makeQueryClient,
  QUERY_STALE_TIME_MS,
} from "@/lib/query/query-client";
import { queryKeys } from "@/lib/query/query-keys";

export const instant = false;

export const metadata: Metadata = {
  title: "Farmers · Admin",
  robots: { index: false, follow: false },
};

const membershipStatuses = [
  "pending",
  "active",
  "suspended",
  "inactive",
  "closed",
] as const;
const farmerTypes = ["feedax", "non_feedax", "unknown"] as const;

export default async function AdminFarmersPage({
  searchParams,
}: {
  searchParams: Promise<AdminSearchParams>;
}) {
  const user = await requireRole("admin", "/admin/farmers");

  if (!hasAdminPermission(user.roles, user.permissions, "farmer.view")) {
    redirect("/forbidden");
  }

  const params = await searchParams;
  const filters = {
    q: readParam(params.q),
    membershipStatus: readEnumParam(params.membership, membershipStatuses),
    farmerType: readEnumParam(params.type, farmerTypes),
    page: readPage(params.page),
  };
  const query = compactQuery({
    q: filters.q,
    membership: filters.membershipStatus,
    type: filters.farmerType,
  });

  // Prefetch the active filter combination so first paint has rows; later
  // refetches are owned by TanStack Query through the BFF proxy.
  const queryClient = makeQueryClient();
  await queryClient.prefetchQuery({
    queryKey: queryKeys.admin.farmers(filters),
    queryFn: () => loadAdminFarmers(filters),
    staleTime: QUERY_STALE_TIME_MS.interactive,
  });

  return (
    <Suspense fallback={<PageLoading />}>
      <HydrationBoundary state={dehydrate(queryClient)}>
        <AdminFarmersQueryTable filters={filters} query={query} />
      </HydrationBoundary>
    </Suspense>
  );
}
