"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";

import {
  defaultLocale,
  isLocale,
  localeStorageKey,
  type Locale,
} from "@/lib/i18n/config";
import { LanguageContext } from "@/lib/i18n/context";
import { dictionaries, type TranslationKey } from "@/lib/i18n";

const localeChangeEvent = "feedax:locale-change";

const subscribe = (onStoreChange: () => void) => {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener(localeChangeEvent, onStoreChange);

  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener(localeChangeEvent, onStoreChange);
  };
};

const getSnapshot = (): Locale => {
  const stored = window.localStorage.getItem(localeStorageKey);

  return isLocale(stored) ? stored : defaultLocale;
};

const getServerSnapshot = (): Locale => defaultLocale;

/**
 * Holds the active language for the whole app.
 *
 * The choice is persisted in localStorage and shared across tabs. It is read
 * through `useSyncExternalStore`, so the server renders the default locale and
 * the stored preference is applied right after hydration without a mismatch.
 */
export function LanguageProvider({ children }: { children: ReactNode }) {
  const locale = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const setLocale = useCallback((next: Locale) => {
    window.localStorage.setItem(localeStorageKey, next);
    window.dispatchEvent(new Event(localeChangeEvent));
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const t = useCallback(
    (key: TranslationKey) =>
      dictionaries[locale][key] ?? dictionaries[defaultLocale][key],
    [locale],
  );

  const value = useMemo(() => ({ locale, setLocale, t }), [locale, setLocale, t]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}
