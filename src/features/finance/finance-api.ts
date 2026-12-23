"use server";

import { revalidatePath } from "next/cache";

import { callLaravel, LaravelError } from "@/lib/auth/backend";
import { getSessionToken } from "@/lib/auth/session";

export interface FinanceApiResult<T = unknown> {
  success: boolean;
  status: number;
  message: string;
  data?: T;
  errors?: Record<string, string[]>;
}

const ALLOWED_PREFIXES = ["/farms/", "/animals/", "/finance/", "/admin/finance/"];

/**
 * Single authenticated proxy for the farm finance and feeding automation API.
 * Laravel enforces every permission; this only forwards the user's token.
 */
export async function financeRequest<T = unknown>(
  path: string,
  method: "GET" | "POST" | "PATCH" | "DELETE" = "GET",
  body?: Record<string, unknown>,
): Promise<FinanceApiResult<T>> {
  const token = await getSessionToken();
  if (!token) return { success: false, status: 401, message: "Please sign in again." };
  if (!ALLOWED_PREFIXES.some((prefix) => path.startsWith(prefix)) || path.includes("..")) {
    return { success: false, status: 400, message: "Invalid request." };
  }

  try {
    const { data, message } = await callLaravel<T>(path, { method, token, body });
    if (method !== "GET") {
      revalidatePath("/farmer/finance");
      revalidatePath("/farmer/feed");
      revalidatePath("/admin/finance");
    }
    return { success: true, status: 200, message, data };
  } catch (error) {
    if (error instanceof LaravelError) {
      return { success: false, status: error.status, message: error.message, errors: error.errors };
    }
    return { success: false, status: 500, message: "Something went wrong. Please try again." };
  }
}
