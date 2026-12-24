"use server";

import { revalidatePath } from "next/cache";

import type { AdminActionResult } from "@/features/admin/types";
import { callLaravel, LaravelError } from "@/lib/auth/backend";
import { getSessionToken } from "@/lib/auth/session";

import type {
  AdminAnimalBreed,
  AdminAnimalDetail,
  AdminAnimalType,
  AdminHealthRecord,
  AdminReproductiveRecord,
  AdminVaccination,
} from "./types";

export async function createAnimalAction(
  _prevState: AdminActionResult<AdminAnimalDetail> | null,
  formData: FormData,
): Promise<AdminActionResult<AdminAnimalDetail>> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };

  const breedRaw = String(formData.get("breed_id") ?? "").trim();
  const ageRaw = String(formData.get("approximate_age_months") ?? "").trim();

  const body = {
    farm_code: String(formData.get("farm_code") ?? "").trim(),
    animal_name: String(formData.get("animal_name") ?? "").trim() || undefined,
    ear_tag_number: String(formData.get("ear_tag_number") ?? "").trim() || undefined,
    animal_type: String(formData.get("animal_type") ?? "").trim() || "cow",
    animal_type_other:
      String(formData.get("animal_type_other") ?? "").trim() || undefined,
    breed_id: breedRaw ? Number(breedRaw) : undefined,
    gender: String(formData.get("gender") ?? "").trim() || undefined,
    date_of_birth: String(formData.get("date_of_birth") ?? "").trim() || undefined,
    approximate_age_months: ageRaw ? Number(ageRaw) : undefined,
    dam_animal_code: String(formData.get("dam_animal_code") ?? "").trim() || undefined,
    acquisition_type: String(formData.get("acquisition_type") ?? "").trim() || undefined,
    acquisition_date: String(formData.get("acquisition_date") ?? "").trim() || undefined,
    lactation_status: String(formData.get("lactation_status") ?? "").trim() || undefined,
    notes: String(formData.get("notes") ?? "").trim() || undefined,
  };

  try {
    const { data, message } = await callLaravel<AdminAnimalDetail>("/animals", {
      method: "POST",
      token,
      body,
    });
    revalidatePath("/admin/animals");
    revalidatePath("/farmer/animals");
    revalidatePath("/farmer/farms");
    if (data.animal_code) revalidatePath(`/farmer/animals/${data.animal_code}`);
    return { success: true, message: message || "Animal registered successfully.", data };
  } catch (error) {
    if (error instanceof LaravelError) {
      return { success: false, message: error.message, errors: error.errors };
    }
    return { success: false, message: "Failed to register animal." };
  }
}

export async function updateAnimalAction(
  code: string,
  _prevState: AdminActionResult<AdminAnimalDetail> | null,
  formData: FormData,
): Promise<AdminActionResult<AdminAnimalDetail>> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };

  const breedRaw = String(formData.get("breed_id") ?? "").trim();
  const ageRaw = String(formData.get("approximate_age_months") ?? "").trim();

  const body = {
    animal_name: String(formData.get("animal_name") ?? "").trim() || null,
    ear_tag_number: String(formData.get("ear_tag_number") ?? "").trim() || null,
    animal_type: String(formData.get("animal_type") ?? "").trim() || undefined,
    animal_type_other: String(formData.get("animal_type_other") ?? "").trim() || null,
    breed_id: breedRaw ? Number(breedRaw) : null,
    gender: String(formData.get("gender") ?? "").trim() || null,
    date_of_birth: String(formData.get("date_of_birth") ?? "").trim() || null,
    approximate_age_months: ageRaw ? Number(ageRaw) : null,
    dam_animal_code: String(formData.get("dam_animal_code") ?? "").trim() || null,
    acquisition_type: String(formData.get("acquisition_type") ?? "").trim() || null,
    acquisition_date: String(formData.get("acquisition_date") ?? "").trim() || null,
    lactation_status: String(formData.get("lactation_status") ?? "").trim() || null,
    notes: String(formData.get("notes") ?? "").trim() || null,
  };

  try {
    const { data, message } = await callLaravel<AdminAnimalDetail>(
      `/animals/${encodeURIComponent(code)}`,
      {
        method: "PATCH",
        token,
        body,
      },
    );
    revalidatePath("/admin/animals");
    revalidatePath(`/admin/animals/${code}`);
    revalidatePath("/farmer/animals");
    revalidatePath(`/farmer/animals/${code}`);
    return { success: true, message: message || "Animal updated successfully.", data };
  } catch (error) {
    if (error instanceof LaravelError) {
      return { success: false, message: error.message, errors: error.errors };
    }
    return { success: false, message: "Failed to update animal." };
  }
}

