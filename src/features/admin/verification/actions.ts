"use server";

import { revalidatePath } from "next/cache";

import { callLaravel, LaravelError } from "@/lib/auth/backend";
import { getSessionToken } from "@/lib/auth/session";

export type VerificationStatus = "active" | "closed" | "suspended" | "pending";

export interface VerificationResult {
  success: boolean;
  message: string;
}

export async function setFarmerVerificationAction(
  farmerCode: string,
  status: VerificationStatus,
  reason: string | null,
  confirmMobileVerified = false,
): Promise<VerificationResult> {
  const token = await getSessionToken();

  if (!token) {
    return { success: false, message: "Authentication required." };
  }

  const trimmed = reason?.trim() ?? "";

  if (status === "closed" && trimmed.length === 0) {
    return { success: false, message: "A reason is required when rejecting a registration." };
  }

  try {
    await callLaravel(`/farmers/${encodeURIComponent(farmerCode)}/membership-status`, {
      method: "PATCH",
      token,
      body: {
        status,
        ...(trimmed ? { reason: trimmed } : {}),
        ...(confirmMobileVerified ? { confirm_mobile_verified: true } : {}),
      },
    });

    revalidatePath("/admin/farmer-verifications");
    revalidatePath("/admin/farmers");

    return { success: true, message: "Verification status updated." };
  } catch (error) {
    if (error instanceof LaravelError) {
      return { success: false, message: error.message };
    }

    return { success: false, message: "Could not update the verification status." };
  }
}
