"use server";

import { revalidatePath } from "next/cache";

import type { AdminActionResult } from "@/features/admin/types";
import { callLaravel, LaravelError } from "@/lib/auth/backend";
import { getSessionToken } from "@/lib/auth/session";

export async function updateSupportTicketAction(
  id: number,
  status: string,
  resolutionSummary?: string,
): Promise<AdminActionResult> {
  return patchSupportTicket(id, {
    status,
    resolution_summary: resolutionSummary?.trim() || undefined,
  });
}

export async function triageSupportTicketAction(
  id: number,
  _prevState: AdminActionResult | null,
  formData: FormData,
): Promise<AdminActionResult> {
  const assigneeRaw = String(formData.get("assigned_to_user_id") ?? "").trim();

  return patchSupportTicket(id, {
    status: String(formData.get("status") ?? "").trim() || undefined,
    priority: String(formData.get("priority") ?? "").trim() || undefined,
    assigned_to_user_id: assigneeRaw ? Number(assigneeRaw) : null,
    resolution_summary: String(formData.get("resolution_summary") ?? "").trim() || undefined,
  });
}

async function patchSupportTicket(
  id: number,
  body: Record<string, unknown>,
): Promise<AdminActionResult> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };

  try {
    const { message } = await callLaravel(`/support-tickets/${id}`, {
      method: "PATCH",
      token,
      body,
    });
    revalidatePath("/admin/support");
    revalidatePath(`/admin/support/${id}`);
    return { success: true, message: message || "Ticket updated." };
  } catch (error) {
    if (error instanceof LaravelError) return { success: false, message: error.message };
    return { success: false, message: "Failed to update ticket." };
  }
}

export async function createSupportCategoryAction(
  _prevState: AdminActionResult | null,
  formData: FormData,
): Promise<AdminActionResult> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };

  try {
    const { message } = await callLaravel("/support-categories", {
      method: "POST",
      token,
      body: {
        name_ne: String(formData.get("name_ne") ?? "").trim(),
        name_en: String(formData.get("name_en") ?? "").trim() || undefined,
        default_department: String(formData.get("default_department") ?? "").trim() || undefined,
        is_active: true,
      },
    });
    revalidatePath("/admin/support");
    return { success: true, message: message || "Support category created." };
  } catch (error) {
    if (error instanceof LaravelError) {
      return { success: false, message: error.message, errors: error.errors };
    }
    return { success: false, message: "Failed to create support category." };
  }
}

export async function updateSupportCategoryAction(
  categoryId: number,
  _prevState: AdminActionResult | null,
  formData: FormData,
): Promise<AdminActionResult> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };

  try {
    const { message } = await callLaravel(`/support-categories/${categoryId}`, {
      method: "PATCH",
      token,
      body: {
        name_ne: String(formData.get("name_ne") ?? "").trim(),
        name_en: String(formData.get("name_en") ?? "").trim() || null,
        default_department:
          String(formData.get("default_department") ?? "").trim() || null,
        is_active: formData.get("is_active") === "1",
      },
    });
    revalidatePath("/admin/support");
    return { success: true, message: message || "Support category updated." };
  } catch (error) {
    if (error instanceof LaravelError) {
      return { success: false, message: error.message, errors: error.errors };
    }
    return { success: false, message: "Failed to update support category." };
  }
}

export async function replySupportTicketAction(
  id: number,
  _prevState: AdminActionResult | null,
  formData: FormData,
): Promise<AdminActionResult> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };

  const messageText = String(formData.get("message") ?? "").trim();
  const isInternal = formData.get("is_internal_note") === "on";

  if (!messageText) {
    return { success: false, message: "Message cannot be empty." };
  }

  try {
    const { message } = await callLaravel(`/support-tickets/${id}/messages`, {
      method: "POST",
      token,
      body: {
        message: messageText,
        is_internal_note: isInternal,
      },
    });
    revalidatePath(`/admin/support/${id}`);
    return { success: true, message: message || "Reply posted." };
  } catch (error) {
    if (error instanceof LaravelError) return { success: false, message: error.message };
    return { success: false, message: "Failed to post message." };
  }
}