export async function createAnimalTypeAction(
  _prevState: AdminActionResult<AdminAnimalType> | null,
  formData: FormData,
): Promise<AdminActionResult<AdminAnimalType>> {
  return saveAnimalType(undefined, formData);
}

export async function updateAnimalTypeAction(
  id: number,
  _prevState: AdminActionResult<AdminAnimalType> | null,
  formData: FormData,
): Promise<AdminActionResult<AdminAnimalType>> {
  return saveAnimalType(id, formData);
}

async function saveAnimalType(
  id: number | undefined,
  formData: FormData,
): Promise<AdminActionResult<AdminAnimalType>> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };

  const body = {
    name_ne: String(formData.get("name_ne") ?? "").trim(),
    name_en: String(formData.get("name_en") ?? "").trim() || undefined,
    code:
      id === undefined
        ? String(formData.get("code") ?? "").trim() || undefined
        : undefined,
    is_active: formData.get("is_active") === "on",
  };

  try {
    const { data, message } = await callLaravel<AdminAnimalType>(
      id === undefined ? "/animal-types" : `/animal-types/${id}`,
      { method: id === undefined ? "POST" : "PATCH", token, body },
    );
    revalidatePath("/admin/animals");
    revalidatePath("/admin/animals/reference");
    return { success: true, message: message || "Animal type saved.", data };
  } catch (error) {
    if (error instanceof LaravelError) {
      return { success: false, message: error.message, errors: error.errors };
    }
    return { success: false, message: "Failed to save animal type." };
  }
}

export async function createAnimalBreedAction(
  _prevState: AdminActionResult<AdminAnimalBreed> | null,
  formData: FormData,
): Promise<AdminActionResult<AdminAnimalBreed>> {
  return saveAnimalBreed(undefined, formData);
}

export async function updateAnimalBreedAction(
  id: number,
  _prevState: AdminActionResult<AdminAnimalBreed> | null,
  formData: FormData,
): Promise<AdminActionResult<AdminAnimalBreed>> {
  return saveAnimalBreed(id, formData);
}

async function saveAnimalBreed(
  id: number | undefined,
  formData: FormData,
): Promise<AdminActionResult<AdminAnimalBreed>> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };

  const body = {
    animal_type: String(formData.get("animal_type") ?? "").trim(),
    name_ne: String(formData.get("name_ne") ?? "").trim(),
    name_en: String(formData.get("name_en") ?? "").trim() || undefined,
    is_active: formData.get("is_active") === "on",
  };

  try {
    const { data, message } = await callLaravel<AdminAnimalBreed>(
      id === undefined ? "/animal-breeds" : `/animal-breeds/${id}`,
      { method: id === undefined ? "POST" : "PATCH", token, body },
    );
    revalidatePath("/admin/animals");
    revalidatePath("/admin/animals/reference");
    return { success: true, message: message || "Animal breed saved.", data };
  } catch (error) {
    if (error instanceof LaravelError) {
      return { success: false, message: error.message, errors: error.errors };
    }
    return { success: false, message: "Failed to save animal breed." };
  }
}

/**
 * Resolve a scanned QR identifier to the animal's public code. The backend
 * still enforces authentication and animal visibility.
 */
export async function resolveQrAction(
  identifier: string,
): Promise<AdminActionResult<{ animal_code: string }>> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };

  try {
    const { data } = await callLaravel<{ animal?: { animal_code?: string } }>(
      `/qr/${encodeURIComponent(identifier)}`,
      { token },
    );

    const animalCode = data?.animal?.animal_code;
    if (!animalCode) return { success: false, message: "Animal not found for this tag." };

    return { success: true, message: "Animal found.", data: { animal_code: animalCode } };
  } catch (error) {
    if (error instanceof LaravelError) return { success: false, message: error.message };
    return { success: false, message: "Failed to resolve the QR tag." };
  }
}

