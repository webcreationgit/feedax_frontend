"use server";

import { revalidatePath } from "next/cache";

import type { AdminActionResult } from "@/features/admin/types";
import { callLaravel, LaravelError } from "@/lib/auth/backend";
import { getSessionToken } from "@/lib/auth/session";

import type {
  AdminNotificationChannels,
  AdminNotificationRule,
  AdminNotificationTemplates,
} from "./types";

export async function markAllNotificationsReadAction(): Promise<AdminActionResult> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };

  try {
    const { message } = await callLaravel("/notifications/read-all", {
      method: "POST",
      token,
    });
    revalidatePath("/admin/notifications");
    return { success: true, message: message || "All notifications marked as read." };
  } catch (error) {
    if (error instanceof LaravelError) return { success: false, message: error.message };
    return { success: false, message: "Failed to mark notifications read." };
  }
}

export async function broadcastNotificationAction(
  _prevState: AdminActionResult | null,
  formData: FormData,
): Promise<AdminActionResult<{ targets: number; sent: number }>> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };

  const audience = String(formData.get("audience") ?? "").trim();
  const codesRaw = String(formData.get("farmer_codes") ?? "").trim();
  const farmerCodes = codesRaw
    ? codesRaw
        .split(/[\s,]+/)
        .map((code) => code.trim())
        .filter(Boolean)
    : undefined;

  const body = {
    audience,
    ...(farmerCodes ? { farmer_codes: farmerCodes } : {}),
    staff_role: String(formData.get("staff_role") ?? "").trim() || undefined,
    notification_type: String(formData.get("notification_type") ?? "").trim(),
    title_ne: String(formData.get("title_ne") ?? "").trim(),
    title_en: String(formData.get("title_en") ?? "").trim() || undefined,
    message_ne: String(formData.get("message_ne") ?? "").trim(),
    message_en: String(formData.get("message_en") ?? "").trim() || undefined,
  };

  try {
    const { data, message } = await callLaravel<{ targets: number; sent: number }>(
      "/notifications/broadcast",
      { method: "POST", token, body },
    );
    revalidatePath("/admin/notifications");
    return {
      success: true,
      message:
        message ||
        `Broadcast sent to ${data?.sent ?? 0} of ${data?.targets ?? 0} recipients.`,
      data,
    };
  } catch (error) {
    if (error instanceof LaravelError) {
      return { success: false, message: error.message, errors: error.errors };
    }
    return { success: false, message: "Failed to send broadcast." };
  }
}

export async function updateNotificationRuleChannelsAction(
  ruleKey: string,
  channels: AdminNotificationChannels,
): Promise<AdminActionResult<AdminNotificationRule>> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };

  try {
    const { data, message } = await callLaravel<AdminNotificationRule>(
      `/notifications/rules/${encodeURIComponent(ruleKey)}`,
      { method: "PUT", token, body: { channels } },
    );
    revalidatePath("/admin/notifications");
    return {
      success: true,
      message: message || "Notification channels updated.",
      data: data ?? undefined,
    };
  } catch (error) {
    if (error instanceof LaravelError) {
      return { success: false, message: error.message, errors: error.errors };
    }
    return { success: false, message: "Failed to update notification channels." };
  }
}

export async function updateNotificationRuleTemplatesAction(
  ruleKey: string,
  templates: AdminNotificationTemplates,
): Promise<AdminActionResult<AdminNotificationRule>> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };

  try {
    const { data, message } = await callLaravel<AdminNotificationRule>(
      `/notifications/rules/${encodeURIComponent(ruleKey)}`,
      { method: "PUT", token, body: { templates } },
    );
    revalidatePath("/admin/notifications");
    return {
      success: true,
      message: message || "Notification templates saved.",
      data: data ?? undefined,
    };
  } catch (error) {
    if (error instanceof LaravelError) {
      return { success: false, message: error.message, errors: error.errors };
    }
    return { success: false, message: "Failed to save notification templates." };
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
    revalidatePath("/admin/notifications");
    return { success: true, message: message || "Notification marked as read." };
  } catch (error) {
    if (error instanceof LaravelError) return { success: false, message: error.message };
    return { success: false, message: "Failed to mark notification read." };
  }
}
