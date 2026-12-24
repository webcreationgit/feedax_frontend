import { describe, expect, it } from "vitest";

import { isActiveRoute, isBestActiveRoute } from "./sidebar-nav";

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

  it("highlights only the most specific sibling feed route", () => {
    const hrefs = ["/admin/feed", "/admin/feed/overview", "/admin/feed/catalog", "/admin/feed/plans"];
    expect(isBestActiveRoute("/admin/feed/overview", "/admin/feed", hrefs)).toBe(false);
    expect(isBestActiveRoute("/admin/feed/overview", "/admin/feed/overview", hrefs)).toBe(true);
    expect(isBestActiveRoute("/admin/feed/create", "/admin/feed", hrefs)).toBe(true);
  });

  it("treats farmer feeding-record create as the records list", () => {
    const hrefs = ["/farmer/feed", "/farmer/feed/plans", "/farmer/feed/records", "/farmer/feed/purchases", "/farmer/feed/orders"];
    expect(isBestActiveRoute("/farmer/feed/create", "/farmer/feed", hrefs)).toBe(false);
    expect(isBestActiveRoute("/farmer/feed/create", "/farmer/feed/records", hrefs)).toBe(true);
  });
});
