import { loadAdminItem, loadAdminList, queryString } from "@/features/admin/data";
import type { AdminListResult } from "@/features/admin/types";

import type { AdminFollowUpFilters, AdminFollowUpRow } from "./types";

export function loadAdminFollowUps(
  filters: AdminFollowUpFilters,
): Promise<AdminListResult<AdminFollowUpRow>> {
  const query = queryString({
    q: filters.q,
    status: filters.status,
    priority: filters.priority,
    staff_id: filters.staffId,
    farmer_code: filters.farmerCode,
    overdue: filters.overdueOnly ? "1" : undefined,
    page: filters.page,
    per_page: 20,
  });

  return loadAdminList<AdminFollowUpRow>(`/followups?${query}`);
}

export function loadFollowUpDetail(id: string | number): Promise<AdminFollowUpRow | null> {
  return loadAdminItem<AdminFollowUpRow>(`/followups/${id}`);
}
