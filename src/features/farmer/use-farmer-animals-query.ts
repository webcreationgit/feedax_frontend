"use client";

import { useQuery, type UseQueryResult } from "@tanstack/react-query";

import type { AdminAnimalRow } from "@/features/admin/animals/types";
import type { AdminListResult } from "@/features/admin/types";
import { BffError, fetchBff } from "@/lib/query/bff-client";
import { QUERY_STALE_TIME_MS } from "@/lib/query/query-client";
import {
  queryKeys,
  type FarmerAnimalListFilters,
} from "@/lib/query/query-keys";

/**
 * "My Animals" list with server-side search, filters and pagination.
 *
 * The server page prefetches the first filter combination into the
 * HydrationBoundary; the browser then owns refetches through the BFF proxy,
 * so typing a search or turning a page no longer reloads the whole route.
 */
export function useFarmerAnimals(
  filters: FarmerAnimalListFilters,
): UseQueryResult<AdminListResult<AdminAnimalRow>> {
  return useQuery({
    queryKey: queryKeys.farmer.animals(filters),
    queryFn: async (): Promise<AdminListResult<AdminAnimalRow>> => {
      const params = new URLSearchParams({
        page: String(filters.page),
      });

      if (filters.q) params.set("q", filters.q);
      if (filters.farmCode) params.set("farm", filters.farmCode);
      if (filters.animalType) params.set("type", filters.animalType);
      if (filters.animalStatus) params.set("status", filters.animalStatus);

      try {
        return await fetchBff<AdminListResult<AdminAnimalRow>>(
          `/api/bff/farmer/animals?${params.toString()}`,
        );
      } catch (error) {
        if (
          error instanceof BffError &&
          (error.status === 401 || error.status === 403)
        ) {
          return { status: "forbidden" };
        }

        return { status: "unavailable" };
      }
    },
    staleTime: QUERY_STALE_TIME_MS.interactive,
    placeholderData: (previous) => previous,
  });
}
