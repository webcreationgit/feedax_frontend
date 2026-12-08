"use server";

import { revalidatePath } from "next/cache";

import type { AdminActionResult } from "@/features/admin/types";
import { callLaravel, LaravelError } from "@/lib/auth/backend";
import { getSessionToken } from "@/lib/auth/session";

export async function updateMilkRecordAction(
  scope: "farm" | "animal",
  farmCode: string,
  recordId: number,
  _prevState: AdminActionResult | null,
  formData: FormData,
): Promise<AdminActionResult> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };

  const entryStatus = String(formData.get("entry_status") ?? "recorded");
  const qtyRaw = String(formData.get("quantity_litres") ?? "").trim();
  const fatRaw = String(formData.get("fat_percentage") ?? "").trim();
  const snfRaw = String(formData.get("snf_percentage") ?? "").trim();
  const qualitySource = String(formData.get("quality_source") ?? "").trim();
  const animalsMilkedRaw = String(formData.get("animals_milked") ?? "").trim();

  const body: Record<string, unknown> = {
    production_date: String(formData.get("production_date") ?? "").trim(),
    session: String(formData.get("session") ?? "morning"),
    entry_status: entryStatus,
    quantity_litres:
      entryStatus === "recorded" && qtyRaw
        ? Number(qtyRaw)
        : entryStatus === "zero"
          ? 0
          : null,
    fat_percentage: entryStatus === "recorded" && fatRaw ? Number(fatRaw) : null,
    snf_percentage: entryStatus === "recorded" && snfRaw ? Number(snfRaw) : null,
    quality_source:
      entryStatus === "recorded" && (fatRaw || snfRaw)
        ? qualitySource || undefined
        : null,
    notes: String(formData.get("notes") ?? "").trim() || null,
  };

  if (scope === "farm" && animalsMilkedRaw) {
    body.animals_milked = Number(animalsMilkedRaw);
  }

  const endpoint =
    scope === "farm"
      ? `/farms/${encodeURIComponent(farmCode)}/milk-records/${recordId}`
      : `/farms/${encodeURIComponent(farmCode)}/animal-milk-records/${recordId}`;

  try {
    const { message } = await callLaravel(endpoint, { method: "PATCH", token, body });
    revalidatePath("/admin/milk");
    revalidatePath(`/admin/farms/${farmCode}`);
    revalidatePath("/farmer");
    revalidatePath(`/farmer/farms/${farmCode}`);
    revalidatePath("/farmer/milk");
    revalidatePath("/staff/milk");
    return { success: true, message: message || "Milk record updated." };
  } catch (error) {
    if (error instanceof LaravelError) {
      return { success: false, message: error.message, errors: error.errors };
    }
    return { success: false, message: "Failed to update milk record." };
  }
}

