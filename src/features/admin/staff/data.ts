import { loadAdminItem } from "@/features/admin/data";
import type { AdminStaffDetail } from "@/features/admin/types";

export async function loadStaffDetail(id: number | string): Promise<AdminStaffDetail | null> {
  return loadAdminItem<AdminStaffDetail>(`/staff/${id}`);
}
