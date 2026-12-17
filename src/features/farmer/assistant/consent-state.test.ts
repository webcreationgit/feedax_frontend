import { describe, expect, it } from "vitest";

import { AI_CONSENT_SLUG, readAiConsentState } from "./consent-state";

const TYPE = {
  id: 4,
  slug: AI_CONSENT_SLUG,
  is_active: true,
  latest_version: { id: 7 },
};

describe("readAiConsentState", () => {
  it("reports not-allowed when the consent type does not exist", () => {
    const state = readAiConsentState(
      [{ id: 1, slug: "farm_records", is_active: true, latest_version: { id: 2 } }],
      [],
      "FDX-F-0001",
    );

    expect(state.allowed).toBe(false);
    // Nothing can be granted while the type is missing.
    expect(state.canGrant).toBe(false);
  });

  it("offers the button when nothing has been decided yet", () => {
    const state = readAiConsentState([TYPE], [], "FDX-F-0001");

    expect(state).toMatchObject({
      allowed: false,
      canGrant: true,
      typeId: 4,
      versionId: 7,
      farmerCode: "FDX-F-0001",
    });
  });

  it("counts a grant on the version currently in effect", () => {
    const state = readAiConsentState(
      [TYPE],
      [{ id: 9, consent_type_id: 4, consent_version_id: 7, decision: "granted" }],
      "FDX-F-0001",
    );

    expect(state.allowed).toBe(true);
  });

  it("asks again after a version bump", () => {
    const state = readAiConsentState(
      [TYPE],
      [{ id: 9, consent_type_id: 4, consent_version_id: 3, decision: "granted" }],
      "FDX-F-0001",
    );

    expect(state.allowed).toBe(false);
    expect(state.canGrant).toBe(true);
  });

  it("uses the newest decision, so a later withdrawal wins", () => {
    const state = readAiConsentState(
      [TYPE],
      [
        { id: 9, consent_type_id: 4, consent_version_id: 7, decision: "granted" },
        { id: 11, consent_type_id: 4, consent_version_id: 7, decision: "withdrawn" },
      ],
      "FDX-F-0001",
    );

    expect(state.allowed).toBe(false);
  });

  it("ignores consents belonging to other types", () => {
    const state = readAiConsentState(
      [TYPE],
      [{ id: 9, consent_type_id: 1, consent_version_id: 2, decision: "granted" }],
      "FDX-F-0001",
    );

    expect(state.allowed).toBe(false);
  });

  it("ignores an inactive or versionless type", () => {
    expect(
      readAiConsentState([{ ...TYPE, is_active: false }], [], "FDX-F-0001").canGrant,
    ).toBe(false);

    expect(
      readAiConsentState(
        [{ id: 4, slug: AI_CONSENT_SLUG, is_active: true, latest_version: null }],
        [],
        "FDX-F-0001",
      ).allowed,
    ).toBe(false);
  });
});
