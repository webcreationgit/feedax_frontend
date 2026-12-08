"use server";

import { revalidatePath } from "next/cache";

import { getSession } from "@/lib/auth/session";

import { grantAiConsent } from "./consent";

export interface AiConsentResult {
  success: boolean;
}

/** Called by the Allow button; the farmer grants consent to their own record. */
export async function grantAiConsentAction(): Promise<AiConsentResult> {
  const session = await getSession();
  const farmerCode =
    session.status === "authenticated" ? session.user.farmerCode : null;

  const granted = await grantAiConsent(farmerCode);

  if (granted) revalidatePath("/farmer/assistant");

  return { success: granted };
}
