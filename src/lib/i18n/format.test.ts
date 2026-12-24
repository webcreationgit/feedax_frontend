import { describe, expect, it } from "vitest";

import {
  formatBusinessDate,
  formatBusinessMonth,
  formatCurrency,
  formatDateByCalendar,
  formatDateTime,
  formatNumber,
} from "@/lib/i18n/format";

describe("formatNumber", () => {
  it("uses the English grouping format", () => {
    expect(formatNumber(1250, "en")).toBe("1,250");
  });

  it("applies formatting options", () => {
    expect(formatNumber(1250.6, "en", { maximumFractionDigits: 0 })).toBe("1,251");
  });
});

describe("formatDateTime", () => {
  it("formats an ISO timestamp", () => {
    const result = formatDateTime("2026-11-30T05:45:00Z", "en");

    expect(result).toContain("2026");
    expect(result).toContain("30");
  });

  it("returns an empty string for an invalid value", () => {
    expect(formatDateTime("not-a-date", "en")).toBe("");
  });
});

describe("formatBusinessDate", () => {
  it("keeps the stored calendar day regardless of timezone", () => {
    const result = formatBusinessDate("2026-11-30", "en", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });

    expect(result).toContain("30");
    expect(result).toContain("11");
    expect(result).toContain("2026");
  });

  it("formats a YYYY-MM business month", () => {
    expect(formatBusinessMonth("2026-12", "en")).toContain("2026");
    expect(formatBusinessMonth("2026-12", "ne")).toContain("डिसेम्बर");
  });
});

describe("BS dates and NPR currency", () => {
  it("converts AD dates to accurate Bikram Sambat display", () => {
    const bsOnly = formatDateByCalendar("2026-04-14", "en", "bs");
    expect(bsOnly).toBe("1 Baisakh 2083 BS");

    const both = formatDateByCalendar("2026-04-14", "ne", "both");
    expect(both).toContain("२०८३ वैशाख १ बि.सं.");
  });

  it("formats NPR currency for English and Nepali locales", () => {
    expect(formatCurrency(1500, "en")).toBe("NPR 1,500");
    expect(formatCurrency(1500, "ne")).toContain("रु.");
  });
});
