export interface AdminNotificationItem {
  id: number;
  notification_type: string | null;
  category?: string | null;
  source_module?: string | null;
  template_key?: string | null;
  broadcast_id?: number | null;
  title: string | null;
  message: string | null;
  related_entity_type?: string | null;
  related_entity_id?: number | null;
  read_at: string | null;
  created_at: string | null;
}

export interface AdminSentNotification extends AdminNotificationItem {
  recipient: {
    id?: number | null;
    name: string | null;
    farmer_code?: string | null;
    mobile: string | null;
    email?: string | null;
  } | null;
  deliveries: Array<{
    channel: string;
    delivery_status: string;
    sent_at?: string | null;
    delivered_at?: string | null;
  }> | null;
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
  trigger_event?: string;
  category?: string;
  source_module?: string;
  template_key?: string;
  name: string;
  description: string;
  recipient: string;
  recipient_label: string;
  placeholders: string[];
  enabled?: boolean;
  conditions?: Record<string, unknown>;
  schedule_code?: string | null;
  channels: AdminNotificationChannels;
  templates: AdminNotificationTemplates;
}

export interface AdminNotificationGroup {
  key: string;
  name: string;
  description: string;
  rules: AdminNotificationRule[];
}

export interface NotificationPlatformCountry {
  id: number;
  code: string;
  name_en: string;
  name_ne: string | null;
  calling_code: string;
  sms_provider: string | null;
  is_active: boolean;
  timezone: string | null;
}

export interface InAppPlatformConfig {
  key: "in_app";
  channel: "in_app";
  name: string;
  enabled: boolean;
  configured: boolean;
  mode: string;
  configuration_errors: string[];
  last_tested_at: string | null;
  last_test_status: string | null;
  last_test_message: string | null;
}

export interface SmsPlatformConfig {
  id?: number;
  key: "sparrow" | "twilio";
  channel: "sms";
  code?: string;
  name: string;
  driver?: string;
  sender_id?: string | null;
  from_number?: string | null;
  messaging_service_sid?: string | null;
  cost_per_sms?: number | null;
  enabled: boolean;
  is_active?: boolean;
  has_credentials?: boolean;
  configured: boolean;
  mode: string;
  country_codes?: string[];
  credential_fields?: {
    has_token?: boolean;
    has_account_sid?: boolean;
    has_auth_token?: boolean;
    has_from?: boolean;
  };
  configuration_errors: string[];
  last_tested_at?: string | null;
  last_test_status?: string | null;
  last_test_message?: string | null;
}

export interface EmailPlatformConfig {
  key: "email";
  channel: "email";
  name: string;
  enabled: boolean;
  configured: boolean;
  mode: string;
  mailer: string;
  available_mailers: string[];
  host: string;
  port: number;
  scheme: string;
  provider_enabled: boolean;
  providers: Record<string, boolean>;
  has_username: boolean;
  has_password: boolean;
  from_address: string;
  from_name: string;
  configuration_errors: string[];
  last_tested_at: string | null;
  last_test_status: string | null;
  last_test_message: string | null;
}

export interface NotificationPlatformStatus {
  sms_enabled: boolean;
  otp_safety: {
    mobile_verification_required: boolean;
    passwordless_active_users: number;
    password_login_available: boolean;
  };
  countries: NotificationPlatformCountry[];
  platforms: {
    in_app: InAppPlatformConfig;
    sparrow: SmsPlatformConfig;
    twilio: SmsPlatformConfig;
    email: EmailPlatformConfig;
  };
  enabled_channels: AdminNotificationChannels;
}

export interface NotificationTemplateRow {
  id: number;
  code: string;
  name: string;
  category: string;
  channels: Array<"in_app" | "sms" | "email"> | null;
  title_ne: string | null;
  title_en: string | null;
  body_ne: string;
  body_en: string | null;
  email_subject_ne: string | null;
  email_subject_en: string | null;
  email_body_ne: string | null;
  email_body_en: string | null;
  variables: string[] | null;
  description: string | null;
  is_active: boolean;
  is_system: boolean;
}

export interface NotificationScheduleRow {
  id: number;
  code: string;
  name: string;
  target_type: "automation" | "broadcast";
  automation_event: string | null;
  broadcast_id: number | null;
  schedule_type: "one_time" | "recurring";
  run_at: string | null;
  time_of_day: string | null;
  recurrence_type: "daily" | "every_15_days" | "weekly" | "monthly" | null;
  interval_days: number | null;
  reminder_offset_days: number | null;
  timezone: string;
  is_active: boolean;
  next_run_at: string | null;
  last_run_at: string | null;
  last_run_status: string | null;
  last_run_summary: string | null;
  broadcast?: NotificationBroadcastRow | null;
}

export interface NotificationSettingsBootstrap {
  platform: NotificationPlatformStatus;
  templates: NotificationTemplateRow[];
  automations: AdminNotificationRule[];
  rule_groups: AdminNotificationGroup[];
  schedules: NotificationScheduleRow[];
}

