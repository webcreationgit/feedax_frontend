import {
  AI_CONSENT_SLUG,
  latestDecisionFor,
  toPositiveInt,
  type FarmerConsentRow as SharedConsentRow,
  type ConsentTypeRow as SharedTypeRow,
} from "../consent/state";

export { AI_CONSENT_SLUG } from "../consent/state";
export type { ConsentTypeRow, FarmerConsentRow } from "../consent/state";

export interface AiConsentState {
  /** null when it could not be determined, so the panel stays quiet. */
  allowed: boolean | null;
  /** False when there is no type/version to grant, or no farmer profile. */
  canGrant: boolean;
  typeId: number | null;
  versionId: number | null;
  farmerCode: string | null;
}

export const UNKNOWN_CONSENT_STATE: AiConsentState = {
  allowed: null,
  canGrant: false,
  typeId: null,
  versionId: null,
  farmerCode: null,
};

/**
 * Laravel is authoritative; this only decides whether to offer the button.
 *
 * A grant counts only when it is the newest decision for the type *and* it
 * accepted the version currently in effect — after a version bump the farmer
 * is asked again.
 */
export function readAiConsentState(
  types: readonly SharedTypeRow[],
  consents: readonly SharedConsentRow[],
  farmerCode: string | null,
): AiConsentState {
  const type = types.find(
    (row) => row.slug === AI_CONSENT_SLUG && row.is_active !== false,
  );
  const typeId = toPositiveInt(type?.id);
  const versionId = toPositiveInt(type?.latest_version?.id);

  if (typeId === null || versionId === null) {
    // The type is missing entirely: nothing can be granted, so records stay
    // closed. An admin seeds it; a farmer cannot fix this from the app.
    return { ...UNKNOWN_CONSENT_STATE, allowed: false };
  }

  const latest = latestDecisionFor(consents, typeId);

  const allowed =
    latest !== null &&
    latest.decision === "granted" &&
    toPositiveInt(latest.consent_version_id) === versionId;

  return { allowed, canGrant: farmerCode !== null, typeId, versionId, farmerCode };
}
