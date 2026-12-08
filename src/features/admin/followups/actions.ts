"use server";

import { revalidatePath } from "next/cache";

import type { AdminActionResult } from "@/features/admin/types";
import { callLaravel, LaravelError } from "@/lib/auth/backend";
import { getSessionToken } from "@/lib/auth/session";

import type { AdminFollowUpRow } from "./types";

export async function createFollowUpAction(
  _prevState: AdminActionResult<AdminFollowUpRow> | null,
  formData: FormData,
): Promise<AdminActionResult<AdminFollowUpRow>> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };

  const assignedStaffId = String(formData.get("assigned_staff_id") ?? "").trim();
  const relatedVisitId = String(formData.get("related_visit_id") ?? "").trim();
  const body = {
    farmer_code: String(formData.get("farmer_code") ?? "").trim(),
    farm_code: String(formData.get("farm_code") ?? "").trim() || undefined,
    ...(assignedStaffId ? { assigned_staff_id: Number(assignedStaffId) } : {}),
    ...(relatedVisitId ? { related_visit_id: Number(relatedVisitId) } : {}),
    title: String(formData.get("title") ?? "").trim(),
    description: String(formData.get("description") ?? "").trim() || undefined,
    due_date: String(formData.get("due_date") ?? "").trim(),
    priority: String(formData.get("priority") ?? "").trim() || "normal",
  };

  try {
    const { data, message } = await callLaravel<AdminFollowUpRow>("/followups", {
      method: "POST",
      token,
      body,
    });
    revalidatePath("/admin/followups");
    revalidatePath("/staff/followups");
    return { success: true, message: message || "Follow-up created.", data };
  } catch (error) {
    if (error instanceof LaravelError) {
      return { success: false, message: error.message, errors: error.errors };
    }
    return { success: false, message: "Failed to create follow-up." };
  }
}

export async function updateFollowUpAction(
  id: number,
  _prevState: AdminActionResult<AdminFollowUpRow> | null,
  formData: FormData,
): Promise<AdminActionResult<AdminFollowUpRow>> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };

  const body: Record<string, unknown> = {};
  for (const key of ["title", "description", "due_date", "priority"]) {
    const value = String(formData.get(key) ?? "").trim();
    if (value) body[key] = value;
  }
  const assignedStaffId = String(formData.get("assigned_staff_id") ?? "").trim();
  if (assignedStaffId) body.assigned_staff_id = Number(assignedStaffId);

  try {
    const { data, message } = await callLaravel<AdminFollowUpRow>(`/followups/${id}`, {
      method: "PATCH",
      token,
      body,
    });
    revalidatePath("/admin/followups");
    revalidatePath(`/admin/followups/${id}`);
    revalidatePath("/staff/followups");
    revalidatePath(`/staff/followups/${id}`);
    return { success: true, message: message || "Follow-up updated.", data };
  } catch (error) {
    if (error instanceof LaravelError) {
      return { success: false, message: error.message, errors: error.errors };
    }
    return { success: false, message: "Failed to update follow-up." };
  }
}

export async function transitionFollowUpAction(
  id: number,
  action: "start" | "complete" | "cancel",
  notes?: string,
): Promise<AdminActionResult<AdminFollowUpRow>> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };

  try {
    const { data, message } = await callLaravel<AdminFollowUpRow>(
      `/followups/${id}/${action}`,
      {
        method: "POST",
        token,
        body: notes ? { completion_notes: notes } : undefined,
      },
    );
    revalidatePath("/admin/followups");
    revalidatePath(`/admin/followups/${id}`);
    revalidatePath("/staff/followups");
    revalidatePath(`/staff/followups/${id}`);
    return { success: true, message: message || "Follow-up updated.", data };
  } catch (error) {
    if (error instanceof LaravelError) return { success: false, message: error.message };
    return { success: false, message: "Failed to update follow-up." };
  }
}