export interface BroadcastFarmerOption {
  farmer_code: string;
  full_name: string;
  mobile: string | null;
  email: string | null;
  country_code: string | null;
}

export interface BroadcastStaffOption {
  user_id: number;
  employee_code: string;
  name: string;
  designation: string | null;
  mobile: string | null;
  email: string | null;
  roles: string[];
}

export interface BroadcastMetaPayload {
  enabled_channels: AdminNotificationChannels;
  platforms: NotificationPlatformStatus["platforms"];
  templates: NotificationTemplateRow[];
  countries: NotificationPlatformCountry[];
  regions: Array<{
    id: number;
    parent_id: number | null;
    level: string;
    name_en: string;
    name_ne: string | null;
  }>;
  roles: string[];
  subscription_plans: Array<{
    id: number;
    code: string;
    name: string;
    name_ne: string | null;
    currency: string;
  }>;
  farmers?: BroadcastFarmerOption[];
  staff_members?: BroadcastStaffOption[];
}

export interface BroadcastPreviewPayload {
  recipient_count: number;
  too_large: boolean;
  channels: string[];
  eligible_by_channel: {
    in_app: number;
    sms: number;
    email: number;
  };
  estimated_segments: number;
  estimated_costs?: Record<string, number>;
  segments_per_message_ne: number;
  segments_per_message_en: number;
  estimated_cost: number | null;
  sample_recipients: Array<{
    id: number;
    name: string;
    farmer_code: string | null;
    mobile: string | null;
    email: string | null;
  }>;
  rendered_preview: {
    ne: { title: string; email_subject: string; message: string };
    en: { title: string; email_subject: string; message: string };
  };
}

export interface NotificationBroadcastRow {
  id: number;
  title: string;
  template_key: string | null;
  notification_type: string;
  channels: string[] | null;
  title_ne: string;
  title_en: string | null;
  email_subject_ne: string | null;
  email_subject_en: string | null;
  message_ne: string;
  message_en: string | null;
  audience_type: string;
  audience_filters: Record<string, unknown> | null;
  status:
    | "draft"
    | "scheduled"
    | "processing"
    | "sent"
    | "partially_failed"
    | "cancelled"
    | "failed";
  scheduled_at: string | null;
  sent_at: string | null;
  timezone: string;
  recipient_count: number;
  in_app_sent: number;
  sms_sent: number;
  email_sent: number;
  failed_count: number;
  estimated_segments: number;
  estimated_costs?: Record<string, number>;
  estimated_cost: number | null;
  created_at: string | null;
  created_by?: { id: number; name: string } | null;
}

export interface BroadcastSummary {
  total: number;
  sent: number;
  scheduled: number;
  draft: number;
  in_app_delivered: number;
  sms_delivered: number;
  email_delivered: number;
}

export interface SmsLogRow {
  id: number;
  recipient_name: string | null;
  farmer_code: string | null;
  mobile: string;
  country_code: string | null;
  provider: string;
  template_key: string | null;
  purpose: string | null;
  message: string;
  status: string;
  delivery_stage: "confirmed_delivered" | "provider_accepted" | "failed" | "queued";
  segment_count: number;
  cost: number | null;
  attempts: number;
  can_retry: boolean;
  provider_reference: string | null;
  provider_response: Record<string, unknown> | null;
  error_message: string | null;
  sent_at: string | null;
  delivered_at: string | null;
  failed_at: string | null;
  created_at: string | null;
}

export interface SmsLogSummary {
  total: number;
  provider_accepted: number;
  confirmed_delivered: number;
  pending: number;
  failed: number;
  retryable_failed: number;
  total_segments: number;
  cost_totals: { currency: string; source: "provider" | "estimate"; amount: number }[];
}

export interface InAppLogSummary {
  total: number;
  read: number;
  unread: number;
  scope: "all" | "own";
}

export interface EmailLogRow {
  id: number;
  recipient_name: string | null;
  farmer_code: string | null;
  email: string;
  subject: string;
  body: string;
  template_key: string | null;
  notification_type: string | null;
  provider: string;
  status: string;
  delivery_stage: "confirmed_delivered" | "transport_accepted" | "failed" | "queued";
  attempts: number;
  can_retry: boolean;
  provider_reference: string | null;
  error_message: string | null;
  sent_at: string | null;
  delivered_at: string | null;
  failed_at: string | null;
  created_at: string | null;
}

export interface EmailLogSummary {
  total: number;
  sent_accepted: number;
  confirmed_delivered: number;
  pending: number;
  failed: number;
  retryable_failed: number;
}

export interface PaginatedLogsResult<T, S> {
  status: "ok" | "forbidden" | "unavailable";
  rows: T[];
  total: number;
  page: number;
  lastPage: number;
  summary: S | null;
}
