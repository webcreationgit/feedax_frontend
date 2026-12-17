"use server";

import { revalidatePath } from "next/cache";

import { callLaravel, LaravelError } from "@/lib/auth/backend";
import { getSessionToken } from "@/lib/auth/session";

export interface RoleActionResult {
  success: boolean;
  message: string;
  errors?: Record<string, string[]>;
  roleName?: string;
}

function permissionsFrom(formData: FormData): string[] {
  return formData
    .getAll("permissions")
    .map((value) => String(value).trim())
    .filter((value) => value.length > 0);
}

function failure(error: unknown, fallback: string): RoleActionResult {
  if (error instanceof LaravelError) {
    return { success: false, message: error.message, errors: error.errors };
  }

  return { success: false, message: fallback };
}

export async function createRoleAction(
  _prevState: RoleActionResult | null,
  formData: FormData,
): Promise<RoleActionResult> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };

  const name = String(formData.get("name") ?? "")
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");

  try {
    await callLaravel("/roles", {
      method: "POST",
      token,
      body: { name, permissions: permissionsFrom(formData) },
    });

    revalidatePath("/admin/roles");

    return { success: true, message: "Role created.", roleName: name };
  } catch (error) {
    return failure(error, "Failed to create the role.");
  }
}

export async function updateRoleAction(
  roleName: string,
  _prevState: RoleActionResult | null,
  formData: FormData,
): Promise<RoleActionResult> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };

  try {
    await callLaravel(`/roles/${encodeURIComponent(roleName)}`, {
      method: "PATCH",
      token,
      body: { permissions: permissionsFrom(formData) },
    });

    revalidatePath("/admin/roles");
    revalidatePath(`/admin/roles/${roleName}`);

    return { success: true, message: "Role updated.", roleName };
  } catch (error) {
    return failure(error, "Failed to update the role.");
  }
}

export async function deleteRoleAction(roleName: string): Promise<RoleActionResult> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };

  try {
    await callLaravel(`/roles/${encodeURIComponent(roleName)}`, {
      method: "DELETE",
      token,
    });

    revalidatePath("/admin/roles");

    return { success: true, message: "Role deleted." };
  } catch (error) {
    return failure(error, "Failed to delete the role.");
  }
}