export async function issueAnimalQrAction(code: string): Promise<AdminActionResult> {
  return postAnimalSubresource(
    code,
    "/qr",
    undefined,
    "QR code issued.",
    "Failed to issue QR code.",
  );
}

async function patchAnimalSubresource<T>(
  code: string,
  suffix: string,
  body: Record<string, unknown>,
  defaultSuccess: string,
  defaultError: string,
): Promise<AdminActionResult<T>> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };

  try {
    const { data, message } = await callLaravel<T>(
      `/animals/${encodeURIComponent(code)}${suffix}`,
      { method: "PATCH", token, body },
    );
    revalidatePath(`/admin/animals/${code}`);
    revalidatePath("/admin/animals");
    revalidatePath("/admin/animals/health");
    revalidatePath("/admin/animals/reproduction");
    revalidatePath("/farmer");
    revalidatePath(`/farmer/animals/${code}`);
    revalidatePath("/farmer/animals");
    revalidatePath("/farmer/health");
    revalidatePath("/farmer/reproduction");
    return { success: true, message: message || defaultSuccess, data };
  } catch (error) {
    if (error instanceof LaravelError) {
      return { success: false, message: error.message, errors: error.errors };
    }
    return { success: false, message: defaultError };
  }
}

async function deleteAnimalSubresource(
  code: string,
  suffix: string,
  defaultSuccess: string,
  defaultError: string,
): Promise<AdminActionResult> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };

  try {
    const { message } = await callLaravel(
      `/animals/${encodeURIComponent(code)}${suffix}`,
      { method: "DELETE", token },
    );
    revalidatePath(`/admin/animals/${code}`);
    revalidatePath("/admin/animals");
    revalidatePath("/admin/animals/health");
    revalidatePath("/admin/animals/reproduction");
    revalidatePath("/farmer");
    revalidatePath(`/farmer/animals/${code}`);
    revalidatePath("/farmer/animals");
    revalidatePath("/farmer/health");
    revalidatePath("/farmer/reproduction");
    return { success: true, message: message || defaultSuccess };
  } catch (error) {
    if (error instanceof LaravelError) {
      return { success: false, message: error.message, errors: error.errors };
    }
    return { success: false, message: defaultError };
  }
}

async function postAnimalSubresource(
  code: string,
  suffix: string,
  body: Record<string, unknown> | undefined,
  defaultSuccess: string,
  defaultError: string,
): Promise<AdminActionResult> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };

  try {
    const { message } = await callLaravel(
      `/animals/${encodeURIComponent(code)}${suffix}`,
      {
        method: "POST",
        token,
        ...(body !== undefined ? { body } : {}),
      },
    );
    revalidatePath(`/admin/animals/${code}`);
    revalidatePath("/admin/animals");
    revalidatePath("/farmer");
    revalidatePath(`/farmer/animals/${code}`);
    revalidatePath("/farmer/animals");
    revalidatePath("/farmer/health");
    revalidatePath("/farmer/reproduction");
    return { success: true, message: message || defaultSuccess };
  } catch (error) {
    if (error instanceof LaravelError) {
      return { success: false, message: error.message, errors: error.errors };
    }
    return { success: false, message: defaultError };
  }
}

