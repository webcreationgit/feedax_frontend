"use server";

import { revalidatePath, updateTag } from "next/cache";

import type { AdminActionResult } from "@/features/admin/types";
import { callLaravel, LaravelError } from "@/lib/auth/backend";
import { getSessionToken } from "@/lib/auth/session";

import type { SystemSettingsPayload } from "./types";

const BOOL_KEYS = [
  "farmer_auto_id",
  "farmer_require_mobile_verification",
  "farmer_require_email",
  "farmer_require_address",
  "farm_auto_id",
  "animal_auto_id",
  "animal_auto_issue_qr",
  "feed_allow_custom_local",
  "milk_enable_other_session",
  "loyalty_enabled",
  "recognition_enabled",
  "reward_approval_required",
  "vaccination_reminder_enabled",
  "visit_reminder_enabled",
  "followup_reminder_enabled",
  "website_integration_enabled",
  "external_sync_enabled",
  "maintenance_mode",
] as const;

const INT_KEYS = [
  "feed_default_meals_per_day",
  "vaccination_reminder_days",
  "visit_reminder_days",
  "followup_reminder_days",
  "backup_retention_days",
] as const;

const STRING_KEYS = [
  "platform_name",
  "company_name",
  "company_phone",
  "company_email",
  "company_address",
  "company_website",
  "company_description",
  "timezone",
  "currency",
  "default_language",
  "farmer_default_language",
  "date_calendar",
  "farmer_id_prefix",
  "farmer_default_status",
  "farm_id_prefix",
  "animal_id_prefix",
  "animal_default_status",
  "qr_code_prefix",
  "feed_default_period",
  "milk_default_unit_label",
  "milk_fat_snf_mode",
  "milk_default_reporting_period",
  "recognition_criteria_en",
  "recognition_criteria_ne",
  "vaccination_template_en",
  "vaccination_template_ne",
  "visit_template_en",
  "visit_template_ne",
  "sms_provider",
  "sms_sender_id",
  "website_api_url",
  "external_accounting_system",
  "backup_schedule",
  "maintenance_message_en",
  "maintenance_message_ne",
] as const;

export async function updateSystemSettingsAction(
  _prevState: AdminActionResult<SystemSettingsPayload> | null,
  formData: FormData,
): Promise<AdminActionResult<SystemSettingsPayload>> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };

  const body: Record<string, unknown> = {};

  for (const key of STRING_KEYS) {
    if (!formData.has(key)) continue;
    const raw = String(formData.get(key) ?? "").trim();
    body[key] = raw === "" ? null : raw;
  }

  for (const key of BOOL_KEYS) {
    if (!formData.has(`${key}__present`)) continue;
    body[key] = formData.get(key) === "1" || formData.get(key) === "on";
  }

  for (const key of INT_KEYS) {
    if (!formData.has(key)) continue;
    const raw = String(formData.get(key) ?? "").trim();
    if (raw !== "") body[key] = Number(raw);
  }

  if (formData.has("feed_default_unit_id")) {
    const unitRaw = String(formData.get("feed_default_unit_id") ?? "").trim();
    body.feed_default_unit_id = unitRaw === "" ? null : Number(unitRaw);
  }

  if (formData.has("milk_low_production_threshold")) {
    const raw = String(formData.get("milk_low_production_threshold") ?? "").trim();
    if (raw !== "") body.milk_low_production_threshold = Number(raw);
  }

  try {
    const { data, message } = await callLaravel<SystemSettingsPayload>("/settings", {
      method: "PUT",
      token,
      body,
    });

    const touchesShell =
      "platform_name" in body ||
      "company_name" in body ||
      "default_language" in body ||
      "maintenance_mode" in body ||
      "maintenance_message_en" in body ||
      "maintenance_message_ne" in body;

    if (touchesShell) {
      revalidatePath("/admin", "layout");
      revalidatePath("/staff", "layout");
      revalidatePath("/farmer", "layout");
    } else {
      revalidatePath("/admin/settings", "page");
    }

    if ("feed_default_unit_id" in body || "feed_default_period" in body || "feed_default_meals_per_day" in body || "feed_allow_custom_local" in body) {
      revalidatePath("/admin/feed");
    }
    if ("milk_default_unit_label" in body || "milk_enable_other_session" in body || "milk_fat_snf_mode" in body || "milk_default_reporting_period" in body || "milk_low_production_threshold" in body) {
      revalidatePath("/admin/milk");
    }
    if ("loyalty_enabled" in body || "recognition_enabled" in body || "reward_approval_required" in body) {
      revalidatePath("/admin/loyalty");
    }
    if ("farmer_require_mobile_verification" in body) {
      updateTag("public-runtime-settings");
    }

    return {
      success: true,
      message: message || "Settings saved.",
      data: data ?? undefined,
    };
  } catch (error) {
    if (error instanceof LaravelError) {
      return { success: false, message: error.message, errors: error.errors };
    }
    return { success: false, message: "Failed to save settings." };
  }
}

