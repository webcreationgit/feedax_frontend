"use client";

import { useEffect } from "react";

import { isLocale, localeStorageKey, type Locale } from "@/lib/i18n/config";
import { useTranslation } from "@/hooks/use-translation";

/**
 * Applies the authenticated user's profile language when the browser does not
 * already hold an explicit manual selection in localStorage.
 */
export function PreferredLocaleSync({ preferredLanguage }: { preferredLanguage?: string | null }) {
  const { setLocale } = useTranslation();

  useEffect(() => {
    if (!preferredLanguage || !isLocale(preferredLanguage)) return;
    const stored = window.localStorage.getItem(localeStorageKey);
    if (!stored) {
      setLocale(preferredLanguage as Locale);
    }
  }, [preferredLanguage, setLocale]);

  return null;
}