export async function createHealthRecordAction(
  code: string,
  _prevState: AdminActionResult | null,
  formData: FormData,
): Promise<AdminActionResult> {
  return postAnimalSubresource(
    code,
    "/health-records",
    {
      record_date: String(formData.get("record_date") ?? "").trim(),
      health_category: String(formData.get("health_category") ?? "checkup"),
      record_kind: String(formData.get("record_kind") ?? "").trim() || undefined,
      feed_product_id: String(formData.get("feed_product_id") ?? "").trim()
        ? Number(formData.get("feed_product_id"))
        : undefined,
      quantity: String(formData.get("quantity") ?? "").trim()
        ? Number(formData.get("quantity"))
        : undefined,
      measurement_unit_id: String(formData.get("measurement_unit_id") ?? "").trim()
        ? Number(formData.get("measurement_unit_id"))
        : undefined,
      health_status: String(formData.get("health_status") ?? "").trim() || undefined,
      symptoms_observed:
        String(formData.get("symptoms_observed") ?? "").trim() || undefined,
      diagnosis: String(formData.get("diagnosis") ?? "").trim() || undefined,
      treatment: String(formData.get("treatment") ?? "").trim() || undefined,
      medicine_name: String(formData.get("medicine_name") ?? "").trim() || undefined,
      veterinarian_name:
        String(formData.get("veterinarian_name") ?? "").trim() || undefined,
      veterinarian_contact:
        String(formData.get("veterinarian_contact") ?? "").trim() || undefined,
      next_checkup_date:
        String(formData.get("next_checkup_date") ?? "").trim() || undefined,
      notes: String(formData.get("notes") ?? "").trim() || undefined,
      cost_amount: String(formData.get("cost_amount") ?? "").trim()
        ? Number(formData.get("cost_amount"))
        : undefined,
      paid_amount: String(formData.get("paid_amount") ?? "").trim()
        ? Number(formData.get("paid_amount"))
        : undefined,
    },
    "Health record logged.",
    "Failed to save health record.",
  );
}

function optionalText(formData: FormData, key: string): string | null {
  const value = String(formData.get(key) ?? "").trim();
  return value === "" ? null : value;
}

export async function updateHealthRecordAction(
  code: string,
  recordId: number,
  _prevState: AdminActionResult<AdminHealthRecord> | null,
  formData: FormData,
): Promise<AdminActionResult<AdminHealthRecord>> {
  return patchAnimalSubresource<AdminHealthRecord>(
    code,
    `/health-records/${recordId}`,
    {
      record_date: String(formData.get("record_date") ?? "").trim(),
      health_category: String(formData.get("health_category") ?? "").trim(),
      ...(formData.has("health_status")
        ? { health_status: optionalText(formData, "health_status") }
        : {}),
      ...(formData.has("symptoms_observed")
        ? { symptoms_observed: optionalText(formData, "symptoms_observed") }
        : {}),
      ...(formData.has("diagnosis")
        ? { diagnosis: optionalText(formData, "diagnosis") }
        : {}),
      ...(formData.has("treatment")
        ? { treatment: optionalText(formData, "treatment") }
        : {}),
      ...(formData.has("medicine_name")
        ? { medicine_name: optionalText(formData, "medicine_name") }
        : {}),
      ...(formData.has("veterinarian_name")
        ? { veterinarian_name: optionalText(formData, "veterinarian_name") }
        : {}),
      ...(formData.has("veterinarian_contact")
        ? { veterinarian_contact: optionalText(formData, "veterinarian_contact") }
        : {}),
      ...(formData.has("next_checkup_date")
        ? { next_checkup_date: optionalText(formData, "next_checkup_date") }
        : {}),
      ...(formData.has("notes") ? { notes: optionalText(formData, "notes") } : {}),
    },
    "Health record updated.",
    "Failed to update health record.",
  );
}

export async function deleteHealthRecordAction(
  code: string,
  recordId: number,
): Promise<AdminActionResult> {
  return deleteAnimalSubresource(
    code,
    `/health-records/${recordId}`,
    "Health record deleted.",
    "Failed to delete health record.",
  );
}

export async function createVaccinationAction(
  code: string,
  _prevState: AdminActionResult | null,
  formData: FormData,
): Promise<AdminActionResult> {
  return postAnimalSubresource(
    code,
    "/vaccinations",
    {
      vaccine_name: String(formData.get("vaccine_name") ?? "").trim(),
      vaccination_date: String(formData.get("vaccination_date") ?? "").trim(),
      next_due_date: String(formData.get("next_due_date") ?? "").trim() || undefined,
      batch_number: String(formData.get("batch_number") ?? "").trim() || undefined,
      administered_by: String(formData.get("administered_by") ?? "").trim() || undefined,
      notes: String(formData.get("notes") ?? "").trim() || undefined,
      dose_quantity: String(formData.get("dose_quantity") ?? "").trim()
        ? Number(formData.get("dose_quantity"))
        : undefined,
      dose_unit: String(formData.get("dose_unit") ?? "").trim() || undefined,
      cost_amount: String(formData.get("cost_amount") ?? "").trim()
        ? Number(formData.get("cost_amount"))
        : undefined,
      paid_amount: String(formData.get("paid_amount") ?? "").trim()
        ? Number(formData.get("paid_amount"))
        : undefined,
    },
    "Vaccination recorded.",
    "Failed to save vaccination.",
  );
}

