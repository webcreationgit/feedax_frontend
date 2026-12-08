"use server";

import { revalidatePath } from "next/cache";

import type { AdminActionResult } from "@/features/admin/types";
import { callLaravel, LaravelError } from "@/lib/auth/backend";
import { getSessionToken } from "@/lib/auth/session";

/** The farmer account that owns the authenticated session. */
async function currentFarmerCode(): Promise<string | null> {
  const token = await getSessionToken();
  if (!token) return null;

  try {
    const { data } = await callLaravel<{ farmer_code?: string | null }>("/auth/me", { token });
    return data?.farmer_code ?? null;
  } catch {
    return null;
  }
}

export async function createSupportTicketAction(
  formData: FormData,
): Promise<AdminActionResult> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };

  const farmerCode = await currentFarmerCode();
  if (!farmerCode) return { success: false, message: "No farmer profile is linked to this account." };

  const payload = {
    category_id: Number(formData.get("category_id") ?? 0),
    subject: String(formData.get("subject") ?? "").trim(),
    description: String(formData.get("description") ?? "").trim(),
    priority: String(formData.get("priority") ?? "normal"),
  };

  try {
    const { message } = await callLaravel("/farmers/" + encodeURIComponent(farmerCode) + "/support-tickets", {
      method: "POST",
      token,
      body: payload,
    });
    revalidatePath("/farmer/support");
    return { success: true, message: message || "Support ticket created." };
  } catch (error) {
    if (error instanceof LaravelError) return { success: false, message: error.message };
    return { success: false, message: "Failed to create the support ticket." };
  }
}

export async function replyToTicketAction(
  ticketId: number,
  message: string,
): Promise<AdminActionResult> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };

  try {
    const { message: response } = await callLaravel(`/support-tickets/${ticketId}/messages`, {
      method: "POST",
      token,
      body: { message },
    });
    revalidatePath("/farmer/support");
    return { success: true, message: response || "Reply sent." };
  } catch (error) {
    if (error instanceof LaravelError) return { success: false, message: error.message };
    return { success: false, message: "Failed to send the reply." };
  }
}

export async function submitSupportFeedbackAction(
  ticketId: number,
  rating: number,
  comments: string,
): Promise<AdminActionResult> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };

  try {
    const { message } = await callLaravel(`/support-tickets/${ticketId}/feedback`, {
      method: "POST",
      token,
      body: { rating, comments: comments || null },
    });
    revalidatePath("/farmer/support");
    return { success: true, message: message || "Thank you for your feedback." };
  } catch (error) {
    if (error instanceof LaravelError) return { success: false, message: error.message };
    return { success: false, message: "Failed to submit feedback." };
  }
}
