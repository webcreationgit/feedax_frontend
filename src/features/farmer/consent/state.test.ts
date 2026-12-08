import { describe, expect, it } from "vitest";

import { readConsentDecisions } from "./state";

const TYPES = [
  {
    id: 1,
    slug: "farm_records",
    name_ne: "फार्म तथा पशु तथ्याङ्क",
    name_en: "Farm & Livestock Data Processing",
    is_active: true,
    latest_version: { id: 11 },
  },
  {
    id: 4,
    slug: "ai_processing",
    name_ne: "एआई डाटा प्रशोधन सहमति",
    name_en: "AI Data Processing",
    is_active: true,
    latest_version: { id: 41 },
  },
];

describe("readConsentDecisions", () => {
  it("lists every active type, undecided ones included", () => {
    const rows = readConsentDecisions(TYPES, []);

    expect(rows).toHaveLength(2);
    expect(rows.map((row) => row.slug)).toEqual(["farm_records", "ai_processing"]);
    expect(rows.every((row) => row.decision === null)).toBe(true);
    expect(rows.every((row) => row.grantedCurrent === false)).toBe(true);
    expect(rows[1]).toMatchObject({ nameNe: "एआई डाटा प्रशोधन सहमति", versionId: 41 });
  });

  it("marks a grant on the current version as allowed", () => {
    const rows = readConsentDecisions(
      TYPES,
      [{ id: 7, consent_type_id: 4, consent_version_id: 41, decision: "granted" }],
    );

    const ai = rows.find((row) => row.slug === "ai_processing");

    expect(ai?.decision).toBe("granted");
    expect(ai?.grantedCurrent).toBe(true);
  });

  it("uses the newest decision, so a withdrawal takes effect", () => {
    const rows = readConsentDecisions(
      TYPES,
      [
        { id: 7, consent_type_id: 4, consent_version_id: 41, decision: "granted" },
        { id: 9, consent_type_id: 4, consent_version_id: 41, decision: "withdrawn" },
      ],
    );

    const ai = rows.find((row) => row.slug === "ai_processing");

    expect(ai?.decision).toBe("withdrawn");
    expect(ai?.grantedCurrent).toBe(false);
  });

  it("treats a grant on an older version as no longer in effect", () => {
    const rows = readConsentDecisions(
      TYPES,
      [{ id: 7, consent_type_id: 4, consent_version_id: 3, decision: "granted" }],
    );

    expect(rows.find((row) => row.slug === "ai_processing")?.grantedCurrent).toBe(false);
  });

  it("keeps the decision date and skips inactive or versionless types", () => {
    const rows = readConsentDecisions(
      [
        ...TYPES,
        { id: 9, slug: "marketing", name_ne: "मार्केटिङ", is_active: false, latest_version: { id: 90 } },
        { id: 8, slug: "public_story", name_ne: "कथा", is_active: true, latest_version: null },
      ],
      [
        {
          id: 5,
          consent_type_id: 4,
          consent_version_id: 41,
          decision: "granted",
          decided_at: "2026-11-20T09:00:00+05:45",
        },
      ],
    );

    expect(rows.map((row) => row.slug)).toEqual([
      "farm_records",
      "ai_processing",
      "public_story",
    ]);
    expect(rows.find((row) => row.slug === "marketing")).toBeUndefined();
    expect(rows.find((row) => row.slug === "ai_processing")?.decidedAt).toBe(
      "2026-11-20T09:00:00+05:45",
    );
    expect(rows.find((row) => row.slug === "public_story")?.versionId).toBeNull();
  });
});
