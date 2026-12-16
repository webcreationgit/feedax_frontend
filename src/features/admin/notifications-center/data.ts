import { loadAdminList, queryString } from "@/features/admin/data";
import type { AdminListResult } from "@/features/admin/types";
import { callLaravel } from "@/lib/auth/backend";
import { getSessionToken } from "@/lib/auth/session";

import type {
  AdminNotificationGroup,
  AdminNotificationItem,
  AdminSentNotification,
  AdminSentNotificationFilters,
} from "./types";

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

export async function loadNotificationRules(): Promise<AdminNotificationGroup[] | null> {
  const token = await getSessionToken();

  if (!token) return null;

  try {
    const { data } = await callLaravel<{ groups: AdminNotificationGroup[] }>(
      "/notifications/rules",
      { token },
    );

    return Array.isArray(data?.groups) ? data.groups : null;
  } catch {
    return null;
  }
}
