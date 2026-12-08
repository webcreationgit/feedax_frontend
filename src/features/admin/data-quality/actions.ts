"use server";

import { revalidatePath } from "next/cache";

import type { AdminActionResult } from "@/features/admin/types";
import { callLaravel, LaravelError } from "@/lib/auth/backend";
import { getSessionToken } from "@/lib/auth/session";

export async function reviewQualityFlagAction(
  id: number,
  status: "reviewed_ok" | "corrected" | "dismissed",
): Promise<AdminActionResult> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };

  try {
    const { message } = await callLaravel(`/data-quality-flags/${id}/review`, {
      method: "POST",
      token,
      body: { status },
    });
    revalidatePath("/admin/data-quality");
    return { success: true, message: message || "Flag reviewed." };
  } catch (error) {
    if (error instanceof LaravelError) return { success: false, message: error.message };
    return { success: false, message: "Failed to review flag." };
  }
}

export async function decideRecordRevisionAction(
  id: number,
  decision: "approve" | "reject",
): Promise<AdminActionResult> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };

  try {
    const { message } = await callLaravel(`/record-revisions/${id}/${decision}`, {
      method: "POST",
      token,
    });
    revalidatePath("/admin/data-quality/revisions");
    return { success: true, message: message || "Revision updated." };
  } catch (error) {
    if (error instanceof LaravelError) return { success: false, message: error.message };
    return { success: false, message: "Failed to update revision." };
  }
}
