import { describe, expect, it } from "vitest";

import { isActiveRoute } from "@/components/layout/sidebar-nav";

import {
  farmerBottomNavigation,
  farmerMoreNavigation,
  farmerNavigation,
  isFarmerMoreActive,
} from "./farmer-navigation";

const items = farmerNavigation.flatMap((section) => section.items);

describe("farmer navigation", () => {
  it("links only to routes the farmer panel implements", () => {
    expect(items.filter((item) => item.href).map((item) => item.href)).toEqual([
      "/farmer",
      "/farmer/assistant",
      "/farmer/farms",
      "/farmer/animals",
      "/farmer/milk",
      "/farmer/milk-sales",
      "/farmer/finance",
      "/farmer/health",
      "/farmer/reproduction",
      "/farmer/appointments",
      "/farmer/reports",
      "/farmer/feed",
      "/farmer/feed/plans",
      "/farmer/feed/records",
      "/farmer/feed/purchases",
      "/farmer/notifications",
      "/farmer/support",
      "/farmer/subscription",
      "/farmer/profile",
    ]);
  });

  it("never links to a page marked as planned", () => {
    for (const item of items.filter((item) => item.planned)) {
      expect(item.href).toBeUndefined();
    }
  });

  it("keeps the mobile bar to four tabs plus the More sheet", () => {
    expect(farmerBottomNavigation.map((item) => item.href)).toEqual([
      "/farmer",
      "/farmer/milk",
      "/farmer/feed",
      "/farmer/animals",
    ]);
    expect(farmerMoreNavigation.some((item) => item.href === "/farmer/farms")).toBe(
      true,
    );
    expect(farmerMoreNavigation.some((item) => item.href === "/farmer/milk-sales")).toBe(
      true,
    );
    expect(farmerMoreNavigation.some((item) => item.href === "/farmer/health")).toBe(
      true,
    );
    expect(
      farmerMoreNavigation.some((item) => item.href === "/farmer/reproduction"),
    ).toBe(true);
    expect(
      farmerMoreNavigation.some((item) => item.href === "/farmer/appointments"),
    ).toBe(true);
    expect(
      farmerMoreNavigation.some((item) => item.href === "/farmer/subscription"),
    ).toBe(true);
    expect(farmerMoreNavigation.some((item) => item.href === "/farmer/reports")).toBe(
      true,
    );
    expect(farmerMoreNavigation.some((item) => item.href === "/farmer/support")).toBe(
      true,
    );
  });

  it("highlights More for routes that live only in its sheet", () => {
    expect(isFarmerMoreActive("/farmer/profile", isActiveRoute)).toBe(true);
    expect(isFarmerMoreActive("/farmer/health", isActiveRoute)).toBe(true);
    expect(isFarmerMoreActive("/farmer/milk", isActiveRoute)).toBe(false);
  });
});
