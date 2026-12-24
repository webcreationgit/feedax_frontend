import { describe, expect, it } from "vitest";

import { isActiveRoute } from "@/components/layout/sidebar-nav";

import {
  farmerBottomNavigation,
  farmerHeaderTitleKey,
  farmerMoreNavigation,
  farmerNavigation,
  isFarmerMoreActive,
} from "./farmer-navigation";

const allHrefs = farmerNavigation.flatMap((section) =>
  section.items.flatMap((item) => [
    ...(item.href ? [item.href] : []),
    ...(item.children ?? []).flatMap((child) => (child.href ? [child.href] : [])),
  ]),
);

describe("farmer navigation", () => {
  it("links only to routes the farmer panel implements", () => {
    expect(allHrefs).toEqual([
      "/farmer",
      "/farmer/farms",
      "/farmer/animals",
      "/farmer/feed/plans",
      "/farmer/feed/records",
      "/farmer/feed/purchases",
      "/farmer/feed/orders",
      "/farmer/health",
      "/farmer/vaccination",
      "/farmer/deworming",
      "/farmer/reproduction",
      "/farmer/milk",
      "/farmer/milk-sales",
      "/farmer/finance",
      "/farmer/finance/income",
      "/farmer/finance/expenses",
      "/farmer/finance/profit-loss",
      "/farmer/appointments",
      "/farmer/reports",
      "/farmer/subscription",
      "/farmer/support",
    ]);
  });

  it("keeps the mobile bottom bar focused on Home, Animals, Finance (+ Add Record & More)", () => {
    expect(farmerBottomNavigation.map((item) => item.href)).toEqual([
      "/farmer",
      "/farmer/animals",
      "/farmer/finance",
    ]);
    expect(farmerMoreNavigation.some((item) => item.href === "/farmer/feed/records")).toBe(true);
    expect(farmerMoreNavigation.some((item) => item.href === "/farmer/milk-sales")).toBe(true);
    expect(farmerMoreNavigation.some((item) => item.href === "/farmer/health")).toBe(true);
    expect(farmerMoreNavigation.some((item) => item.href === "/farmer/feed")).toBe(false);
  });

  it("highlights More when the active route lives in the More sheet", () => {
    expect(isFarmerMoreActive("/farmer/health", isActiveRoute)).toBe(true);
    expect(isFarmerMoreActive("/farmer", isActiveRoute)).toBe(false);
  });

  it("keeps AI, notifications and settings available outside the sidebar", () => {
    expect(farmerMoreNavigation.some((item) => item.href === "/farmer/assistant")).toBe(true);
    expect(farmerMoreNavigation.some((item) => item.href === "/farmer/notifications")).toBe(true);
    expect(farmerMoreNavigation.some((item) => item.href === "/farmer/profile")).toBe(true);
    expect(farmerHeaderTitleKey("/farmer/feed/purchases")).toBe("farmer.nav.feedPurchases");
    expect(farmerHeaderTitleKey("/farmer/assistant")).toBe("farmer.nav.assistant");
    expect(farmerHeaderTitleKey("/farmer/profile")).toBe("farmer.nav.settings");
  });
});
