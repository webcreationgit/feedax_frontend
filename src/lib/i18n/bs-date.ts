import type { Locale } from "@/lib/i18n/config";

export type DateCalendarMode = "ad" | "bs" | "both";

export interface BsDateParts {
  year: number;
  month: number; // 1..12
  day: number; // 1..32
}

/**
 * Standard Nepal Bikram Sambat month lengths for 2075–2086 BS (2018–2030 AD).
 * Anchor: 2075-01-01 BS = 2018-04-14 AD (UTC).
 */
const BS_MONTH_DAYS: Record<number, readonly number[]> = {
  2075: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  2076: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 30],
  2077: [31, 32, 31, 32, 31, 30, 30, 30, 29, 30, 29, 31],
  2078: [31, 31, 31, 32, 31, 31, 30, 29, 30, 29, 30, 30],
  2079: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  2080: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 30],
  2081: [31, 32, 31, 32, 31, 30, 30, 30, 29, 30, 29, 31],
  2082: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  2083: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  2084: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 30],
  2085: [31, 32, 31, 32, 31, 30, 30, 30, 29, 30, 29, 31],
  2086: [31, 31, 31, 32, 31, 31, 30, 29, 30, 29, 30, 30],
};

const ANCHOR_BS_YEAR = 2075;
const ANCHOR_AD_MS = Date.UTC(2018, 3, 14);
const MS_PER_DAY = 86_400_000;

const BS_MONTHS_EN = [
  "Baisakh",
  "Jestha",
  "Ashadh",
  "Shrawan",
  "Bhadra",
  "Ashwin",
  "Kartik",
  "Mangsir",
  "Poush",
  "Magh",
  "Falgun",
  "Chaitra",
] as const;

const BS_MONTHS_NE = [
  "वैशाख",
  "जेठ",
  "असार",
  "साउन",
  "भदौ",
  "असोज",
  "कात्तिक",
  "मंसिर",
  "पुस",
  "माघ",
  "फागुन",
  "चैत",
] as const;

const NEPALI_DIGITS = ["०", "१", "२", "३", "४", "५", "६", "७", "८", "९"] as const;

export function toNepaliDigits(value: string | number): string {
  return String(value).replace(/\d/g, (d) => NEPALI_DIGITS[Number(d)] ?? d);
}

/**
 * Converts a YYYY-MM-DD Gregorian (AD) date string to Bikram Sambat (BS) when
 * within the 2075–2086 BS table range, returning null otherwise.
 */
export function convertAdToBs(adDate: string): BsDateParts | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(adDate.trim());
  if (!match) return null;

  const targetMs = Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  let remainingDays = Math.floor((targetMs - ANCHOR_AD_MS) / MS_PER_DAY);
  if (remainingDays < 0) return null;

  for (let bsYear = ANCHOR_BS_YEAR; bsYear <= 2086; bsYear++) {
    const months = BS_MONTH_DAYS[bsYear];
    if (!months) break;

    for (let monthIndex = 0; monthIndex < 12; monthIndex++) {
      const daysInMonth = months[monthIndex];
      if (remainingDays < daysInMonth) {
        return {
          year: bsYear,
          month: monthIndex + 1,
          day: remainingDays + 1,
        };
      }
      remainingDays -= daysInMonth;
    }
  }

  return null;
}

export function formatBsDate(bs: BsDateParts, locale: Locale): string {
  const monthName =
    locale === "ne"
      ? BS_MONTHS_NE[bs.month - 1]
      : BS_MONTHS_EN[bs.month - 1];

  if (locale === "ne") {
    return `${toNepaliDigits(bs.year)} ${monthName} ${toNepaliDigits(bs.day)} बि.सं.`;
  }

  return `${bs.day} ${monthName} ${bs.year} BS`;
}