export async function updateVaccinationAction(
  code: string,
  vaccinationId: number,
  _prevState: AdminActionResult<AdminVaccination> | null,
  formData: FormData,
): Promise<AdminActionResult<AdminVaccination>> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };

  try {
    const { data, message } = await callLaravel<AdminVaccination>(
      `/animals/${encodeURIComponent(code)}/vaccinations/${vaccinationId}`,
      {
        method: "PATCH",
        token,
        body: vaccinationBody(formData),
      },
    );
    revalidatePath(`/admin/animals/${code}`);
    revalidatePath("/admin/animals");
    revalidatePath("/farmer");
    revalidatePath(`/farmer/animals/${code}`);
    revalidatePath("/farmer/health");
    return { success: true, message: message || "Vaccination updated.", data };
  } catch (error) {
    if (error instanceof LaravelError) {
      return { success: false, message: error.message, errors: error.errors };
    }
    return { success: false, message: "Failed to update vaccination." };
  }
}

export async function deleteVaccinationAction(
  code: string,
  vaccinationId: number,
): Promise<AdminActionResult> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };

  try {
    const { message } = await callLaravel(
      `/animals/${encodeURIComponent(code)}/vaccinations/${vaccinationId}`,
      { method: "DELETE", token },
    );
    revalidatePath(`/admin/animals/${code}`);
    revalidatePath("/admin/animals");
    revalidatePath("/farmer");
    revalidatePath(`/farmer/animals/${code}`);
    revalidatePath("/farmer/health");
    return { success: true, message: message || "Vaccination deleted." };
  } catch (error) {
    if (error instanceof LaravelError) {
      return { success: false, message: error.message, errors: error.errors };
    }
    return { success: false, message: "Failed to delete vaccination." };
  }
}

function vaccinationBody(formData: FormData): Record<string, unknown> {
  return {
    vaccine_name: String(formData.get("vaccine_name") ?? "").trim(),
    vaccination_date: String(formData.get("vaccination_date") ?? "").trim(),
    next_due_date: String(formData.get("next_due_date") ?? "").trim() || null,
    batch_number: String(formData.get("batch_number") ?? "").trim() || null,
    administered_by: String(formData.get("administered_by") ?? "").trim() || null,
    notes: String(formData.get("notes") ?? "").trim() || null,
  };
}

export async function updateReproductiveRecordAction(
  code: string,
  recordId: number,
  _prevState: AdminActionResult<AdminReproductiveRecord> | null,
  formData: FormData,
): Promise<AdminActionResult<AdminReproductiveRecord>> {
  const breedingRefRaw = String(formData.get("breeding_reference_id") ?? "").trim();
  return patchAnimalSubresource<AdminReproductiveRecord>(
    code,
    `/reproductive-records/${recordId}`,
    {
      event_type: String(formData.get("event_type") ?? "").trim(),
      event_date: String(formData.get("event_date") ?? "").trim(),
      breeding_reference_id: breedingRefRaw ? Number(breedingRefRaw) : null,
      semen_or_bull_details: optionalText(formData, "semen_or_bull_details"),
      technician_name: optionalText(formData, "technician_name"),
      outcome: optionalText(formData, "outcome"),
      expected_calving_date: optionalText(formData, "expected_calving_date"),
      pregnancy_status: optionalText(formData, "pregnancy_status"),
      notes: optionalText(formData, "notes"),
    },
    "Reproductive event updated.",
    "Failed to update reproductive event.",
  );
}

export async function deleteReproductiveRecordAction(
  code: string,
  recordId: number,
): Promise<AdminActionResult> {
  return deleteAnimalSubresource(
    code,
    `/reproductive-records/${recordId}`,
    "Reproductive event deleted.",
    "Failed to delete reproductive event.",
  );
}

