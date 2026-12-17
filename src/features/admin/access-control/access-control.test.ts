import { describe, expect, it } from "vitest";

import { CANONICAL_ROLES, PERMISSION_MODULES, SYSTEM_PERMISSIONS } from "./catalog";

describe("Access Control & Role Catalog", () => {
  it("defines the canonical 9 platform roles from DATABASE.md §3.1", () => {
    const roleNames = CANONICAL_ROLES.map((r) => r.name);
    expect(roleNames).toEqual([
      "super_admin",
      "admin",
      "manager",
      "supervisor",
      "field_officer",
      "technical_officer",
      "support_staff",
      "data_analyst",
      "farmer",
    ]);
  });

  it("super_admin holds all system permissions", () => {
    const superAdmin = CANONICAL_ROLES.find((r) => r.name === "super_admin");
    expect(superAdmin).toBeDefined();
    expect(superAdmin?.permissions.length).toBe(SYSTEM_PERMISSIONS.length);
  });

  it("farmer role has no backend administrative permissions", () => {
    const farmer = CANONICAL_ROLES.find((r) => r.name === "farmer");
    expect(farmer).toBeDefined();
    expect(farmer?.permissions).toEqual([]);
  });

  it("all permissions belong to an approved functional module", () => {
    for (const perm of SYSTEM_PERMISSIONS) {
      expect(PERMISSION_MODULES).toContain(perm.module);
      expect(perm.guard).toBe("web");
      expect(perm.name).toMatch(/^[a-z_]+(\.[a-z_]+)+$/);
    }
  });

  it("identifies protected system roles that cannot be deleted arbitrarily", () => {
    const systemRoles = CANONICAL_ROLES.filter((r) => r.isSystem);
    expect(systemRoles.length).toBe(9);
  });
});
