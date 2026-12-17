import { dehydrate, HydrationBoundary } from "@tanstack/react-query";
import type { Metadata } from "next";
import { Suspense } from "react";

import { PageLoading } from "@/components/common/page-loading";

import { loadAdminAnimals, loadAnimalTypes } from "@/features/admin/animals/data";
import { loadAdminFarms } from "@/features/admin/data";
import {
  compactQuery,
  readEnumParam,
  readPage,
  readParam,
  type AdminSearchParams,
} from "@/features/admin/params";
import { FarmerAnimalsQueryView } from "@/features/farmer/farmer-animals-query-view";
import { requireRole } from "@/lib/auth/session";
import {
  makeQueryClient,
  QUERY_STALE_TIME_MS,
} from "@/lib/query/query-client";
import { queryKeys } from "@/lib/query/query-keys";

export const instant = false;

export const metadata: Metadata = {
  title: "My Animals · Farmer",
  robots: { index: false, follow: false },
};

const animalStatuses = ["active", "sold", "deceased", "transferred", "inactive"] as const;

export default async function FarmerAnimalsPage({
  searchParams,
}: {
  searchParams: Promise<AdminSearchParams>;
}) {
  const user = await requireRole("farmer", "/farmer/animals");

  const params = await searchParams;
  // Types are needed to validate the filter, then farms + animals load together.
  const types = await loadAnimalTypes();

  const filters = {
    q: readParam(params.q),
    farmCode: readParam(params.farm),
    animalType: readEnumParam(
      params.type,
      types.map((type) => type.code),
    ),
    animalStatus: readEnumParam(params.status, animalStatuses),
    gender: "",
    page: readPage(params.page),
  };
  const [farmsResult] = await Promise.all([
    loadAdminFarms({ q: "", farmStatus: "", farmType: "", page: 1 }),
  ]);
  const query = compactQuery({
    q: filters.q,
    farm: filters.farmCode,
    type: filters.animalType,
    status: filters.animalStatus,
  });

  // Prefetch the list so first paint already has rows; filter forms and pager
  // links navigate here and re-prefetch, while the browser cache makes
  // revisits instant and keeps background data fresh.
  const queryClient = makeQueryClient();
  await queryClient.prefetchQuery({
    queryKey: queryKeys.farmer.animals({
      q: filters.q,
      farmCode: filters.farmCode ?? "",
      animalType: filters.animalType,
      animalStatus: filters.animalStatus,
      page: filters.page,
    }),
    queryFn: () => loadAdminAnimals(filters),
    staleTime: QUERY_STALE_TIME_MS.interactive,
  });

  return (
    <Suspense fallback={<PageLoading />}>
    <HydrationBoundary state={dehydrate(queryClient)}>
      <FarmerAnimalsQueryView
        filters={filters}
        query={query}
        types={types}
        farms={farmsResult.status === "ok" ? farmsResult.rows : []}
        canCreate={user.roles.includes("farmer")}
      />
    </HydrationBoundary>
    </Suspense>
  );
}
