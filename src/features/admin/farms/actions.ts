"use server";

import { revalidatePath } from "next/cache";

import type { AdminActionResult, AdminFarmDetail } from "@/features/admin/types";
import { callLaravel, LaravelError } from "@/lib/auth/backend";
import { getSessionToken } from "@/lib/auth/session";

export async function createFarmAction(
  _prevState: AdminActionResult<AdminFarmDetail> | null,
  formData: FormData,
): Promise<AdminActionResult<AdminFarmDetail>> {
  const token = await getSessionToken();
  if (!token) {
    return { success: false, message: "Authentication required." };
  }

  const ownerCodeRaw = String(formData.get("owner_farmer_code") ?? "").trim();
  const ownerIdRaw = String(formData.get("owner_farmer_id") ?? "").trim();
  const capacityRaw = String(formData.get("livestock_capacity") ?? "").trim();
  const landAreaRaw = String(formData.get("land_area") ?? "").trim();
  const regionIdRaw = String(formData.get("region_id") ?? "").trim();
  const wardNumberRaw = String(formData.get("ward_number") ?? "").trim();
  const toleOrVillage = String(formData.get("tole_or_village") ?? "").trim() || undefined;

  const body: Record<string, unknown> = {
    owner_farmer_code: ownerCodeRaw || undefined,
    owner_farmer_id: !ownerCodeRaw && ownerIdRaw ? Number(ownerIdRaw) : undefined,
    farm_name: String(formData.get("farm_name") ?? "").trim(),
    shed_environment_id: String(formData.get("shed_environment_id") ?? "").trim()
      ? Number(formData.get("shed_environment_id"))
      : undefined,
    farm_type: String(formData.get("farm_type") ?? "").trim() || "dairy",
    milk_recording_mode:
      String(formData.get("milk_recording_mode") ?? "").trim() || undefined,
    livestock_capacity: capacityRaw ? Number(capacityRaw) : undefined,
    land_area: landAreaRaw ? Number(landAreaRaw) : undefined,
    land_area_unit: String(formData.get("land_area_unit") ?? "").trim() || undefined,
    farm_status: String(formData.get("farm_status") ?? "").trim() || "active",
    contact_person: String(formData.get("contact_person") ?? "").trim() || undefined,
    contact_phone: String(formData.get("contact_phone") ?? "").trim() || undefined,
    established_date: String(formData.get("established_date") ?? "").trim() || undefined,
    notes: String(formData.get("notes") ?? "").trim() || undefined,
  };

  if (regionIdRaw || wardNumberRaw || toleOrVillage) {
    body.address = {
      region_id: regionIdRaw ? Number(regionIdRaw) : undefined,
      ward_number: wardNumberRaw ? Number(wardNumberRaw) : undefined,
      tole_or_village: toleOrVillage,
    };
  }

  try {
    const { data, message } = await callLaravel<AdminFarmDetail>("/farms", {
      method: "POST",
      token,
      body,
    });
    revalidatePath("/admin/farms");
    revalidatePath("/farmer/farms");
    if (data.farm_code) revalidatePath(`/farmer/farms/${data.farm_code}`);
    return { success: true, message: message || "Farm registered successfully.", data };
  } catch (error) {
    if (error instanceof LaravelError) {
      return { success: false, message: error.message, errors: error.errors };
    }
    return { success: false, message: "Failed to register farm." };
  }
}

export async function updateFarmAction(
  code: string,
  _prevState: AdminActionResult<AdminFarmDetail> | null,
  formData: FormData,
): Promise<AdminActionResult<AdminFarmDetail>> {
  const token = await getSessionToken();
  if (!token) {
    return { success: false, message: "Authentication required." };
  }

  const capacityRaw = String(formData.get("livestock_capacity") ?? "").trim();
  const landAreaRaw = String(formData.get("land_area") ?? "").trim();
  const regionIdRaw = String(formData.get("region_id") ?? "").trim();
  const wardNumberRaw = String(formData.get("ward_number") ?? "").trim();
  const toleOrVillage = String(formData.get("tole_or_village") ?? "").trim() || null;

  const body: Record<string, unknown> = {
    farm_name: String(formData.get("farm_name") ?? "").trim(),
    shed_environment_id: String(formData.get("shed_environment_id") ?? "").trim()
      ? Number(formData.get("shed_environment_id"))
      : null,
    farm_type: String(formData.get("farm_type") ?? "").trim() || null,
    milk_recording_mode: String(formData.get("milk_recording_mode") ?? "").trim() || null,
    livestock_capacity: capacityRaw ? Number(capacityRaw) : null,
    land_area: landAreaRaw ? Number(landAreaRaw) : null,
    land_area_unit: String(formData.get("land_area_unit") ?? "").trim() || null,
    farm_status: String(formData.get("farm_status") ?? "").trim() || null,
    contact_person: String(formData.get("contact_person") ?? "").trim() || null,
    contact_phone: String(formData.get("contact_phone") ?? "").trim() || null,
    established_date: String(formData.get("established_date") ?? "").trim() || null,
    notes: String(formData.get("notes") ?? "").trim() || null,
  };

  if (regionIdRaw || wardNumberRaw || toleOrVillage) {
    body.address = {
      region_id: regionIdRaw ? Number(regionIdRaw) : null,
      ward_number: wardNumberRaw ? Number(wardNumberRaw) : null,
      tole_or_village: toleOrVillage,
    };
  }

  try {
    const { data, message } = await callLaravel<AdminFarmDetail>(
      `/farms/${encodeURIComponent(code)}`,
      {
        method: "PATCH",
        token,
        body,
      },
    );
    revalidatePath("/admin/farms");
    revalidatePath(`/admin/farms/${code}`);
    revalidatePath("/farmer/farms");
    revalidatePath(`/farmer/farms/${code}`);
    return { success: true, message: message || "Farm updated successfully.", data };
  } catch (error) {
    if (error instanceof LaravelError) {
      return { success: false, message: error.message, errors: error.errors };
    }
    return { success: false, message: "Failed to update farm." };
  }
}

