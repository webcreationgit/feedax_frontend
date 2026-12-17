"use server";

import { revalidatePath } from "next/cache";

import { getSession } from "@/lib/auth/session";

import { setConsentDecision } from "./data";

export interface ConsentActionResult {
  success: boolean;
}

export interface ConsentDecisionInput {
  typeId: number;
  versionId: number;
  decision: "granted" | "withdrawn";
}

export async function setConsentDecisionAction(
  input: ConsentDecisionInput,
): Promise<ConsentActionResult> {
  const session = await getSession();
  const farmerCode =
    session.status === "authenticated" ? session.user.farmerCode : null;

  if (farmerCode === null) return { success: false };

  const saved = await setConsentDecision(
    farmerCode,
    input.typeId,
    input.versionId,
    input.decision,
  );

  if (saved) {
    // The assistant reads the same consent, so refresh both surfaces.
    revalidatePath("/farmer/profile");
    revalidatePath("/farmer/assistant");
  }

  return { success: saved };
}
