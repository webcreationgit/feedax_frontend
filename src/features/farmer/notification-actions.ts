"use server";

import { revalidatePath } from "next/cache";

import type { AdminActionResult } from "@/features/admin/types";
import { callLaravel, LaravelError } from "@/lib/auth/backend";
import { getSessionToken } from "@/lib/auth/session";

export async function markAllFarmerNotificationsReadAction(): Promise<AdminActionResult> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };

  try {
    const { message } = await callLaravel("/notifications/read-all", {
      method: "POST",
      token,
    });
    revalidatePath("/farmer/notifications");
    return { success: true, message: message || "All notifications marked as read." };
  } catch (error) {
    if (error instanceof LaravelError) return { success: false, message: error.message };
    return { success: false, message: "Failed to mark notifications read." };
  }
}

export async function markFarmerNotificationReadAction(id: number): Promise<AdminActionResult> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };

  try {
    const { message } = await callLaravel(`/notifications/${id}/read`, {
      method: "POST",
      token,
    });
    revalidatePath("/farmer/notifications");
    return { success: true, message: message || "Notification marked as read." };
  } catch (error) {
    if (error instanceof LaravelError) return { success: false, message: error.message };
    return { success: false, message: "Failed to mark notification read." };
  }
}
