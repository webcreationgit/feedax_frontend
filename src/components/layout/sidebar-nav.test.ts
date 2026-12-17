import { describe, expect, it } from "vitest";

import { isActiveRoute } from "./sidebar-nav";

describe("sidebar active route", () => {
  it("keeps an overview link exact so nested pages do not mark it active", () => {
    expect(isActiveRoute("/admin", "/admin")).toBe(true);
    expect(isActiveRoute("/admin/farmers", "/admin")).toBe(false);
  });

  it("keeps deeper links active on their child routes", () => {
    expect(isActiveRoute("/admin/farmers", "/admin/farmers")).toBe(true);
    expect(isActiveRoute("/admin/farmers/FMR-2026-000001", "/admin/farmers")).toBe(true);
    expect(isActiveRoute("/admin/farms", "/admin/farmers")).toBe(false);
  });
});
