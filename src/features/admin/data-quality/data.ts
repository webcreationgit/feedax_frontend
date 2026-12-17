import { loadAdminList, queryString } from "@/features/admin/data";
import type { AdminListResult, AdminRecordRevision } from "@/features/admin/types";

export function loadRecordRevisions(
  page: number,
  status = "",
): Promise<AdminListResult<AdminRecordRevision>> {
  const query = queryString({ page, status, per_page: 20 });
  return loadAdminList<AdminRecordRevision>(`/record-revisions?${query}`);
}
