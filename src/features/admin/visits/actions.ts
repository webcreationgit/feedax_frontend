"use server";

import { revalidatePath } from "next/cache";

import type { AdminActionResult } from "@/features/admin/types";
import { callLaravel, LaravelError } from "@/lib/auth/backend";
import { getSessionToken } from "@/lib/auth/session";

import type { AdminVisitRow } from "./types";

export async function createVisitAction(
  _prevState: AdminActionResult<AdminVisitRow> | null,
  formData: FormData,
): Promise<AdminActionResult<AdminVisitRow>> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };

  const staffId = String(formData.get("staff_id") ?? "").trim();
  const body = {
    farm_code: String(formData.get("farm_code") ?? "").trim(),
    ...(staffId ? { staff_id: Number(staffId) } : {}),
    visit_date: String(formData.get("visit_date") ?? "").trim(),
    visit_type: String(formData.get("visit_type") ?? "").trim() || "routine",
    status: String(formData.get("status") ?? "").trim() || "scheduled",
    purpose: String(formData.get("purpose") ?? "").trim() || undefined,
    observations: String(formData.get("observations") ?? "").trim() || undefined,
    recommendations: String(formData.get("recommendations") ?? "").trim() || undefined,
    next_followup_date:
      String(formData.get("next_followup_date") ?? "").trim() || undefined,
  };

  try {
    const { data, message } = await callLaravel<AdminVisitRow>("/farm-visits", {
      method: "POST",
      token,
      body,
    });
    revalidatePath("/admin/visits");
    revalidatePath("/staff/visits");
    return { success: true, message: message || "Visit recorded.", data };
  } catch (error) {
    if (error instanceof LaravelError) {
      return { success: false, message: error.message, errors: error.errors };
    }
    return { success: false, message: "Failed to record farm visit." };
  }
}

export async function updateVisitAction(
  id: number,
  _prevState: AdminActionResult<AdminVisitRow> | null,
  formData: FormData,
): Promise<AdminActionResult<AdminVisitRow>> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };

  const body: Record<string, unknown> = {};
  for (const key of [
    "visit_date",
    "visit_type",
    "purpose",
    "observations",
    "recommendations",
    "next_followup_date",
    "status",
  ]) {
    const value = String(formData.get(key) ?? "").trim();
    if (value) body[key] = value;
  }

  try {
    const { data, message } = await callLaravel<AdminVisitRow>(`/farm-visits/${id}`, {
      method: "PATCH",
      token,
      body,
    });
    revalidatePath("/admin/visits");
    revalidatePath(`/admin/visits/${id}`);
    revalidatePath("/staff/visits");
    revalidatePath(`/staff/visits/${id}`);
    return { success: true, message: message || "Visit updated.", data };
  } catch (error) {
    if (error instanceof LaravelError) {
      return { success: false, message: error.message, errors: error.errors };
    }
    return { success: false, message: "Failed to update visit." };
  }
}

export async function updateVisitStatusAction(
  id: number,
  status: string,
): Promise<AdminActionResult<AdminVisitRow>> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };

  try {
    const { data, message } = await callLaravel<AdminVisitRow>(`/farm-visits/${id}`, {
      method: "PATCH",
      token,
      body: { status },
    });
    revalidatePath("/admin/visits");
    revalidatePath(`/admin/visits/${id}`);
    revalidatePath("/staff/visits");
    revalidatePath(`/staff/visits/${id}`);
    return { success: true, message: message || "Visit updated.", data };
  } catch (error) {
    if (error instanceof LaravelError) return { success: false, message: error.message };
    return { success: false, message: "Failed to update visit." };
  }
}
