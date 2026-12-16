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

export interface AdminNotificationChannels {
  in_app: boolean;
  email: boolean;
  sms: boolean;
}

export interface AdminNotificationInAppTemplate {
  title_ne: string;
  title_en: string;
  body_ne: string;
  body_en: string;
}

export interface AdminNotificationEmailTemplate {
  subject_ne: string;
  subject_en: string;
  body_ne: string;
  body_en: string;
}

export interface AdminNotificationSmsTemplate {
  body_ne: string;
  body_en: string;
}

export interface AdminNotificationTemplates {
  in_app: AdminNotificationInAppTemplate;
  email: AdminNotificationEmailTemplate;
  sms: AdminNotificationSmsTemplate;
}

export interface AdminNotificationRule {
  key: string;
  name: string;
  description: string;
  recipient: string;
  recipient_label: string;
  placeholders: string[];
  channels: AdminNotificationChannels;
  templates: AdminNotificationTemplates;
}

export interface AdminNotificationGroup {
  key: string;
  name: string;
  description: string;
  rules: AdminNotificationRule[];
}
