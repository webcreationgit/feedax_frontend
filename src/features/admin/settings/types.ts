import type { DateCalendarMode } from "@/lib/i18n/bs-date";

export interface SystemSettingsMap {
  // 1. General
  platform_name: string;
  company_name: string;
  company_logo_path: string | null;
  has_company_logo?: boolean;
  company_phone: string | null;
  company_email: string | null;
  company_address: string | null;
  company_website: string | null;
  company_description: string | null;
  timezone: "Asia/Kathmandu";
  currency: "NPR";

  // 2. Language & Display
  default_language: "ne" | "en";
  farmer_default_language: "ne" | "en";
  date_calendar: DateCalendarMode;

  // 3. Farmer Registration
  farmer_id_prefix: string;
  farmer_auto_id: boolean;
  farmer_default_status: "pending" | "active";
  farmer_require_mobile_verification: boolean;
  farmer_require_email: boolean;
  farmer_require_address: boolean;

  // 4. Farm & Animal
  farm_id_prefix: string;
  farm_auto_id: boolean;
  animal_id_prefix: string;
  animal_auto_id: boolean;
  animal_default_status: "active" | "inactive";
  animal_auto_issue_qr: boolean;
  qr_code_prefix: string;

  // 5. Feed & Measurement
  feed_default_unit_id: number | null;
  feed_default_period: "per_feeding" | "per_day";
  feed_default_meals_per_day: number;
  feed_allow_custom_local: boolean;

  // 6. Milk Production
  milk_default_unit_label: "Litre" | "Kg";
  milk_enable_other_session: boolean;
  milk_fat_snf_mode: "optional" | "required" | "hidden";
  milk_default_reporting_period: "daily" | "weekly" | "15_day" | "monthly";
  milk_low_production_threshold: number;

  // 7. Loyalty & Recognition
  loyalty_enabled: boolean;
  recognition_enabled: boolean;
  reward_approval_required: boolean;
  recognition_criteria_en: string | null;
  recognition_criteria_ne: string | null;

  // 8. Notification & Integration Config (Settings only — features built later)
  vaccination_reminder_enabled: boolean;
  vaccination_reminder_days: number;
  visit_reminder_enabled: boolean;
  visit_reminder_days: number;
  followup_reminder_enabled: boolean;
  followup_reminder_days: number;
  vaccination_template_en: string | null;
  vaccination_template_ne: string | null;
  visit_template_en: string | null;
  visit_template_ne: string | null;
  sms_provider: "disabled" | "log" | "sparrow_sms" | "twilio";
  sms_sender_id: string | null;
  website_integration_enabled: boolean;
  website_api_url: string | null;
  external_accounting_system: string | null;
  external_sync_enabled: boolean;

  // 9. Data & System
  backup_schedule: "daily" | "weekly" | "manual";
  backup_retention_days: number;
  last_backup_at: string | null;
  maintenance_mode: boolean;
  maintenance_message_en: string | null;
  maintenance_message_ne: string | null;
}

export interface SystemInfoData {
  app_name: string;
  app_version: string;
  laravel_version: string;
  php_version: string;
  environment: string;
  timezone: string;
  currency: string;
  database_connection: string;
  sms_driver: string;
  server_time: string;
}

export interface SystemSettingsPayload {
  settings: SystemSettingsMap;
  system_info: SystemInfoData;
}

export interface DisplayRuntimeSettings {
  platform_name: string;
  company_name: string;
  has_company_logo: boolean;
  timezone: "Asia/Kathmandu";
  currency: "NPR";
  default_language: "ne" | "en";
  farmer_default_language: "ne" | "en";
  date_calendar: DateCalendarMode;
  farmer_require_mobile_verification: boolean;
  feed_default_unit_id: number | null;
  feed_default_period: "per_feeding" | "per_day";
  feed_default_meals_per_day: number;
  feed_allow_custom_local: boolean;
  milk_default_unit_label: "Litre" | "Kg";
  milk_enable_other_session: boolean;
  milk_fat_snf_mode: "optional" | "required" | "hidden";
  milk_default_reporting_period: "daily" | "weekly" | "15_day" | "monthly";
  milk_low_production_threshold: number;
  loyalty_enabled: boolean;
  recognition_enabled: boolean;
  maintenance_mode: boolean;
  maintenance_message_en: string | null;
  maintenance_message_ne: string | null;
}
