"use client";

import { useQuery, type UseQueryResult } from "@tanstack/react-query";

import type { AdminListResult } from "@/features/admin/types";
import { BffError, fetchBff } from "@/lib/query/bff-client";
import { QUERY_STALE_TIME_MS } from "@/lib/query/query-client";
import {
  queryKeys,
  type AdminFarmerListFilters,
} from "@/lib/query/query-keys";

import type { AdminFarmerRow } from "./types";

/**
 * Admin farmer directory with server-side search, filters and pagination.
 *
 * The page prefetches the active filter combination into the
 * HydrationBoundary; the browser owns refetches through the BFF proxy, so
 * revisiting a filter combination is instant and stale pages refresh in the
 * background without a full route reload.
 */
export function useAdminFarmers(
  filters: AdminFarmerListFilters,
): UseQueryResult<AdminListResult<AdminFarmerRow>> {
  return useQuery({
    queryKey: queryKeys.admin.farmers({
      ...filters,
      countryCode:
        typeof document === "undefined"
          ? "ALL"
          : document.cookie
              .split("; ")
              .find((row) => row.startsWith("feedax_admin_country="))
              ?.split("=")[1] || "ALL",
    }),
    queryFn: async (): Promise<AdminListResult<AdminFarmerRow>> => {
      const params = new URLSearchParams({
        page: String(filters.page),
      });

      if (filters.q) params.set("q", filters.q);
      if (filters.membershipStatus) {
        params.set("membership", filters.membershipStatus);
      }
      if (filters.farmerType) params.set("type", filters.farmerType);

      try {
        return await fetchBff<AdminListResult<AdminFarmerRow>>(
          `/api/bff/admin/farmers?${params.toString()}`,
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
