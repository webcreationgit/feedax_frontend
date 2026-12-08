import {
  loadAdminArray,
  loadAdminItem,
  loadAdminList,
  queryString,
} from "@/features/admin/data";
import type { AdminListResult } from "@/features/admin/types";

import type {
  AdminSupportCategory,
  AdminSupportFilters,
  AdminSupportMessage,
  AdminSupportTicket,
} from "./types";

export function loadSupportTickets(
  filters: AdminSupportFilters,
): Promise<AdminListResult<AdminSupportTicket>> {
  const query = queryString({
    q: filters.q,
    status: filters.status,
    priority: filters.priority,
    category_id: filters.categoryId || undefined,
    assigned_to_user_id: filters.assigneeUserId || undefined,
    overdue: filters.overdueOnly ? 1 : undefined,
    page: filters.page,
    per_page: 20,
  });

  return loadAdminList<AdminSupportTicket>(`/support-tickets?${query}`);
}

export function loadSupportCategories(): Promise<AdminSupportCategory[]> {
  return loadAdminArray<AdminSupportCategory>("/support-categories");
}

export function loadSupportTicketDetail(
  id: number | string,
): Promise<AdminSupportTicket | null> {
  return loadAdminItem<AdminSupportTicket>(`/support-tickets/${id}`);
}

export function loadSupportTicketMessages(
  id: number | string,
): Promise<AdminSupportMessage[]> {
  return loadAdminArray<AdminSupportMessage>(`/support-tickets/${id}/messages`);
}
