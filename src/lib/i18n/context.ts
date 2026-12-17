"use client";

import { createContext } from "react";

import type { Locale } from "@/lib/i18n/config";
import type { TranslationKey } from "@/lib/i18n";

export interface LanguageContextValue {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: TranslationKey) => string;
}

export const LanguageContext = createContext<LanguageContextValue | null>(null);
