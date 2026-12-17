import { describe, expect, it } from "vitest";

import {
  businessDate,
  lastDays,
  lastSevenDays,
  normalizeAdminDashboardDays,
} from "./period";

describe("businessDate", () => {
  it("uses the Nepal calendar date near the UTC day boundary", () => {
    expect(businessDate(new Date("2026-11-30T18:30:00.000Z"))).toBe("2026-12-01");
    expect(businessDate(new Date("2026-11-30T18:14:00.000Z"))).toBe("2026-11-30");
  });
});

describe("lastSevenDays", () => {
  it("returns an inclusive seven-day window", () => {
    expect(lastSevenDays(new Date("2026-11-30T12:00:00.000Z"))).toEqual({
      from: "2026-11-24",
      to: "2026-11-30",
    });
  });

  it("crosses a month boundary without timezone drift", () => {
    expect(lastSevenDays(new Date("2026-12-02T12:00:00.000Z"))).toEqual({
      from: "2026-11-26",
      to: "2026-12-02",
    });
  });
});

describe("lastDays", () => {
  it("returns an inclusive custom reporting window", () => {
    expect(lastDays(30, new Date("2026-11-30T12:00:00.000Z"))).toEqual({
      from: "2026-11-01",
      to: "2026-11-30",
    });
  });

  it("supports the dashboard's custom thirty-day range", () => {
    expect(normalizeAdminDashboardDays(30)).toBe(30);
    expect(normalizeAdminDashboardDays(9)).toBe(7);
  });
});
