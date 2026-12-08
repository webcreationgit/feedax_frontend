import { loadAdminList, queryString } from "@/features/admin/data";
import type { AdminListResult } from "@/features/admin/types";

import type { AdminNotificationItem, AdminSentNotification, AdminSentNotificationFilters } from "./types";

export function loadNotificationsList(
  page: number,
): Promise<AdminListResult<AdminNotificationItem>> {
  const query = queryString({ page, per_page: 20 });
  return loadAdminList<AdminNotificationItem>(`/notifications?${query}`);
}

export function loadSentNotifications(
  filters: AdminSentNotificationFilters,
): Promise<AdminListResult<AdminSentNotification>> {
  const query = queryString({
    q: filters.q || undefined,
    notification_type: filters.notificationType || undefined,
    page: filters.page,
    per_page: 20,
  });
  return loadAdminList<AdminSentNotification>(`/notifications/sent?${query}`);
}
