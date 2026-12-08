export interface AdminNotificationItem {
  id: number;
  notification_type: string | null;
  title: string | null;
  message: string | null;
  read_at: string | null;
  created_at: string | null;
}

export interface AdminSentNotification extends AdminNotificationItem {
  recipient: { name: string | null; mobile: string | null } | null;
  deliveries: Array<{ channel: string; delivery_status: string }> | null;
}

export interface AdminSentNotificationFilters {
  q: string;
  notificationType: string;
  page: number;
}
