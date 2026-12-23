"use server";

import { revalidatePath } from "next/cache";

import type { AdminActionResult } from "@/features/admin/types";
import { callLaravel, LaravelError } from "@/lib/auth/backend";
import { getSessionToken } from "@/lib/auth/session";

export async function recordFinanceEntry(
  resource: "farms" | "animals",
  code: string,
  entryKey: string,
  form: FormData,
): Promise<AdminActionResult> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Sign in to record an entry." };
  if (!["farms", "animals"].includes(resource)) {
    return { success: false, message: "Invalid finance entry." };
  }

  try {
    const { message } = await callLaravel(`/${resource}/${encodeURIComponent(code)}/finances`, {
      method: "POST",
      token,
      body: {
        entry_key: entryKey,
        entry_date: form.get("entry_date"),
        kind: form.get("kind"),
        description: form.get("description"),
        amount: form.get("amount"),
      },
    });
    revalidatePath("/farmer/animals/[code]", "page");
    revalidatePath("/farmer/farms/[code]", "page");
    return { success: true, message };
  } catch (error) {
    return error instanceof LaravelError
      ? { success: false, message: error.message, errors: error.errors }
      : { success: false, message: "Could not record the entry." };
  }
}
