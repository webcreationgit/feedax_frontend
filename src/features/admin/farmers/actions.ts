"use server";

import { revalidatePath } from "next/cache";

import type { AdminActionResult, AdminFarmerDetail } from "@/features/admin/types";
import { callLaravel, LaravelError } from "@/lib/auth/backend";
import { getSessionToken } from "@/lib/auth/session";
import { normalizeCountryMobile } from "@/lib/country-mobile";

export async function createFarmerAction(
  _prevState: AdminActionResult<AdminFarmerDetail> | null,
  formData: FormData,
): Promise<AdminActionResult<AdminFarmerDetail>> {
  const token = await getSessionToken();
  if (!token) {
    return { success: false, message: "Authentication required." };
  }

  const full_name = String(formData.get("full_name") ?? "").trim();
  const mobileRaw = String(formData.get("mobile") ?? "").trim();
  const callingCode = String(formData.get("calling_code") ?? "+977").trim() || "+977";
  const mobile = normalizeCountryMobile(mobileRaw, callingCode) ?? mobileRaw;
  const altRaw = String(formData.get("alternate_mobile") ?? "").trim();
  const alternate_mobile = altRaw ? (normalizeCountryMobile(altRaw, callingCode) ?? altRaw) : undefined;
  const email = String(formData.get("email") ?? "").trim() || undefined;
  const farmer_type = String(formData.get("farmer_type") ?? "").trim() || undefined;
  const preferred_language =
    String(formData.get("preferred_language") ?? "").trim() || undefined;
  const membership_status =
    String(formData.get("membership_status") ?? "").trim() || "pending";
  const registration_date =
    String(formData.get("registration_date") ?? "").trim() || undefined;
  const notes = String(formData.get("notes") ?? "").trim() || undefined;
  const tole_or_village =
    String(formData.get("tole_or_village") ?? "").trim() || undefined;
  const regionIdRaw = String(formData.get("region_id") ?? "").trim();
  const wardNumberRaw = String(formData.get("ward_number") ?? "").trim();

  const body: Record<string, unknown> = {
    full_name,
    mobile,
    alternate_mobile,
    email,
    preferred_language,
    farmer_type,
    membership_status,
    registration_date,
    notes,
  };

  if (tole_or_village || regionIdRaw || wardNumberRaw) {
    body.address = {
      address_type: "home",
      region_id: regionIdRaw ? Number(regionIdRaw) : undefined,
      ward_number: wardNumberRaw ? Number(wardNumberRaw) : undefined,
      tole_or_village,
      is_primary: true,
    };
  }

  try {
    const { data, message } = await callLaravel<AdminFarmerDetail>("/farmers", {
      method: "POST",
      token,
      body,
    });
    revalidatePath("/admin/farmers");
    revalidatePath("/staff/farmers");
    return {
      success: true,
      message: message || "Farmer registered successfully.",
      data,
    };
  } catch (error) {
    if (error instanceof LaravelError) {
      return { success: false, message: error.message, errors: error.errors };
    }
    return { success: false, message: "Failed to register farmer." };
  }
}

export async function updateFarmerAction(
  code: string,
  _prevState: AdminActionResult<AdminFarmerDetail> | null,
  formData: FormData,
): Promise<AdminActionResult<AdminFarmerDetail>> {
  const token = await getSessionToken();
  if (!token) {
    return { success: false, message: "Authentication required." };
  }

  const altRaw = String(formData.get("alternate_mobile") ?? "").trim();

  const body = {
    full_name: String(formData.get("full_name") ?? "").trim(),
    alternate_mobile: altRaw
      ? (normalizeCountryMobile(altRaw, String(formData.get("calling_code") ?? "+977")) ?? altRaw)
      : null,
    email: String(formData.get("email") ?? "").trim() || null,
    preferred_language:
      String(formData.get("preferred_language") ?? "").trim() || undefined,
    farmer_type: String(formData.get("farmer_type") ?? "").trim() || null,
    notes: String(formData.get("notes") ?? "").trim() || null,
  };

  try {
    const { data, message } = await callLaravel<AdminFarmerDetail>(
      `/farmers/${encodeURIComponent(code)}`,
      {
        method: "PATCH",
        token,
        body,
      },
    );
    revalidatePath("/admin/farmers");
    revalidatePath(`/admin/farmers/${code}`);
    return {
      success: true,
      message: message || "Farmer updated successfully.",
      data,
    };
  } catch (error) {
    if (error instanceof LaravelError) {
      return { success: false, message: error.message, errors: error.errors };
    }
    return { success: false, message: "Failed to update farmer." };
  }
}

export async function changeFarmerMembershipAction(
  code: string,
  status: string,
  reason: string,
): Promise<AdminActionResult<AdminFarmerDetail>> {
  const token = await getSessionToken();
  if (!token) {
    return { success: false, message: "Authentication required." };
  }

  try {
    const { data, message } = await callLaravel<AdminFarmerDetail>(
      `/farmers/${encodeURIComponent(code)}/membership-status`,
      {
        method: "PATCH",
        token,
        body: { status, reason: reason.trim() || undefined },
      },
    );
    revalidatePath("/admin/farmers");
    revalidatePath(`/admin/farmers/${code}`);
    revalidatePath(`/admin/farmers/${code}/edit`);
    return {
      success: true,
      message: message || "Membership status updated.",
      data,
    };
  } catch (error) {
    if (error instanceof LaravelError) {
      return { success: false, message: error.message, errors: error.errors };
    }
    return { success: false, message: "Failed to update membership status." };
  }
}

