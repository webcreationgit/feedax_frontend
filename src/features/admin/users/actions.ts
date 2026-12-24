"use server";

import { revalidatePath } from "next/cache";

import { callLaravel, LaravelError } from "@/lib/auth/backend";
import { getSessionToken } from "@/lib/auth/session";
import { normalizeCountryMobile } from "@/lib/country-mobile";

import type { ActionResponse, AdminUserDetail } from "./types";

export async function createUserAction(
  _prevState: ActionResponse<AdminUserDetail> | null,
  formData: FormData,
): Promise<ActionResponse<AdminUserDetail>> {
  const token = await getSessionToken();

  if (!token) {
    return {
      success: false,
      message: "Authentication required.",
    };
  }

  const name = String(formData.get("name") ?? "").trim();
  const mobileRaw = String(formData.get("mobile") ?? "").trim();
  const callingCode = String(formData.get("calling_code") ?? "+977").trim() || "+977";
  const normalizedMobile = normalizeCountryMobile(mobileRaw, callingCode);
  const emailRaw = String(formData.get("email") ?? "").trim();
  const email = emailRaw.length > 0 ? emailRaw : undefined;
  const passwordRaw = String(formData.get("password") ?? "");
  const password = passwordRaw.length > 0 ? passwordRaw : undefined;
  const preferred_language = (formData.get("preferred_language") as "ne" | "en") || "ne";
  const roles = formData.getAll("roles").map((r) => String(r).trim()).filter(Boolean);

  const errors: Record<string, string[]> = {};

  if (!name) {
    errors.name = ["Name is required."];
  } else if (name.length > 150) {
    errors.name = ["Name must not exceed 150 characters."];
  }

  if (!mobileRaw) {
    errors.mobile = ["Mobile number is required."];
  } else if (!normalizedMobile) {
    errors.mobile = [
      callingCode === "+91"
        ? "Enter a valid 10-digit India mobile number (e.g. 9876543210)."
        : "Enter a valid 10-digit Nepal mobile number (e.g. 9812345678).",
    ];
  }

  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = ["Please enter a valid email address."];
  }

  if (password && password.length < 8) {
    errors.password = ["Password must be at least 8 characters."];
  }

  if (roles.length === 0) {
    errors.roles = ["At least one role must be assigned."];
  }

  if (Object.keys(errors).length > 0) {
    return {
      success: false,
      message: "Please correct the form errors.",
      errors,
    };
  }

  try {
    const { data, message } = await callLaravel<AdminUserDetail>("/users", {
      method: "POST",
      token,
      body: {
        name,
        mobile: normalizedMobile,
        email,
        password,
        preferred_language,
        roles,
      },
    });

    revalidatePath("/admin/users");
    return {
      success: true,
      message: message || "User created successfully.",
      data,
    };
  } catch (error) {
    if (error instanceof LaravelError) {
      return {
        success: false,
        message: error.message,
        errors: error.errors,
      };
    }

    return {
      success: false,
      message: "An unexpected error occurred while creating the user.",
    };
  }
}