export async function createReproductiveRecordAction(
  code: string,
  _prevState: AdminActionResult | null,
  formData: FormData,
): Promise<AdminActionResult> {
  const breedingRefRaw = String(formData.get("breeding_reference_id") ?? "").trim();
  return postAnimalSubresource(
    code,
    "/reproductive-records",
    {
      event_type: String(formData.get("event_type") ?? "heat"),
      event_date: String(formData.get("event_date") ?? "").trim(),
      breeding_reference_id: breedingRefRaw ? Number(breedingRefRaw) : undefined,
      semen_or_bull_details:
        String(formData.get("semen_or_bull_details") ?? "").trim() || undefined,
      technician_name: String(formData.get("technician_name") ?? "").trim() || undefined,
      outcome: String(formData.get("outcome") ?? "").trim() || undefined,
      expected_calving_date:
        String(formData.get("expected_calving_date") ?? "").trim() || undefined,
      pregnancy_status:
        String(formData.get("pregnancy_status") ?? "").trim() || undefined,
      notes: String(formData.get("notes") ?? "").trim() || undefined,
    },
    "Reproductive event recorded.",
    "Failed to save reproductive event.",
  );
}

export async function createCalvingRecordAction(
  code: string,
  _prevState: AdminActionResult | null,
  formData: FormData,
): Promise<AdminActionResult> {
  const numRaw = String(formData.get("calving_number") ?? "").trim();
  return postAnimalSubresource(
    code,
    "/calving-records",
    {
      calving_date: String(formData.get("calving_date") ?? "").trim(),
      calving_number: numRaw ? Number(numRaw) : undefined,
      calf_animal_code: String(formData.get("calf_animal_id") ?? "").trim() || undefined,
      calving_type: String(formData.get("calving_type") ?? "").trim() || undefined,
      outcome: String(formData.get("outcome") ?? "live_birth"),
      calf_gender: String(formData.get("calf_gender") ?? "").trim() || undefined,
      calf_health_condition:
        String(formData.get("calf_health_condition") ?? "").trim() || undefined,
      calf_details: String(formData.get("calf_details") ?? "").trim() || undefined,
      complications: String(formData.get("complications") ?? "").trim() || undefined,
    },
    "Calving record saved.",
    "Failed to save calving record.",
  );
}

export async function updateCalvingRecordAction(
  code: string,
  recordId: number,
  _prevState: AdminActionResult | null,
  formData: FormData,
): Promise<AdminActionResult> {
  const numRaw = String(formData.get("calving_number") ?? "").trim();
  const calfCodeRaw = String(formData.get("calf_animal_id") ?? "").trim();
  return patchAnimalSubresource(
    code,
    `/calving-records/${recordId}`,
    {
      calving_date: String(formData.get("calving_date") ?? "").trim(),
      calving_number: numRaw ? Number(numRaw) : null,
      calf_animal_code: calfCodeRaw || null,
      calving_type: optionalText(formData, "calving_type"),
      outcome: String(formData.get("outcome") ?? "").trim(),
      calf_gender: optionalText(formData, "calf_gender"),
      calf_health_condition: optionalText(formData, "calf_health_condition"),
      calf_details: optionalText(formData, "calf_details"),
      complications: optionalText(formData, "complications"),
    },
    "Calving record updated.",
    "Failed to update calving record.",
  );
}

export async function deleteCalvingRecordAction(
  code: string,
  recordId: number,
): Promise<AdminActionResult> {
  return deleteAnimalSubresource(
    code,
    `/calving-records/${recordId}`,
    "Calving record deleted.",
    "Failed to delete calving record.",
  );
}

export async function changeAnimalStatusAction(
  code: string,
  _prevState: AdminActionResult | null,
  formData: FormData,
): Promise<AdminActionResult> {
  return postAnimalSubresource(
    code,
    "/status",
    {
      status: String(formData.get("status") ?? "active"),
      effective_date: String(formData.get("effective_date") ?? "").trim() || undefined,
      reason: String(formData.get("reason") ?? "").trim() || undefined,
    },
    "Animal status updated.",
    "Failed to update animal status.",
  );
}