export async function recordMilkAction(
  _prevState: AdminActionResult | null,
  formData: FormData,
): Promise<AdminActionResult> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };

  const farmCode = String(formData.get("farm_code") ?? "").trim();
  if (!farmCode) return { success: false, message: "Please select a farm." };

  const mode = String(formData.get("recording_scope") ?? "farm");
  const entryStatus = String(formData.get("entry_status") ?? "recorded");
  const qtyRaw = String(formData.get("quantity_litres") ?? "").trim();
  const fatRaw = String(formData.get("fat_percentage") ?? "").trim();
  const snfRaw = String(formData.get("snf_percentage") ?? "").trim();
  const animalsMilkedRaw = String(formData.get("animals_milked") ?? "").trim();
  const qualitySource = String(formData.get("quality_source") ?? "").trim();

  const commonBody: Record<string, unknown> = {
    production_date: String(formData.get("production_date") ?? "").trim(),
    session: String(formData.get("session") ?? "morning"),
    entry_status: entryStatus,
    quantity_litres: entryStatus === "recorded" && qtyRaw ? Number(qtyRaw) : undefined,
    fat_percentage: fatRaw ? Number(fatRaw) : undefined,
    snf_percentage: snfRaw ? Number(snfRaw) : undefined,
    quality_source: fatRaw || snfRaw ? qualitySource || undefined : undefined,
    notes: String(formData.get("notes") ?? "").trim() || undefined,
  };

  let endpoint = `/farms/${encodeURIComponent(farmCode)}/milk-records`;
  if (mode === "animal") {
    endpoint = `/farms/${encodeURIComponent(farmCode)}/animal-milk-records`;
    commonBody.animal_code = String(formData.get("animal_code") ?? "").trim();
  } else if (animalsMilkedRaw) {
    commonBody.animals_milked = Number(animalsMilkedRaw);
  }

  try {
    const { message } = await callLaravel(endpoint, {
      method: "POST",
      token,
      body: commonBody,
    });
    revalidatePath("/admin/milk");
    revalidatePath(`/admin/farms/${farmCode}`);
    revalidatePath("/farmer");
    revalidatePath(`/farmer/farms/${farmCode}`);
    revalidatePath("/farmer/milk");
    revalidatePath("/staff/milk");
    return { success: true, message: message || "Milk record saved." };
  } catch (error) {
    if (error instanceof LaravelError) {
      return { success: false, message: error.message, errors: error.errors };
    }
    return { success: false, message: "Failed to save milk record." };
  }
}

export async function recordDailyMilkAction(
  _prevState: AdminActionResult | null,
  formData: FormData,
): Promise<AdminActionResult> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };

  const farmCode = String(formData.get("farm_code") ?? "").trim();
  if (!farmCode) return { success: false, message: "Please select a farm." };

  const scope = String(formData.get("recording_scope") ?? "animal");
  const entryStatus = String(formData.get("entry_status") ?? "recorded");
  const morningRaw = String(formData.get("morning_litres") ?? "").trim();
  const eveningRaw = String(formData.get("evening_litres") ?? "").trim();
  const fatRaw = String(formData.get("fat_percentage") ?? "").trim();
  const snfRaw = String(formData.get("snf_percentage") ?? "").trim();
  const qualitySource = String(formData.get("quality_source") ?? "").trim();
  const animalsMilkedRaw = String(formData.get("animals_milked") ?? "").trim();

  const body: Record<string, unknown> = {
    recording_scope: scope,
    animal_code:
      scope === "animal"
        ? String(formData.get("animal_code") ?? "").trim() || undefined
        : undefined,
    production_date: String(formData.get("production_date") ?? "").trim(),
    entry_status: entryStatus,
    morning_litres: morningRaw !== "" ? Number(morningRaw) : undefined,
    evening_litres: eveningRaw !== "" ? Number(eveningRaw) : undefined,
    fat_percentage: fatRaw !== "" ? Number(fatRaw) : undefined,
    snf_percentage: snfRaw !== "" ? Number(snfRaw) : undefined,
    quality_source: fatRaw || snfRaw ? qualitySource || undefined : undefined,
    animals_milked:
      scope === "farm" && animalsMilkedRaw !== "" ? Number(animalsMilkedRaw) : undefined,
    notes: String(formData.get("notes") ?? "").trim() || undefined,
  };

  try {
    const { message } = await callLaravel(
      `/farms/${encodeURIComponent(farmCode)}/daily-milk`,
      { method: "POST", token, body },
    );
    revalidatePath("/admin/milk");
    revalidatePath(`/admin/farms/${farmCode}`);
    revalidatePath("/farmer");
    revalidatePath(`/farmer/farms/${farmCode}`);
    revalidatePath("/farmer/milk");
    revalidatePath("/staff/milk");
    return { success: true, message: message || "Daily milk record saved." };
  } catch (error) {
    if (error instanceof LaravelError) {
      return { success: false, message: error.message, errors: error.errors };
    }
    return { success: false, message: "Failed to save daily milk record." };
  }
}
