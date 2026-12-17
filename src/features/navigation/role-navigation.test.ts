import { describe, expect, it } from "vitest";

import { roleNavigation, visibleRoleNavigation } from "./role-navigation";

const hrefsFor = (role: keyof typeof roleNavigation): string[] =>
  roleNavigation[role].map((item) => item.href);

describe("role navigation", () => {
  it("links every role shell to its own overview", () => {
    expect(hrefsFor("admin")).toContain("/admin");
    expect(hrefsFor("staff")).toContain("/staff");
    expect(hrefsFor("farmer")).toContain("/farmer");
  });

  it("keeps the workspace preview complete", () => {
    expect(hrefsFor("workspace")).toEqual(["/admin", "/staff", "/farmer"]);
  });

  it("does not expose admin or staff pages to farmers", () => {
    expect(hrefsFor("farmer")).not.toContain("/admin");
    expect(hrefsFor("farmer")).not.toContain("/staff");
  });

  it("gates every staff destination except the overview by permission", () => {
    const gated = roleNavigation.staff.filter((item) => item.permission);

    expect(gated.map((item) => item.href).sort()).toEqual([
      "/staff/farmers",
      "/staff/feed",
      "/staff/followups",
      "/staff/milk",
      "/staff/visits",
    ]);
    expect(roleNavigation.staff.find((item) => item.href === "/staff")?.permission).toBeUndefined();
  });

  it("shows a staff member only the destinations their permissions allow", () => {
    const limited = visibleRoleNavigation("staff", ["support_staff"], [
      "farmer.view",
      "followup.view",
    ]).map((item) => item.href);

    expect(limited).toEqual(["/staff", "/staff/farmers", "/staff/followups"]);
    expect(limited).not.toContain("/staff/milk");
  });

  it("keeps every staff link for a role that holds all of them", () => {
    const full = visibleRoleNavigation("staff", ["supervisor"], [
      "farmer.view",
      "visit.view",
      "followup.view",
      "milk.view",
      "feed.view",
    ]).map((item) => item.href);

    expect(full).toEqual(roleNavigation.staff.map((item) => item.href));
  });

  it("gives super administrators the full staff navigation without a permission list", () => {
    expect(visibleRoleNavigation("staff", ["super_admin"], []).length).toBe(
      roleNavigation.staff.length,
    );
  });

  it("does not expose other role workspaces to staff or admins", () => {
    expect(hrefsFor("staff")).not.toContain("/admin");
    expect(hrefsFor("staff")).not.toContain("/farmer");
    expect(hrefsFor("admin")).not.toContain("/staff");
    expect(hrefsFor("admin")).not.toContain("/farmer");
  });
});
