import { describe, expect, it } from "vitest";

import { loginPath, safeNextPath } from "./redirects";

describe("safeNextPath", () => {
  it("keeps same-origin paths with query strings and hashes", () => {
    expect(safeNextPath("/admin")).toBe("/admin");
    expect(safeNextPath("/admin?tab=staff")).toBe("/admin?tab=staff");
    expect(safeNextPath("/dashboard#summary")).toBe("/dashboard#summary");
    expect(safeNextPath("  /farmer  ")).toBe("/farmer");
  });

  it("rejects external, protocol-relative and malformed targets", () => {
    expect(safeNextPath("https://evil.example")).toBeNull();
    expect(safeNextPath("//evil.example")).toBeNull();
    expect(safeNextPath("/\\evil.example")).toBeNull();
    expect(safeNextPath("/%2F%2Fevil.example")).toBeNull();
    expect(safeNextPath("javascript:alert(1)")).toBeNull();
    expect(safeNextPath("admin")).toBeNull();
    expect(safeNextPath("/bad%0d%0aheader")).toBeNull();
    expect(safeNextPath(null)).toBeNull();
    expect(safeNextPath(42)).toBeNull();
  });
});

describe("loginPath", () => {
  it("encodes the return path", () => {
    const path = loginPath("/admin?tab=staff", true);

    expect(path).toContain("/login?");
    expect(path).toContain("next=%2Fadmin%3Ftab%3Dstaff");
    expect(path).toContain("expired=1");
  });

  it("returns the plain login URL without options", () => {
    expect(loginPath()).toBe("/login");
    expect(loginPath("//evil.example")).toBe("/login");
  });
});