export async function createAnimalGroupAction(
  farmCode: string,
  _prevState: AdminActionResult | null,
  formData: FormData,
): Promise<AdminActionResult> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };

  try {
    const { message } = await callLaravel(
      `/farms/${encodeURIComponent(farmCode)}/animal-groups`,
      {
        method: "POST",
        token,
        body: {
          group_name: String(formData.get("group_name") ?? "").trim(),
          description: String(formData.get("description") ?? "").trim() || undefined,
          is_active: true,
        },
      },
    );
    revalidatePath(`/admin/farms/${farmCode}`);
    return { success: true, message: message || "Animal group created." };
  } catch (error) {
    if (error instanceof LaravelError) {
      return { success: false, message: error.message, errors: error.errors };
    }
    return { success: false, message: "Failed to create animal group." };
  }
}

export async function addAnimalGroupMemberAction(
  farmCode: string,
  groupId: number,
  formData: FormData,
): Promise<AdminActionResult> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };

  try {
    const { message } = await callLaravel(
      `/farms/${encodeURIComponent(farmCode)}/animal-groups/${groupId}/members`,
      {
        method: "POST",
        token,
        body: {
          animal_code: String(formData.get("animal_code") ?? "").trim(),
          start_date: new Date().toISOString().slice(0, 10),
        },
      },
    );
    revalidatePath(`/admin/farms/${farmCode}`);
    return { success: true, message: message || "Animal added to group." };
  } catch (error) {
    if (error instanceof LaravelError) {
      return { success: false, message: error.message, errors: error.errors };
    }
    return { success: false, message: "Failed to add animal to group." };
  }
}

export async function removeAnimalGroupMemberAction(
  farmCode: string,
  groupId: number,
  memberId: number,
): Promise<AdminActionResult> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };

  try {
    const { message } = await callLaravel(
      `/farms/${encodeURIComponent(farmCode)}/animal-groups/${groupId}/members/${memberId}`,
      { method: "DELETE", token },
    );
    revalidatePath(`/admin/farms/${farmCode}`);
    return { success: true, message: message || "Animal removed from group." };
  } catch (error) {
    if (error instanceof LaravelError) {
      return { success: false, message: error.message, errors: error.errors };
    }
    return { success: false, message: "Failed to remove animal from group." };
  }
}

export async function grantFarmAccessAction(
  code: string,
  _prevState: AdminActionResult | null,
  formData: FormData,
): Promise<AdminActionResult> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };

  try {
    const { message } = await callLaravel(`/farms/${encodeURIComponent(code)}/access`, {
      method: "POST",
      token,
      body: {
        user_id: Number(formData.get("user_id")),
        relationship: String(formData.get("relationship") ?? "worker"),
        access_level: String(formData.get("access_level") ?? "entry_only"),
      },
    });
    revalidatePath(`/admin/farms/${code}`);
    return { success: true, message: message || "Farm access granted." };
  } catch (error) {
    if (error instanceof LaravelError) {
      return { success: false, message: error.message, errors: error.errors };
    }
    return { success: false, message: "Failed to grant farm access." };
  }
}

export async function revokeFarmAccessAction(
  code: string,
  accessId: number,
): Promise<AdminActionResult> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };

  try {
    const { message } = await callLaravel(
      `/farms/${encodeURIComponent(code)}/access/${accessId}/revoke`,
      { method: "POST", token, body: {} },
    );
    revalidatePath(`/admin/farms/${code}`);
    return { success: true, message: message || "Farm access revoked." };
  } catch (error) {
    if (error instanceof LaravelError) {
      return { success: false, message: error.message, errors: error.errors };
    }
    return { success: false, message: "Failed to revoke farm access." };
  }
}
