"use server";

import { revalidatePath } from "next/cache";

import type { AdminActionResult } from "@/features/admin/types";
import { callLaravel, LaravelError } from "@/lib/auth/backend";
import { getSessionToken } from "@/lib/auth/session";

function optionalText(formData: FormData, key: string): string | null {
  const value = String(formData.get(key) ?? "").trim();
  return value === "" ? null : value;
}

async function send(
  path: string,
  method: "POST" | "PATCH",
  body: Record<string, unknown>,
  defaults: { success: string; failure: string },
): Promise<AdminActionResult> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };

  try {
    const { message } = await callLaravel(path, { method, token, body });
    revalidatePath("/admin/loyalty");
    return { success: true, message: message || defaults.success };
  } catch (error) {
    if (error instanceof LaravelError) {
      return { success: false, message: error.message, errors: error.errors };
    }
    return { success: false, message: defaults.failure };
  }
}

export async function createLoyaltyLevelAction(
  _prevState: AdminActionResult | null,
  formData: FormData,
): Promise<AdminActionResult> {
  return send(
    "/loyalty-levels",
    "POST",
    {
      level_code: String(formData.get("level_code") ?? "").trim(),
      name_ne: String(formData.get("name_ne") ?? "").trim(),
      name_en: optionalText(formData, "name_en"),
      rank_order: Number(formData.get("rank_order")),
      description_ne: optionalText(formData, "description_ne"),
      description_en: optionalText(formData, "description_en"),
      is_active: formData.get("is_active") === "1",
    },
    { success: "Loyalty level created.", failure: "Failed to create loyalty level." },
  );
}

export async function updateLoyaltyLevelAction(
  levelId: number,
  _prevState: AdminActionResult | null,
  formData: FormData,
): Promise<AdminActionResult> {
  return send(
    `/loyalty-levels/${levelId}`,
    "PATCH",
    {
      level_code: String(formData.get("level_code") ?? "").trim(),
      name_ne: String(formData.get("name_ne") ?? "").trim(),
      name_en: optionalText(formData, "name_en"),
      rank_order: Number(formData.get("rank_order")),
      description_ne: optionalText(formData, "description_ne"),
      description_en: optionalText(formData, "description_en"),
      is_active: formData.get("is_active") === "1",
    },
    { success: "Loyalty level updated.", failure: "Failed to update loyalty level." },
  );
}

export async function createBenefitAction(
  _prevState: AdminActionResult | null,
  formData: FormData,
): Promise<AdminActionResult> {
  return send(
    "/benefits",
    "POST",
    {
      name_ne: String(formData.get("name_ne") ?? "").trim(),
      name_en: optionalText(formData, "name_en"),
      benefit_type: String(formData.get("benefit_type") ?? "").trim(),
      description_ne: optionalText(formData, "description_ne"),
      description_en: optionalText(formData, "description_en"),
      available_for: String(formData.get("available_for") ?? "all").trim(),
      start_date: optionalText(formData, "start_date"),
      end_date: optionalText(formData, "end_date"),
      is_active: formData.get("is_active") === "1",
    },
    { success: "Benefit created.", failure: "Failed to create benefit." },
  );
}

export async function updateBenefitAction(
  benefitId: number,
  _prevState: AdminActionResult | null,
  formData: FormData,
): Promise<AdminActionResult> {
  return send(
    `/benefits/${benefitId}`,
    "PATCH",
    {
      name_ne: String(formData.get("name_ne") ?? "").trim(),
      name_en: optionalText(formData, "name_en"),
      benefit_type: String(formData.get("benefit_type") ?? "").trim(),
      description_ne: optionalText(formData, "description_ne"),
      description_en: optionalText(formData, "description_en"),
      available_for: String(formData.get("available_for") ?? "all").trim(),
      start_date: optionalText(formData, "start_date"),
      end_date: optionalText(formData, "end_date"),
      is_active: formData.get("is_active") === "1",
    },
    { success: "Benefit updated.", failure: "Failed to update benefit." },
  );
}

export async function createRecognitionAction(
  farmerCode: string,
  _prevState: AdminActionResult | null,
  formData: FormData,
): Promise<AdminActionResult> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };

  try {
    const { message } = await callLaravel(
      `/farmers/${encodeURIComponent(farmerCode)}/recognition`,
      {
        method: "POST",
        token,
        body: {
          recognition_type: String(formData.get("recognition_type") ?? "story"),
          title: String(formData.get("title") ?? "").trim(),
          description: optionalText(formData, "description"),
        },
      },
    );
    revalidatePath("/admin/loyalty");
    revalidatePath(`/admin/farmers/${farmerCode}`);
    return { success: true, message: message || "Recognition created." };
  } catch (error) {
    if (error instanceof LaravelError) {
      return { success: false, message: error.message, errors: error.errors };
    }
    return { success: false, message: "Failed to create recognition." };
  }
}

export async function setRecognitionStatusAction(
  farmerCode: string,
  recognitionId: number,
  status: "approved" | "published" | "withdrawn",
): Promise<AdminActionResult> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };

  try {
    const path =
      status === "published"
        ? `/farmers/${encodeURIComponent(farmerCode)}/recognition/${recognitionId}/publish`
        : `/farmers/${encodeURIComponent(farmerCode)}/recognition/${recognitionId}`;

    const { message } = await callLaravel(path, {
      method: status === "published" ? "POST" : "PATCH",
      token,
      ...(status === "published" ? {} : { body: { publication_status: status } }),
    });
    revalidatePath("/admin/loyalty");
    revalidatePath(`/admin/farmers/${farmerCode}`);
    return { success: true, message: message || `Recognition ${status}.` };
  } catch (error) {
    if (error instanceof LaravelError) {
      return { success: false, message: error.message, errors: error.errors };
    }
    return { success: false, message: `Failed to mark recognition ${status}.` };
  }
}
