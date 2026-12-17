"use server";

import { revalidatePath } from "next/cache";

import type { AdminActionResult, AdminStaffDetail } from "@/features/admin/types";
import { callLaravel, LaravelError } from "@/lib/auth/backend";
import { getSessionToken } from "@/lib/auth/session";

export async function createStaffAction(
  _prevState: AdminActionResult<AdminStaffDetail> | null,
  formData: FormData,
): Promise<AdminActionResult<AdminStaffDetail>> {
  const token = await getSessionToken();
  if (!token) {
    return { success: false, message: "Authentication required." };
  }

  const userIdRaw = String(formData.get("user_id") ?? "").trim();
  const supervisorIdRaw = String(formData.get("supervisor_staff_id") ?? "").trim();
  const regionIdRaw = String(formData.get("region_id") ?? "").trim();

  const body = {
    user_id: userIdRaw ? Number(userIdRaw) : undefined,
    employee_code: String(formData.get("employee_code") ?? "").trim() || undefined,
    department: String(formData.get("department") ?? "").trim() || undefined,
    designation: String(formData.get("designation") ?? "").trim() || undefined,
    supervisor_staff_id: supervisorIdRaw ? Number(supervisorIdRaw) : undefined,
    region_id: regionIdRaw ? Number(regionIdRaw) : undefined,
    joining_date: String(formData.get("joining_date") ?? "").trim() || undefined,
    employment_status:
      String(formData.get("employment_status") ?? "").trim() || "active",
  };

  try {
    const { data, message } = await callLaravel<AdminStaffDetail>("/staff", {
      method: "POST",
      token,
      body,
    });
    revalidatePath("/admin/staff");
    return { success: true, message: message || "Staff profile created.", data };
  } catch (error) {
    if (error instanceof LaravelError) {
      return { success: false, message: error.message, errors: error.errors };
    }
    return { success: false, message: "Failed to create staff profile." };
  }
}

export async function updateStaffAction(
  id: number,
  _prevState: AdminActionResult<AdminStaffDetail> | null,
  formData: FormData,
): Promise<AdminActionResult<AdminStaffDetail>> {
  const token = await getSessionToken();
  if (!token) {
    return { success: false, message: "Authentication required." };
  }

  const regionIdRaw = String(formData.get("region_id") ?? "").trim();

  const body = {
    department: String(formData.get("department") ?? "").trim() || null,
    designation: String(formData.get("designation") ?? "").trim() || null,
    region_id: regionIdRaw ? Number(regionIdRaw) : null,
    joining_date: String(formData.get("joining_date") ?? "").trim() || null,
    employment_status:
      String(formData.get("employment_status") ?? "").trim() || undefined,
  };

  try {
    const { data, message } = await callLaravel<AdminStaffDetail>(`/staff/${id}`, {
      method: "PATCH",
      token,
      body,
    });
    revalidatePath("/admin/staff");
    revalidatePath(`/admin/staff/${id}`);
    return { success: true, message: message || "Staff profile updated.", data };
  } catch (error) {
    if (error instanceof LaravelError) {
      return { success: false, message: error.message, errors: error.errors };
    }
    return { success: false, message: "Failed to update staff profile." };
  }
}
