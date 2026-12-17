"use server";

import { revalidatePath } from "next/cache";

import type { AdminActionResult } from "@/features/admin/types";
import { callLaravel, LaravelError } from "@/lib/auth/backend";
import { getSessionToken } from "@/lib/auth/session";

export async function resolvePrivacyRequestAction(
  id: number,
  status: "completed" | "rejected",
): Promise<AdminActionResult> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };

  try {
    const { message } = await callLaravel(`/privacy-requests/${id}`, {
      method: "PATCH",
      token,
      body: { status },
    });
    revalidatePath("/admin/privacy");
    return { success: true, message: message || "Privacy request updated." };
  } catch (error) {
    if (error instanceof LaravelError) return { success: false, message: error.message };
    return { success: false, message: "Failed to update privacy request." };
  }
}
