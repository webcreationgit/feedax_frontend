/** Pure consent helpers shared by the assistant and the profile page. */

/** The slug the assistant gates personal farm records on. */
export const AI_CONSENT_SLUG = "ai_processing";

export interface ConsentTypeRow {
  id?: unknown;
  slug?: unknown;
  name_ne?: unknown;
  name_en?: unknown;
  is_active?: unknown;
  latest_version?: { id?: unknown } | null;
}

export interface FarmerConsentRow {
  id?: unknown;
  consent_type_id?: unknown;
  consent_version_id?: unknown;
  decision?: unknown;
  decided_at?: unknown;
}

export type ConsentDecisionValue = "granted" | "withdrawn" | "declined";

export interface ConsentDecision {
  typeId: number;
  slug: string;
  nameNe: string;
  nameEn: string | null;
  /** Version currently in effect, null when the type has no version yet. */
  versionId: number | null;
  decision: ConsentDecisionValue | null;
  decidedAt: string | null;
  /** True only when the newest decision accepted the version in effect. */
  grantedCurrent: boolean;
}

export function toPositiveInt(value: unknown): number | null {
  const parsed = typeof value === "number" ? value : Number(value);

  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

function readDecision(value: unknown): ConsentDecisionValue | null {
  return value === "granted" || value === "withdrawn" || value === "declined"
    ? value
    : null;
}

/** The newest decision for one type; consent rows are append-only. */
export function latestDecisionFor(
  consents: readonly FarmerConsentRow[],
  typeId: number,
): FarmerConsentRow | null {
  let latest: FarmerConsentRow | null = null;

  for (const row of consents) {
    if (toPositiveInt(row.consent_type_id) !== typeId) continue;

    const rowId = toPositiveInt(row.id) ?? 0;
    if (latest === null || rowId > (toPositiveInt(latest.id) ?? 0)) latest = row;
  }

  return latest;
}

/**
 * One row per active consent type, newest decision applied. Laravel remains
 * authoritative; this only drives what the farmer sees.
 */
export function readConsentDecisions(
  types: readonly ConsentTypeRow[],
  consents: readonly FarmerConsentRow[],
): ConsentDecision[] {
  const decisions: ConsentDecision[] = [];

  for (const type of types) {
    if (type.is_active === false) continue;

    const typeId = toPositiveInt(type.id);
    const slug = typeof type.slug === "string" ? type.slug : null;
    if (typeId === null || slug === null) continue;

    const versionId = toPositiveInt(type.latest_version?.id);
    const latest = latestDecisionFor(consents, typeId);
    const decision = readDecision(latest?.decision);

    decisions.push({
      typeId,
      slug,
      nameNe: typeof type.name_ne === "string" ? type.name_ne : slug,
      nameEn: typeof type.name_en === "string" ? type.name_en : null,
      versionId,
      decision,
      decidedAt: typeof latest?.decided_at === "string" ? latest.decided_at : null,
      grantedCurrent:
        versionId !== null &&
        decision === "granted" &&
        toPositiveInt(latest?.consent_version_id) === versionId,
    });
  }

  return decisions.sort((a, b) => a.typeId - b.typeId);
}
