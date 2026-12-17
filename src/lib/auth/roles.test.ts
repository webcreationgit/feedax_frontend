import { describe, expect, it } from "vitest";

import {
  canAccessArea,
  canAccessPath,
  getHomePath,
  getShellRole,
  normalizeRoles,
} from "./roles";

describe("normalizeRoles", () => {
  it("trims, deduplicates and drops invalid values", () => {
    expect(normalizeRoles([" admin ", "admin", "", null, 7, "farmer"])).toEqual([
      "admin",
      "farmer",
    ]);
    expect(normalizeRoles(undefined)).toEqual([]);
  });
});

describe("getHomePath", () => {
  it("lands each role family on its own workspace", () => {
    expect(getHomePath(["super_admin"])).toBe("/admin");
    expect(getHomePath(["data_analyst"])).toBe("/admin");
    expect(getHomePath(["field_officer"])).toBe("/staff");
    expect(getHomePath(["farmer"])).toBe("/farmer");
    expect(getHomePath([])).toBe("/");
  });

  it("prefers the administrative workspace for multi-role accounts", () => {
    expect(getHomePath(["farmer", "supervisor"])).toBe("/staff");
    expect(getHomePath(["field_officer", "admin"])).toBe("/admin");
  });
});

describe("access gates", () => {
  it("blocks farmers from staff and admin areas", () => {
    expect(canAccessArea(["farmer"], "admin")).toBe(false);
    expect(canAccessArea(["farmer"], "staff")).toBe(false);
    expect(canAccessArea(["farmer"], "farmer")).toBe(true);
  });

  it("allows operational oversight roles into the staff shell", () => {
    expect(canAccessArea(["admin"], "staff")).toBe(true);
    expect(canAccessArea(["manager"], "staff")).toBe(true);
    expect(canAccessArea(["support_staff"], "staff")).toBe(true);
  });

  it("allows only known protected paths after login", () => {
    expect(canAccessPath("/admin", ["admin"])).toBe(true);
    expect(canAccessPath("/admin/users", ["admin"])).toBe(true);
    expect(canAccessPath("/admin", ["farmer"])).toBe(false);
    expect(canAccessPath("/dashboard?tab=roles", ["farmer"])).toBe(false);
    expect(canAccessPath("/unknown", ["admin"])).toBe(false);
  });
});

describe("getShellRole", () => {
  it("maps role families to shell labels", () => {
    expect(getShellRole(["super_admin"])).toBe("admin");
    expect(getShellRole(["technical_officer"])).toBe("staff");
    expect(getShellRole(["farmer"])).toBe("farmer");
    expect(getShellRole(["custom_role"])).toBe("workspace");
  });
});