export async function updateUserAction(
  userId: number,
  _prevState: ActionResponse<AdminUserDetail> | null,
  formData: FormData,
): Promise<ActionResponse<AdminUserDetail>> {
  const token = await getSessionToken();

  if (!token) {
    return { success: false, message: "Authentication required." };
  }

  const name = String(formData.get("name") ?? "").trim();
  const emailRaw = String(formData.get("email") ?? "").trim();
  const email = emailRaw.length > 0 ? emailRaw : null;
  const preferred_language = (formData.get("preferred_language") as "ne" | "en") || "ne";
  const status = formData.get("status") as "active" | "inactive" | "suspended" | null;
  const roles = formData.getAll("roles").map((r) => String(r).trim()).filter(Boolean);

  const errors: Record<string, string[]> = {};

  if (!name) {
    errors.name = ["Name is required."];
  } else if (name.length > 150) {
    errors.name = ["Name must not exceed 150 characters."];
  }

  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = ["Please enter a valid email address."];
  }

  if (Object.keys(errors).length > 0) {
    return {
      success: false,
      message: "Please correct the form errors.",
      errors,
    };
  }

  try {
    const updateBody: Record<string, unknown> = {
      name,
      email,
      preferred_language,
    };

    if (status) {
      updateBody.status = status;
    }

    const { data, message } = await callLaravel<AdminUserDetail>(`/users/${userId}`, {
      method: "PATCH",
      token,
      body: updateBody,
    });

    // If roles were specified and changed, sync them via assignRoles endpoint
    if (roles.length > 0) {
      await callLaravel<AdminUserDetail>(`/users/${userId}/roles`, {
        method: "POST",
        token,
        body: { roles },
      });
    }

    revalidatePath("/admin/users");
    revalidatePath(`/admin/users/${userId}`);

    return {
      success: true,
      message: message || "User updated successfully.",
      data,
    };
  } catch (error) {
    if (error instanceof LaravelError) {
      return {
        success: false,
        message: error.message,
        errors: error.errors,
      };
    }

    return {
      success: false,
      message: "An unexpected error occurred while updating the user.",
    };
  }
}

export async function updateUserStatusAction(
  userId: number,
  status: "active" | "inactive" | "suspended",
): Promise<ActionResponse<AdminUserDetail>> {
  const token = await getSessionToken();

  if (!token) {
    return { success: false, message: "Authentication required." };
  }

  try {
    const { data, message } = await callLaravel<AdminUserDetail>(`/users/${userId}`, {
      method: "PATCH",
      token,
      body: { status },
    });

    revalidatePath("/admin/users");
    revalidatePath(`/admin/users/${userId}`);

    return {
      success: true,
      message: message || `User account set to ${status}.`,
      data,
    };
  } catch (error) {
    if (error instanceof LaravelError) {
      return {
        success: false,
        message: error.message,
        errors: error.errors,
      };
    }

    return {
      success: false,
      message: "Failed to change user status.",
    };
  }
}

export async function assignUserRolesAction(
  userId: number,
  roles: string[],
): Promise<ActionResponse<AdminUserDetail>> {
  const token = await getSessionToken();

  if (!token) {
    return { success: false, message: "Authentication required." };
  }

  if (roles.length === 0) {
    return {
      success: false,
      message: "A user must have at least one assigned role.",
    };
  }

  try {
    const { data, message } = await callLaravel<AdminUserDetail>(`/users/${userId}/roles`, {
      method: "POST",
      token,
      body: { roles },
    });

    revalidatePath("/admin/users");
    revalidatePath(`/admin/users/${userId}`);

    return {
      success: true,
      message: message || "Roles updated successfully.",
      data,
    };
  } catch (error) {
    if (error instanceof LaravelError) {
      return {
        success: false,
        message: error.message,
        errors: error.errors,
      };
    }

    return {
      success: false,
      message: "Failed to update user roles.",
    };
  }
}

export async function deleteUserAction(userId: number): Promise<{ success: boolean; message: string; errors?: Record<string, string[]> }> {
  const token = await getSessionToken();

  if (!token) {
    return { success: false, message: "Authentication required." };
  }

  try {
    const { message } = await callLaravel(`/users/${userId}`, {
      method: "DELETE",
      token,
    });

    revalidatePath("/admin/users");
    revalidatePath("/admin/farmers");
    revalidatePath("/admin/farms");
    revalidatePath("/admin/animals");

    return {
      success: true,
      message: message || "User permanently deleted.",
    };
  } catch (error) {
    if (error instanceof LaravelError) {
      return {
        success: false,
        message: error.message,
        errors: error.errors,
      };
    }

    return {
      success: false,
      message: "Failed to delete user.",
    };
  }
}
