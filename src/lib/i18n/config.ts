export const locales = ["ne", "en"] as const;

export type Locale = (typeof locales)[number];

/** Nepali is the primary language of FEEDAX – MERO KISAN. */
export const defaultLocale: Locale = "ne";

/** Local storage key used to persist the chosen language. */
export const localeStorageKey = "feedax.locale";

export const localeLabels: Record<Locale, string> = {
  ne: "नेपाली",
  en: "English",
};

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (locales as readonly string[]).includes(value);
}
