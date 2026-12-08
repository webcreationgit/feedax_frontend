import { callLaravel, LaravelError } from "@/lib/auth/backend";
import { getSessionToken } from "@/lib/auth/session";

import {
  readAiConsentState,
  UNKNOWN_CONSENT_STATE,
  type AiConsentState,
  type ConsentTypeRow,
  type FarmerConsentRow,
} from "./consent-state";

export type { AiConsentState } from "./consent-state";

/**
 * Reads the AI-processing consent for a farmer. The code comes from the
 * session (`/auth/me`), so this costs two backend calls, not three.
 */
export async function loadAiConsentState(
  farmerCode: string | null,
): Promise<AiConsentState> {
  if (farmerCode === null) {
    return { ...UNKNOWN_CONSENT_STATE, allowed: false };
  }

  const token = await getSessionToken();

  if (!token) return UNKNOWN_CONSENT_STATE;

  try {
    const [types, consents] = await Promise.all([
      callLaravel<ConsentTypeRow[]>("/consent-types", { token }),
      callLaravel<FarmerConsentRow[]>(
        `/farmers/${encodeURIComponent(farmerCode)}/consents`,
        { token },
      ),
    ]);

    return readAiConsentState(
      Array.isArray(types.data) ? types.data : [],
      Array.isArray(consents.data) ? consents.data : [],
      farmerCode,
    );
  } catch (error) {
    // A failed lookup must not claim consent either way; keep the panel quiet
    // and let the assistant's own 403 explain the truth.
    if (error instanceof LaravelError) return UNKNOWN_CONSENT_STATE;

    throw error;
  }
}

/** Records a grant for the authenticated farmer's own profile. */
export async function grantAiConsent(farmerCode: string | null): Promise<boolean> {
  if (farmerCode === null) return false;

  const token = await getSessionToken();

  if (!token) return false;

  const state = await loadAiConsentState(farmerCode);

  if (state.typeId === null || state.versionId === null) return false;

  try {
    await callLaravel(`/farmers/${encodeURIComponent(farmerCode)}/consents`, {
      method: "POST",
      token,
      body: {
        consent_type_id: state.typeId,
        consent_version_id: state.versionId,
        decision: "granted",
        method: "app",
      },
    });

    return true;
  } catch {
    return false;
  }
}
