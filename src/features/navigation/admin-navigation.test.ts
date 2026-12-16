import { describe, expect, it } from "vitest";

import {
  adminNavigation,
  findAdminNavigationItem,
  visibleAdminNavigation,
} from "./admin-navigation";

const implementedHrefs = adminNavigation
  .flatMap((section) => section.items.map((item) => item.href))
  .filter((href): href is string => Boolean(href));

describe("admin navigation", () => {
  it("links all finished admin pages and never a workspace dashboard", () => {
    expect(implementedHrefs).toEqual([
      "/admin",
      "/admin/farmers",
      "/admin/farmer-verifications",
      "/admin/farms",
      "/admin/staff",
      "/admin/animals",
      "/admin/animals/health",
      "/admin/animals/reproduction",
      "/admin/qr-scan",
      "/admin/veterinarians",
      "/admin/appointments",
      "/admin/feed",
      "/admin/feed/catalog",
      "/admin/milk",
      "/admin/milk-sales",
      "/admin/subscriptions",
      "/admin/visits",
      "/admin/followups",
      "/admin/loyalty",
      "/admin/support",
      "/admin/notifications",
      "/admin/settings/sms",
      "/admin/sms-reports",
      "/admin/reports",
      "/admin/analytics",
      "/admin/data-quality",
      "/admin/pdf-reports",
      "/admin/ai",
      "/admin/ai/conversations",
      "/admin/ai/knowledge",
      "/admin/ai/escalations",
      "/admin/ai/usage",
      "/admin/ai/limits",
      "/admin/ai/settings",
      "/admin/users",
      "/admin/roles",
      "/admin/privacy",
      "/admin/activity-log",
      "/admin/settings",
      "/admin/settings/countries",
      "/admin/settings/shed-environments",
    ]);
    expect(implementedHrefs).not.toContain("/dashboard");
    expect(implementedHrefs).not.toContain("/admin/permissions");
    expect(implementedHrefs).not.toContain("/admin/access-control");
  });

  it("ensures every active destination has an href", () => {
    const items = adminNavigation.flatMap((section) => section.items);

    for (const item of items) {
      if (item.planned) {
        expect(item.href).toBeUndefined();
      } else {
        expect(item.href).toBeDefined();
      }
    }
  });

  it("removes pages the account cannot read", () => {
    const sections = visibleAdminNavigation(
      ["manager"],
      ["farmer.view", "farm.view", "data.quality.view"],
    );
    const hrefs = sections
      .flatMap((section) => section.items.map((item) => item.href))
      .filter((href): href is string => Boolean(href));

    expect(hrefs).toEqual([
      "/admin",
      "/admin/farmers",
      "/admin/farms",
      "/admin/notifications",
      "/admin/data-quality",
    ]);
    expect(hrefs).not.toContain("/admin/users");
    expect(hrefs).not.toContain("/admin/staff");
  });

  it("keeps the full workspace for a super administrator", () => {
    const sections = visibleAdminNavigation(["super_admin"], []);
    const hrefs = sections
      .flatMap((section) => section.items.map((item) => item.href))
      .filter((href): href is string => Boolean(href));

    expect(hrefs).toEqual(implementedHrefs);
  });

  it("exposes settings to admins with user.manage permission", () => {
    const sections = visibleAdminNavigation(["admin"], ["user.view", "user.manage"]);
    const hrefs = sections
      .flatMap((section) => section.items.map((item) => item.href))
      .filter((href): href is string => Boolean(href));

    expect(hrefs).toContain("/admin/settings");
    expect(hrefs).not.toContain("/admin/permissions");
    expect(hrefs).not.toContain("/admin/access-control");
  });

  it("resolves breadcrumbs using longest matching navigation destination", () => {
    expect(findAdminNavigationItem("/admin")?.item.href).toBe("/admin");
    expect(findAdminNavigationItem("/admin/farmers/FMR-1")?.item.href).toBe(
      "/admin/farmers",
    );
    expect(findAdminNavigationItem("/admin/animals/health")?.item.href).toBe(
      "/admin/animals/health",
    );
  });
});
