"use server";

import { revalidatePath } from "next/cache";

import type { AdminActionResult } from "@/features/admin/types";
import { callLaravel, LaravelError } from "@/lib/auth/backend";
import { getSessionToken } from "@/lib/auth/session";

import type {
  AdminNotificationChannels,
  AdminNotificationRule,
  AdminNotificationTemplates,
  BroadcastPreviewPayload,
  EmailLogRow,
  NotificationBroadcastRow,
  NotificationPlatformStatus,
  NotificationScheduleRow,
  NotificationTemplateRow,
  SmsLogRow,
} from "./types";

function actionError<T = undefined>(
  error: unknown,
  fallback: string,
): AdminActionResult<T> {
  if (error instanceof LaravelError) {
    const firstFieldError = error.errors
      ? Object.values(error.errors).flat().find(Boolean)
      : undefined;
    return {
      success: false,
      message: firstFieldError || error.message || fallback,
      errors: error.errors,
    };
  }
  return { success: false, message: fallback };
}

export async function markAllNotificationsReadAction(): Promise<AdminActionResult> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };

  try {
    const { message } = await callLaravel("/notifications/read-all", {
      method: "POST",
      token,
    });
    revalidatePath("/admin/notifications/in-app-logs");
    return { success: true, message: message || "All notifications marked as read." };
  } catch (error) {
    return actionError(error, "Failed to mark notifications read.");
  }
}

export async function markNotificationReadAction(id: number): Promise<AdminActionResult> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };

  try {
    const { message } = await callLaravel(`/notifications/${id}/read`, {
      method: "POST",
      token,
    });
    revalidatePath("/admin/notifications/in-app-logs");
    return { success: true, message: message || "Notification marked as read." };
  } catch (error) {
    return actionError(error, "Failed to mark notification read.");
  }
}

export async function previewBroadcastAction(
  payload: Record<string, unknown>,
): Promise<AdminActionResult<BroadcastPreviewPayload>> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };

  try {
    const { data, message } = await callLaravel<BroadcastPreviewPayload>(
      "/notifications/broadcast/preview",
      { method: "POST", token, body: payload },
    );
    return {
      success: true,
      message: message || "Preview ready.",
      data: data ?? undefined,
    };
  } catch (error) {
    return actionError(error, "Failed to generate broadcast preview.");
  }
}

export async function submitBroadcastAction(
  payload: Record<string, unknown>,
  existingId?: number | null,
): Promise<
  AdminActionResult<{
    targets: number;
    sent?: number;
    broadcast: NotificationBroadcastRow;
  }>
> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };

  try {
    const path = existingId
      ? `/notifications/broadcasts/${existingId}`
      : "/notifications/broadcast";
    const method = existingId ? "PUT" : "POST";

    const { data, message } = await callLaravel<{
      targets: number;
      sent?: number;
      broadcast: NotificationBroadcastRow;
    }>(path, { method, token, body: payload });

    revalidatePath("/admin/notifications/broadcast");
    revalidatePath("/admin/notifications/sms-logs");
    revalidatePath("/admin/notifications/in-app-logs");
    revalidatePath("/admin/notifications/email-logs");
    revalidatePath("/admin/settings/notifications");

    return {
      success: true,
      message: message || "Broadcast saved.",
      data: data ?? undefined,
    };
  } catch (error) {
    return actionError(error, "Failed to submit broadcast.");
  }
}

export async function cancelBroadcastAction(
  broadcastId: number,
): Promise<AdminActionResult<NotificationBroadcastRow>> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };

  try {
    const { data, message } = await callLaravel<NotificationBroadcastRow>(
      `/notifications/broadcasts/${broadcastId}/cancel`,
      { method: "POST", token },
    );
    revalidatePath("/admin/notifications/broadcast");
    revalidatePath("/admin/settings/notifications");
    return {
      success: true,
      message: message || "Scheduled broadcast cancelled.",
      data: data ?? undefined,
    };
  } catch (error) {
    return actionError(error, "Failed to cancel scheduled broadcast.");
  }
}

