import { describe, expect, it } from "vitest";

import { hasPermission } from "./permissions";

describe("hasPermission", () => {
  it("grants a permission the session actually holds", () => {
    expect(hasPermission(["field_officer"], ["farmer.view", "milk.view"], "milk.view")).toBe(
      true,
    );
  });

  it("denies a permission the session does not hold", () => {
    // A support officer can read follow-ups but may not manage them.
    expect(
      hasPermission(["support_staff"], ["followup.view"], "followup.manage"),
    ).toBe(false);
  });

  it("always grants super administrators, even without an expanded list", () => {
    expect(hasPermission(["super_admin"], [], "feed.create")).toBe(true);
  });

  it("accepts a list and needs only one match", () => {
    expect(
      hasPermission(["support_staff"], ["support.view"], [
        "role.manage",
        "support.view",
      ]),
    ).toBe(true);
    expect(
      hasPermission(["support_staff"], ["support.view"], ["role.manage", "user.manage"]),
    ).toBe(false);
  });

  it("denies everything to a role with no permissions", () => {
    expect(hasPermission(["farmer"], [], "milk.view")).toBe(false);
  });
});