export async function transferAnimalAction(
  code: string,
  _prevState: AdminActionResult | null,
  formData: FormData,
): Promise<AdminActionResult> {
  return postAnimalSubresource(
    code,
    "/transfer",
    {
      transfer_type: String(formData.get("transfer_type") ?? "internal_move"),
      new_farm_code: String(formData.get("new_farm_code") ?? "").trim() || undefined,
      transfer_date: String(formData.get("transfer_date") ?? "").trim() || undefined,
      reason: String(formData.get("reason") ?? "").trim() || undefined,
    },
    "Animal transferred.",
    "Failed to transfer animal.",
  );
}

export async function createHealthFromOverviewAction(
  prevState: AdminActionResult | null,
  formData: FormData,
): Promise<AdminActionResult> {
  const animalCode = String(formData.get("animal_code") ?? "").trim();
  if (!animalCode) return { success: false, message: "Please select an animal." };
  const res = await createHealthRecordAction(animalCode, prevState, formData);
  if (res.success) revalidatePath("/admin/animals/health");
  return res;
}

export async function createVaccinationFromOverviewAction(
  prevState: AdminActionResult | null,
  formData: FormData,
): Promise<AdminActionResult> {
  const animalCode = String(formData.get("animal_code") ?? "").trim();
  if (!animalCode) return { success: false, message: "Please select an animal." };
  const res = await createVaccinationAction(animalCode, prevState, formData);
  if (res.success) revalidatePath("/admin/animals/health");
  return res;
}

export async function createDewormingFromOverviewAction(
  prevState: AdminActionResult | null,
  formData: FormData,
): Promise<AdminActionResult> {
  const animalCode = String(formData.get("animal_code") ?? "").trim();
  if (!animalCode) return { success: false, message: "Please select an animal." };
  const res = await createDewormingAction(animalCode, formData);
  if (res.success) revalidatePath("/admin/animals/health");
  return res;
}

export async function createReproductionFromOverviewAction(
  prevState: AdminActionResult | null,
  formData: FormData,
): Promise<AdminActionResult> {
  const animalCode = String(formData.get("animal_code") ?? "").trim();
  if (!animalCode) return { success: false, message: "Please select an animal." };
  const res = await createReproductiveRecordAction(animalCode, prevState, formData);
  if (res.success) revalidatePath("/admin/animals/reproduction");
  return res;
}

export async function createCalvingFromOverviewAction(
  prevState: AdminActionResult | null,
  formData: FormData,
): Promise<AdminActionResult> {
  const animalCode = String(formData.get("animal_code") ?? "").trim();
  if (!animalCode) return { success: false, message: "Please select the mother animal." };
  const res = await createCalvingRecordAction(animalCode, prevState, formData);
  if (res.success) revalidatePath("/admin/animals/reproduction");
  return res;
}

export async function createFarmerCalvingAction(
  prevState: AdminActionResult | null,
  formData: FormData,
): Promise<AdminActionResult> {
  const motherCode = String(formData.get("animal_code") ?? "").trim();
  if (!motherCode) return { success: false, message: "Please select the mother animal." };

  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };

  const shouldRegisterCalf = formData.get("register_calf") === "1";
  const outcome = String(formData.get("outcome") ?? "live_birth");
  const farmCode = String(formData.get("farm_code") ?? "").trim();
  const calvingDate = String(formData.get("calving_date") ?? "").trim();
  const calfGender = String(formData.get("calf_gender") ?? "").trim();

  if (shouldRegisterCalf && outcome === "live_birth" && farmCode) {
    try {
      const calfRes = await callLaravel<AdminAnimalDetail>("/animals", {
        method: "POST",
        token,
        body: {
          farm_code: farmCode,
          animal_name: String(formData.get("calf_name") ?? "").trim() || undefined,
          ear_tag_number: String(formData.get("calf_ear_tag") ?? "").trim() || undefined,
          animal_type: String(formData.get("animal_type") ?? "").trim() || "cow",
          gender: calfGender && calfGender !== "unknown" ? calfGender : undefined,
          date_of_birth: calvingDate || undefined,
          dam_animal_code: motherCode,
          acquisition_type: "born_on_farm",
          acquisition_date: calvingDate || undefined,
        },
      });
      if (calfRes.data?.animal_code) {
        formData.set("calf_animal_id", calfRes.data.animal_code);
      }
    } catch (error) {
      if (error instanceof LaravelError) {
        return { success: false, message: error.message, errors: error.errors };
      }
      return { success: false, message: "Failed to register newborn calf." };
    }
  }

  return createCalvingFromOverviewAction(prevState, formData);
}