export async function broadcastNotificationAction(
  _prevState: AdminActionResult | null,
  formData: FormData,
): Promise<AdminActionResult<{ targets: number; sent: number }>> {
  const audience = String(formData.get("audience") ?? "").trim();
  const codesRaw = String(formData.get("farmer_codes") ?? "").trim();
  const farmerCodes = codesRaw
    ? codesRaw
        .split(/[\s,]+/)
        .map((code) => code.trim())
        .filter(Boolean)
    : undefined;

  const res = await submitBroadcastAction({
    audience,
    ...(farmerCodes ? { farmer_codes: farmerCodes } : {}),
    staff_role: String(formData.get("staff_role") ?? "").trim() || undefined,
    notification_type: String(formData.get("notification_type") ?? "").trim(),
    title_ne: String(formData.get("title_ne") ?? "").trim(),
    title_en: String(formData.get("title_en") ?? "").trim() || undefined,
    message_ne: String(formData.get("message_ne") ?? "").trim(),
    message_en: String(formData.get("message_en") ?? "").trim() || undefined,
  });

  return {
    success: res.success,
    message: res.message,
    errors: res.errors,
    data: res.data
      ? { targets: res.data.targets, sent: res.data.sent ?? 0 }
      : undefined,
  };
}

export async function retrySmsLogAction(
  id: number,
): Promise<AdminActionResult<SmsLogRow>> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };

  try {
    const { data, message } = await callLaravel<SmsLogRow>(
      `/notifications/sms-logs/${id}/retry`,
      { method: "POST", token },
    );
    revalidatePath("/admin/notifications/sms-logs");
    return {
      success: true,
      message: message || "SMS retry attempted.",
      data: data ?? undefined,
    };
  } catch (error) {
    return actionError(error, "Failed to retry SMS.");
  }
}

export async function retryEmailLogAction(
  id: number,
): Promise<AdminActionResult<EmailLogRow>> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };

  try {
    const { data, message } = await callLaravel<EmailLogRow>(
      `/notifications/email-logs/${id}/retry`,
      { method: "POST", token },
    );
    revalidatePath("/admin/notifications/email-logs");
    return {
      success: true,
      message: message || "Email retry attempted.",
      data: data ?? undefined,
    };
  } catch (error) {
    return actionError(error, "Failed to retry email.");
  }
}

export async function updateNotificationPlatformAction(
  platform: "in_app" | "sms" | "sparrow" | "twilio" | "email",
  body: Record<string, unknown>,
): Promise<AdminActionResult<NotificationPlatformStatus>> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };

  try {
    const { data, message } = await callLaravel<NotificationPlatformStatus>(
      `/notifications/settings/platforms/${platform}`,
      { method: "PUT", token, body },
    );
    revalidatePath("/admin/settings/notifications");
    revalidatePath("/admin/notifications/broadcast");
    return {
      success: true,
      message: message || "Platform configuration saved.",
      data: data ?? undefined,
    };
  } catch (error) {
    return actionError(error, "Failed to save platform configuration.");
  }
}

export async function testNotificationPlatformAction(
  platform: "in_app" | "sparrow" | "twilio" | "email",
  body: Record<string, unknown>,
): Promise<AdminActionResult<{ platform?: NotificationPlatformStatus }>> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };

  try {
    const { data, message } = await callLaravel<{
      platform?: NotificationPlatformStatus;
    }>(`/notifications/settings/platforms/${platform}/test`, {
      method: "POST",
      token,
      body,
    });
    revalidatePath("/admin/settings/notifications");
    revalidatePath("/admin/notifications/sms-logs");
    revalidatePath("/admin/notifications/in-app-logs");
    revalidatePath("/admin/notifications/email-logs");
    return {
      success: true,
      message: message || "Test completed.",
      data: data ?? undefined,
    };
  } catch (error) {
    return actionError(error, "Test delivery failed.");
  }
}

