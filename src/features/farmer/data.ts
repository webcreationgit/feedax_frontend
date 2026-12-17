import { cache } from "react";

import { loadAdminList } from "@/features/admin/data";
import type { AdminFarmerRow } from "@/features/admin/types";

/**
 * The farmer's own profile row. A farmer account only receives its own record
 * from `/farmers`, so a single row is the only safe match.
 */
export const loadFarmerProfile = cache(async (): Promise<AdminFarmerRow | null> => {
  // A farmer account only receives its own row, so one record is enough.
  const result = await loadAdminList<AdminFarmerRow>("/farmers?per_page=1");

  if (result.status !== "ok" || result.rows.length !== 1) return null;

  return result.rows[0];
});