function clinicalCostFields(formData: FormData): Record<string, unknown> {
  return {
    cost_amount: String(formData.get("cost_amount") ?? "").trim()
      ? Number(formData.get("cost_amount"))
      : undefined,
    paid_amount: String(formData.get("paid_amount") ?? "").trim()
      ? Number(formData.get("paid_amount"))
      : undefined,
  };
}

export async function createDewormingAction(
  code: string,
  formData: FormData,
): Promise<AdminActionResult> {
  return postAnimalSubresource(
    code,
    "/dewormings",
    {
      product_name: String(formData.get("product_name") ?? "").trim(),
      administered_on: String(formData.get("administered_on") ?? "").trim(),
      dose_quantity: String(formData.get("dose_quantity") ?? "").trim()
        ? Number(formData.get("dose_quantity"))
        : undefined,
      dose_unit: String(formData.get("dose_unit") ?? "").trim() || undefined,
      administered_by: String(formData.get("administered_by") ?? "").trim() || undefined,
      next_due_date: String(formData.get("next_due_date") ?? "").trim() || undefined,
      notes: String(formData.get("notes") ?? "").trim() || undefined,
      ...clinicalCostFields(formData),
    },
    "Deworming recorded.",
    "Failed to save deworming.",
  );
}

export async function createHealthFromOverviewActionSafe(
  prevState: AdminActionResult | null,
  formData: FormData,
): Promise<AdminActionResult> {
  return createHealthFromOverviewAction(prevState, formData);
}

export async function createBulkClinicalAction(
  _prev: AdminActionResult | null,
  formData: FormData,
): Promise<AdminActionResult> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };

  const kind = String(formData.get("bulk_kind") ?? "").trim();
  const animalCodes = formData
    .getAll("animal_codes")
    .map((value) => String(value).trim())
    .filter(Boolean);
  if (animalCodes.length === 0) {
    return { success: false, message: "Select at least one animal." };
  }

  const path = kind === "deworming" ? "/dewormings/bulk" : "/vaccinations/bulk";
  const body =
    kind === "deworming"
      ? {
          animal_codes: animalCodes,
          product_name: String(formData.get("product_name") ?? "").trim(),
          administered_on: String(formData.get("administered_on") ?? "").trim(),
          dose_quantity: String(formData.get("dose_quantity") ?? "").trim()
            ? Number(formData.get("dose_quantity"))
            : undefined,
          dose_unit: String(formData.get("dose_unit") ?? "").trim() || undefined,
          administered_by: String(formData.get("administered_by") ?? "").trim() || undefined,
          next_due_date: String(formData.get("next_due_date") ?? "").trim() || undefined,
          notes: String(formData.get("notes") ?? "").trim() || undefined,
          ...clinicalCostFields(formData),
        }
      : {
          animal_codes: animalCodes,
          vaccine_name: String(formData.get("vaccine_name") ?? "").trim(),
          vaccination_date: String(formData.get("vaccination_date") ?? "").trim(),
          next_due_date: String(formData.get("next_due_date") ?? "").trim() || undefined,
          batch_number: String(formData.get("batch_number") ?? "").trim() || undefined,
          administered_by: String(formData.get("administered_by") ?? "").trim() || undefined,
          dose_quantity: String(formData.get("dose_quantity") ?? "").trim()
            ? Number(formData.get("dose_quantity"))
            : undefined,
          dose_unit: String(formData.get("dose_unit") ?? "").trim() || undefined,
          notes: String(formData.get("notes") ?? "").trim() || undefined,
          ...clinicalCostFields(formData),
        };

  try {
    const { message } = await callLaravel(path, { method: "POST", token, body });
    revalidatePath("/farmer/health");
    revalidatePath("/admin/animals/health");
    return { success: true, message: message || "Records saved." };
  } catch (error) {
    if (error instanceof LaravelError) {
      return { success: false, message: error.message, errors: error.errors };
    }
    return { success: false, message: "Failed to save records." };
  }
}
