const dateFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Kathmandu",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** Reporting ranges offered by the admin dashboard filter. */
export const adminDashboardDayOptions = [7, 30] as const;

export type AdminDashboardDays = (typeof adminDashboardDayOptions)[number];

/** Any query value maps to one of the supported dashboard ranges. */
export function normalizeAdminDashboardDays(value: number): AdminDashboardDays {
  return value === 30 ? 30 : 7;
}

/** Calendar date in Nepal, returned as YYYY-MM-DD without timezone drift. */
export function businessDate(date: Date): string {
  const parts = dateFormatter.formatToParts(date);
  const value = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? "";

  return `${value("year")}-${value("month")}-${value("day")}`;
}

/** Inclusive calendar window ending today in Nepal, clamped to a sane report range. */
export function lastDays(
  days: number,
  now: Date = new Date(),
): { from: string; to: string } {
  const windowDays = Number.isInteger(days) ? Math.min(Math.max(days, 1), 90) : 7;

  return {
    from: businessDate(new Date(now.getTime() - (windowDays - 1) * 24 * 60 * 60 * 1_000)),
    to: businessDate(now),
  };
}

/** Inclusive seven-day window ending today in Nepal. */
export function lastSevenDays(now: Date = new Date()): { from: string; to: string } {
  return lastDays(7, now);
}
