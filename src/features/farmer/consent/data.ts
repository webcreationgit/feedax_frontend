import { callLaravel, LaravelError } from "@/lib/auth/backend";
import { getSessionToken } from "@/lib/auth/session";

import {
  readConsentDecisions,
  type ConsentDecision,
  type ConsentTypeRow,
  type FarmerConsentRow,
} from "./state";

/** Every active consent type with the farmer's newest decision on it. */
export async function loadConsentDecisions(
  farmerCode: string | null,
): Promise<ConsentDecision[]> {
  if (farmerCode === null) return [];

  const token = await getSessionToken();
  if (!token) return [];

  try {
    const [types, consents] = await Promise.all([
      callLaravel<ConsentTypeRow[]>("/consent-types", { token }),
      callLaravel<FarmerConsentRow[]>(
        `/farmers/${encodeURIComponent(farmerCode)}/consents`,
        { token },
      ),
    ]);

    return readConsentDecisions(
      Array.isArray(types.data) ? types.data : [],
      Array.isArray(consents.data) ? consents.data : [],
    );
  } catch (error) {
    if (error instanceof LaravelError) return [];

    throw error;
  }
}

/**
 * Records a decision for the farmer's own profile. Laravel re-checks that the
 * caller is the primary user, so this cannot be aimed at someone else.
 */
export async function setConsentDecision(
  farmerCode: string,
  typeId: number,
  versionId: number,
  decision: "granted" | "withdrawn",
): Promise<boolean> {
  const token = await getSessionToken();
  if (!token) return false;

  try {
    await callLaravel(`/farmers/${encodeURIComponent(farmerCode)}/consents`, {
      method: "POST",
      token,
      body: {
        consent_type_id: typeId,
        consent_version_id: versionId,
        decision,
        method: "app",
      },
    });

    return true;
  } catch {
    return false;
  }
}