export async function saveNotificationTemplateAction(
  body: Record<string, unknown>,
  templateId?: number | null,
): Promise<AdminActionResult<NotificationTemplateRow>> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };

  try {
    const path = templateId
      ? `/notifications/settings/templates/${templateId}`
      : "/notifications/settings/templates";
    const method = templateId ? "PUT" : "POST";
    const { data, message } = await callLaravel<NotificationTemplateRow>(path, {
      method,
      token,
      body,
    });
    revalidatePath("/admin/settings/notifications");
    revalidatePath("/admin/notifications/broadcast");
    return {
      success: true,
      message: message || "Template saved.",
      data: data ?? undefined,
    };
  } catch (error) {
    return actionError(error, "Failed to save template.");
  }
}

export async function testNotificationTemplateAction(
  templateId: number,
  body: Record<string, unknown>,
): Promise<AdminActionResult<Record<string, unknown>>> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };

  try {
    const { data, message } = await callLaravel<Record<string, unknown>>(
      `/notifications/settings/templates/${templateId}/test`,
      { method: "POST", token, body },
    );
    revalidatePath("/admin/notifications/sms-logs");
    revalidatePath("/admin/notifications/in-app-logs");
    revalidatePath("/admin/notifications/email-logs");
    return {
      success: true,
      message: message || "Test template delivered.",
      data: data ?? undefined,
    };
  } catch (error) {
    return actionError(error, "Failed to send test template.");
  }
}

export async function updateNotificationRuleAction(
  ruleKey: string,
  body: {
    enabled?: boolean;
    channels?: AdminNotificationChannels;
    templates?: AdminNotificationTemplates;
    template_key?: string | null;
    conditions?: Record<string, unknown>;
  },
): Promise<AdminActionResult<AdminNotificationRule>> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };

  try {
    const { data, message } = await callLaravel<AdminNotificationRule>(
      `/notifications/rules/${encodeURIComponent(ruleKey)}`,
      { method: "PUT", token, body },
    );
    revalidatePath("/admin/settings/notifications");
    return {
      success: true,
      message: message || "Automation rule updated.",
      data: data ?? undefined,
    };
  } catch (error) {
    return actionError(error, "Failed to update automation rule.");
  }
}

export async function updateNotificationRuleChannelsAction(
  ruleKey: string,
  channels: AdminNotificationChannels,
): Promise<AdminActionResult<AdminNotificationRule>> {
  return updateNotificationRuleAction(ruleKey, { channels });
}

export async function updateNotificationRuleTemplatesAction(
  ruleKey: string,
  templates: AdminNotificationTemplates,
): Promise<AdminActionResult<AdminNotificationRule>> {
  return updateNotificationRuleAction(ruleKey, { templates });
}

export async function saveNotificationScheduleAction(
  body: Record<string, unknown>,
  scheduleId?: number | null,
): Promise<AdminActionResult<NotificationScheduleRow>> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };

  try {
    const path = scheduleId
      ? `/notifications/settings/schedules/${scheduleId}`
      : "/notifications/settings/schedules";
    const method = scheduleId ? "PUT" : "POST";
    const { data, message } = await callLaravel<NotificationScheduleRow>(path, {
      method,
      token,
      body,
    });
    revalidatePath("/admin/settings/notifications");
    return {
      success: true,
      message: message || "Schedule saved.",
      data: data ?? undefined,
    };
  } catch (error) {
    return actionError(error, "Failed to save schedule.");
  }
}

export async function runNotificationScheduleNowAction(
  scheduleId: number,
): Promise<AdminActionResult<NotificationScheduleRow>> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };

  try {
    const { data, message } = await callLaravel<NotificationScheduleRow>(
      `/notifications/settings/schedules/${scheduleId}/run`,
      { method: "POST", token },
    );
    revalidatePath("/admin/settings/notifications");
    revalidatePath("/admin/notifications/sms-logs");
    revalidatePath("/admin/notifications/in-app-logs");
    return {
      success: true,
      message: message || "Schedule executed.",
      data: data ?? undefined,
    };
  } catch (error) {
    return actionError(error, "Failed to execute schedule.");
  }
}
