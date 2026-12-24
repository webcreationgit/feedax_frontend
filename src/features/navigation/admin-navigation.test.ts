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
      "/admin/animals",
      "/admin/animals/health",
      "/admin/animals/reproduction",
      "/admin/qr-scan",
      "/admin/feed/overview",
      "/admin/feed/catalog",
      "/admin/feed/plans",
      "/admin/feed",
      "/admin/feed/purchases",
      "/admin/feed/orders",
      "/admin/milk",
      "/admin/milk-sales",
      "/admin/finance",
      "/admin/staff",
      "/admin/veterinarians",
      "/admin/appointments",
      "/admin/visits",
      "/admin/followups",
      "/admin/support",
      "/admin/subscriptions/plans",
      "/admin/subscriptions/farmers",
      "/admin/subscriptions/payments",
      "/admin/ai",
      "/admin/ai/usage",
      "/admin/ai/knowledge",
      "/admin/ai/settings",
      "/admin/ai/conversations",
      "/admin/ai/escalations",
      "/admin/ai/limits",
      "/admin/notifications/broadcast",
      "/admin/notifications/sms-logs",
      "/admin/notifications/in-app-logs",
      "/admin/notifications/email-logs",
      "/admin/reports",
      "/admin/analytics",
      "/admin/settings",
      "/admin/settings/countries",
      "/admin/settings/shed-environments",
      "/admin/settings/feed",
      "/admin/settings/payments",
      "/admin/settings/notifications",
      "/admin/users",
      "/admin/roles",
      "/admin/privacy",
      "/admin/activity-log",
      "/admin/data-quality",
      "/admin/website",
      "/admin/website/cards",
    ]);
    expect(implementedHrefs).not.toContain("/dashboard");
    expect(implementedHrefs).not.toContain("/admin/permissions");
    expect(implementedHrefs).not.toContain("/admin/access-control");
    expect(implementedHrefs).not.toContain("/admin/settings/sms");
    expect(implementedHrefs).not.toContain("/admin/sms-reports");
    expect(implementedHrefs).not.toContain("/admin/loyalty");
  });

  it("keeps the Notifications group to the exact four required items", () => {
    const notificationsGroup = adminNavigation.find(
      (section) => section.titleKey === "admin.nav.notificationsGroup",
    );
    expect(notificationsGroup?.items.map((item) => item.href)).toEqual([
      "/admin/notifications/broadcast",
      "/admin/notifications/sms-logs",
      "/admin/notifications/in-app-logs",
      "/admin/notifications/email-logs",
    ]);

    const settingsGroup = adminNavigation.find(
      (section) => section.titleKey === "admin.nav.settingsGroup",
    );
    expect(settingsGroup?.items.map((item) => item.href)).toContain(
      "/admin/settings/notifications",
    );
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
      "/admin/notifications/in-app-logs",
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