export async function addFarmerAddressAction(
  code: string,
  _prevState: AdminActionResult | null,
  formData: FormData,
): Promise<AdminActionResult> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };

  const regionIdRaw = String(formData.get("region_id") ?? "").trim();
  const wardNumberRaw = String(formData.get("ward_number") ?? "").trim();

  try {
    const { message } = await callLaravel(
      `/farmers/${encodeURIComponent(code)}/addresses`,
      {
        method: "POST",
        token,
        body: {
          address_type: String(formData.get("address_type") ?? "home").trim() || "home",
          region_id: regionIdRaw ? Number(regionIdRaw) : null,
          ward_number: wardNumberRaw ? Number(wardNumberRaw) : null,
          tole_or_village: String(formData.get("tole_or_village") ?? "").trim() || null,
          address_details: String(formData.get("address_details") ?? "").trim() || null,
          is_primary: formData.get("is_primary") === "1",
        },
      },
    );
    revalidatePath(`/admin/farmers/${code}`);
    return { success: true, message: message || "Address added." };
  } catch (error) {
    if (error instanceof LaravelError) {
      return { success: false, message: error.message, errors: error.errors };
    }
    return { success: false, message: "Failed to add address." };
  }
}

export async function updateFarmerAddressAction(
  code: string,
  addressId: number,
  _prevState: AdminActionResult | null,
  formData: FormData,
): Promise<AdminActionResult> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };

  const regionIdRaw = String(formData.get("region_id") ?? "").trim();
  const wardNumberRaw = String(formData.get("ward_number") ?? "").trim();

  try {
    const { message } = await callLaravel(
      `/farmers/${encodeURIComponent(code)}/addresses/${addressId}`,
      {
        method: "PATCH",
        token,
        body: {
          address_type: String(formData.get("address_type") ?? "home").trim() || "home",
          region_id: regionIdRaw ? Number(regionIdRaw) : null,
          ward_number: wardNumberRaw ? Number(wardNumberRaw) : null,
          tole_or_village: String(formData.get("tole_or_village") ?? "").trim() || null,
          address_details: String(formData.get("address_details") ?? "").trim() || null,
          is_primary: formData.get("is_primary") === "1",
        },
      },
    );
    revalidatePath(`/admin/farmers/${code}`);
    return { success: true, message: message || "Address updated." };
  } catch (error) {
    if (error instanceof LaravelError) {
      return { success: false, message: error.message, errors: error.errors };
    }
    return { success: false, message: "Failed to update address." };
  }
}

export async function deleteFarmerAddressAction(
  code: string,
  addressId: number,
): Promise<AdminActionResult> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };

  try {
    const { message } = await callLaravel(
      `/farmers/${encodeURIComponent(code)}/addresses/${addressId}`,
      { method: "DELETE", token },
    );
    revalidatePath(`/admin/farmers/${code}`);
    return { success: true, message: message || "Address deleted." };
  } catch (error) {
    if (error instanceof LaravelError) {
      return { success: false, message: error.message, errors: error.errors };
    }
    return { success: false, message: "Failed to delete address." };
  }
}

export async function assignFarmerStaffAction(
  code: string,
  _prevState: AdminActionResult | null,
  formData: FormData,
): Promise<AdminActionResult> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };

  try {
    const { message } = await callLaravel(
      `/farmers/${encodeURIComponent(code)}/assignments`,
      {
        method: "POST",
        token,
        body: {
          staff_id: Number(formData.get("staff_id")),
          assignment_type: String(formData.get("assignment_type") ?? "field"),
          remarks: String(formData.get("remarks") ?? "").trim() || undefined,
        },
      },
    );
    revalidatePath(`/admin/farmers/${code}`);
    return { success: true, message: message || "Staff assigned." };
  } catch (error) {
    if (error instanceof LaravelError) {
      return { success: false, message: error.message, errors: error.errors };
    }
    return { success: false, message: "Failed to assign staff." };
  }
}

async function reviewChangeRequest(
  code: string,
  requestId: number,
  decision: "approve" | "reject",
  reviewNote?: string,
): Promise<AdminActionResult> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };

  try {
    const { message } = await callLaravel(
      `/farmers/${encodeURIComponent(code)}/change-requests/${requestId}/${decision}`,
      {
        method: "POST",
        token,
        ...(reviewNote ? { body: { review_note: reviewNote } } : {}),
      },
    );
    revalidatePath(`/admin/farmers/${code}`);
    return {
      success: true,
      message: message || `Change request ${decision}d.`,
    };
  } catch (error) {
    if (error instanceof LaravelError) {
      return { success: false, message: error.message, errors: error.errors };
    }
    return { success: false, message: `Failed to ${decision} change request.` };
  }
}

export async function approveChangeRequestAction(
  code: string,
  requestId: number,
  reviewNote?: string,
): Promise<AdminActionResult> {
  return reviewChangeRequest(code, requestId, "approve", reviewNote);
}

export async function rejectChangeRequestAction(
  code: string,
  requestId: number,
  reviewNote?: string,
): Promise<AdminActionResult> {
  return reviewChangeRequest(code, requestId, "reject", reviewNote);
}

export async function endFarmerAssignmentAction(
  code: string,
  assignmentId: number,
): Promise<AdminActionResult> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };

  try {
    const { message } = await callLaravel(
      `/farmers/${encodeURIComponent(code)}/assignments/${assignmentId}/end`,
      { method: "POST", token, body: {} },
    );
    revalidatePath(`/admin/farmers/${code}`);
    return { success: true, message: message || "Assignment ended." };
  } catch (error) {
    if (error instanceof LaravelError) {
      return { success: false, message: error.message, errors: error.errors };
    }
    return { success: false, message: "Failed to end assignment." };
  }
}
