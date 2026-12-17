"use server";

import { revalidatePath } from "next/cache";

import type { AdminActionResult } from "@/features/admin/types";
import { callLaravel, LaravelError } from "@/lib/auth/backend";
import { getSessionToken } from "@/lib/auth/session";

export async function generateReportExportAction(
  reportCode: string,
): Promise<AdminActionResult> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };

  try {
    const { message } = await callLaravel(
      `/reports/${encodeURIComponent(reportCode)}/exports`,
      {
        method: "POST",
        token,
        body: { format: "csv" },
      },
    );
    revalidatePath("/admin/reports");
    return { success: true, message: message || "Export created." };
  } catch (error) {
    if (error instanceof LaravelError) return { success: false, message: error.message };
    return { success: false, message: "Failed to generate export." };
  }
}