export async function recordBackupSnapshotAction(): Promise<
  AdminActionResult<Record<string, unknown>>
> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };

  try {
    const { data, message } = await callLaravel<Record<string, unknown>>(
      "/settings/backup-snapshot",
      { method: "POST", token },
    );
    revalidatePath("/admin/settings");
    return {
      success: true,
      message: message || "Backup snapshot created.",
      data: data ?? undefined,
    };
  } catch (error) {
    if (error instanceof LaravelError) {
      return { success: false, message: error.message, errors: error.errors };
    }
    return { success: false, message: "Failed to create backup snapshot." };
  }
}

export async function enableTwoFactorAction(): Promise<
  AdminActionResult<{ secret: string; otpauth_uri: string }>
> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };

  try {
    const { data, message } = await callLaravel<{
      secret: string;
      otpauth_uri: string;
    }>("/auth/2fa/enable", { method: "POST", token });

    return {
      success: true,
      message: message || "Scan the key in your authenticator app and confirm a code.",
      data: data ?? undefined,
    };
  } catch (error) {
    if (error instanceof LaravelError) {
      return { success: false, message: error.message, errors: error.errors };
    }
    return { success: false, message: "Could not start two-factor setup." };
  }
}

export async function confirmTwoFactorAction(
  code: string,
): Promise<AdminActionResult<{ recovery_codes: string[] }>> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };

  try {
    const { data, message } = await callLaravel<{ recovery_codes: string[] }>(
      "/auth/2fa/confirm",
      { method: "POST", token, body: { code: code.trim() } },
    );

    revalidatePath("/admin", "layout");
    revalidatePath("/admin/settings");

    return {
      success: true,
      message: message || "Two-factor authentication enabled.",
      data: data ?? undefined,
    };
  } catch (error) {
    if (error instanceof LaravelError) {
      return { success: false, message: error.message, errors: error.errors };
    }
    return { success: false, message: "Invalid authentication code." };
  }
}

export async function disableTwoFactorAction(input: {
  code?: string;
  recovery_code?: string;
}): Promise<AdminActionResult> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };

  const body: Record<string, string> = {};
  if (input.code?.trim()) body.code = input.code.trim();
  if (input.recovery_code?.trim()) body.recovery_code = input.recovery_code.trim();

  try {
    const { message } = await callLaravel("/auth/2fa/disable", {
      method: "POST",
      token,
      body,
    });

    revalidatePath("/admin", "layout");
    revalidatePath("/admin/settings");

    return {
      success: true,
      message: message || "Two-factor authentication disabled.",
    };
  } catch (error) {
    if (error instanceof LaravelError) {
      return { success: false, message: error.message, errors: error.errors };
    }
    return { success: false, message: "Could not disable two-factor authentication." };
  }
}
