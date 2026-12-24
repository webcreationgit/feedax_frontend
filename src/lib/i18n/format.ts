import {
  convertAdToBs,
  formatBsDate,
  toNepaliDigits,
  type DateCalendarMode,
} from "@/lib/i18n/bs-date";
import type { Locale } from "@/lib/i18n/config";

const AD_MONTHS_NE = [
  "जनवरी",
  "फेब्रुअरी",
  "मार्च",
  "अप्रिल",
  "मे",
  "जुन",
  "जुलाई",
  "अगस्ट",
  "सेप्टेम्बर",
  "अक्टोबर",
  "नोभेम्बर",
  "डिसेम्बर",
] as const;

/** Business dates are stored as YYYY-MM-DD and must not shift by timezone. */
const businessDatePattern = /^(\d{4})-(\d{2})-(\d{2})$/;

export function formatNumber(
  value: number,
  locale: Locale,
  options?: Intl.NumberFormatOptions,
): string {
  const formatted = new Intl.NumberFormat("en-GB", options).format(value);
  return locale === "ne" ? toNepaliDigits(formatted) : formatted;
}

/**
 * Format currency amounts cleanly for Nepali and English users without decimal clutter
 * unless decimals are present. Supports NPR (default) and INR (for Indian accounts).
 */
export function formatCurrency(
  value: number,
  locale: Locale,
  currencyCode = "NPR",
): string {
  const formatted = formatNumber(value, locale, {
    minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
    maximumFractionDigits: 2,
  });

  const code = currencyCode.trim().toUpperCase() || "NPR";
  if (code === "INR") {
    return locale === "ne" ? `भा.रु. ${formatted}` : `INR ${formatted}`;
  }
  if (code !== "NPR") {
    return `${code} ${formatted}`;
  }

  return locale === "ne" ? `रु. ${formatted}` : `NPR ${formatted}`;
}

/**
 * Formats an ISO timestamp for display. The caller decides the locale; the
 * stored value is never changed and Bikram Sambat conversion is not performed.
 */
export function formatDateTime(
  value: string | Date,
  locale: Locale,
  options: Intl.DateTimeFormatOptions = {
    dateStyle: "medium",
    timeStyle: "short",
  },
): string {
  const date = value instanceof Date ? value : new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  if (locale !== "ne") {
    return new Intl.DateTimeFormat("en-GB", options).format(date);
  }

  const day = toNepaliDigits(date.getDate());
  const month = AD_MONTHS_NE[date.getMonth()] ?? "";
  const year = toNepaliDigits(date.getFullYear());
  const datePart = `${day} ${month} ${year}`;
  if (!options.timeStyle && !options.hour && !options.minute) {
    return datePart;
  }

  const hours = date.getHours();
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return `${datePart}, ${toNepaliDigits(hours)}:${toNepaliDigits(minutes)}`;
}

/**
 * Formats a YYYY-MM-DD business date without timezone drift. Non-date values
 * fall back to timestamp formatting. Bikram Sambat display is a later
 * application-layer decision, not a presentational guess.
 */
export function formatBusinessDate(
  value: string | Date,
  locale: Locale,
  options: Intl.DateTimeFormatOptions = { dateStyle: "medium" },
): string {
  if (value instanceof Date) {
    return formatDateTime(value, locale, options);
  }

  const match = businessDatePattern.exec(value);

  if (!match) {
    return formatDateTime(value, locale, options);
  }

  const [, year, month, day] = match;
  if (locale === "ne") {
    const monthName = AD_MONTHS_NE[Number(month) - 1] ?? month;
    return `${toNepaliDigits(year)} ${monthName} ${toNepaliDigits(Number(day))}`;
  }

  const date = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));

  return new Intl.DateTimeFormat("en-GB", {
    ...options,
    timeZone: "UTC",
  }).format(date);
}

/** Formats a YYYY-MM business month without timezone drift. */
export function formatBusinessMonth(value: string, locale: Locale): string {
  const match = /^(\d{4})-(\d{2})$/.exec(value);
  if (!match) return value;

  const [, year, month] = match;
  if (locale === "ne") {
    const monthName = AD_MONTHS_NE[Number(month) - 1] ?? month;
    return `${toNepaliDigits(year)} ${monthName}`;
  }

  const date = new Date(Date.UTC(Number(year), Number(month) - 1, 1));
  return new Intl.DateTimeFormat("en-GB", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

/** Rewrites YYYY-MM-DD dates inside notification and activity text. */
export function formatEmbeddedBusinessDates(value: string, locale: Locale): string {
  return value.replace(/\b(\d{4}-\d{2}-\d{2})\b/g, (iso) => formatBusinessDate(iso, locale));
}

export function formatDateByCalendar(
  value: string | Date,
  locale: Locale,
  mode: DateCalendarMode = "ad",
  options: Intl.DateTimeFormatOptions = { dateStyle: "medium" },
): string {
  const adFormatted = formatBusinessDate(value, locale, options);
  if (mode === "ad") return adFormatted;

  const iso =
    value instanceof Date
      ? value.toISOString().slice(0, 10)
      : value.slice(0, 10);
  const bs = convertAdToBs(iso);
  if (!bs) return adFormatted;

  const bsFormatted = formatBsDate(bs, locale);
  if (mode === "bs") return bsFormatted;

  return `${bsFormatted} (${adFormatted})`;
}
