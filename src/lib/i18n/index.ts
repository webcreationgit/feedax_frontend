import type { Locale } from "@/lib/i18n/config";
import { en } from "@/lib/i18n/dictionaries/en";
import { ne } from "@/lib/i18n/dictionaries/ne";

/** The Nepali dictionary defines the authoritative set of translation keys. */
export type Dictionary = { [K in keyof typeof ne]: string };

export type TranslationKey = keyof Dictionary;

export const dictionaries: Record<Locale, Dictionary> = { ne, en };

export const getDictionary = (locale: Locale): Dictionary => dictionaries[locale];
