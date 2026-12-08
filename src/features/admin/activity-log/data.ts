import { loadAdminList, queryString } from "@/features/admin/data";
import type { AdminListResult } from "@/features/admin/types";

import type { AdminActivityLogEntry, AdminActivityLogFilters } from "./types";

export function loadActivityLog(
  filters: AdminActivityLogFilters,
): Promise<AdminListResult<AdminActivityLogEntry>> {
  const query = queryString({
    q: filters.q || undefined,
    log_name: filters.logName || undefined,
    description: filters.description || undefined,
    causer_id: filters.causerId || undefined,
    subject_type: filters.subjectType || undefined,
    from: filters.from || undefined,
    to: filters.to || undefined,
    page: filters.page,
    per_page: 20,
  });

  return loadAdminList<AdminActivityLogEntry>(`/activity-logs?${query}`);
}
