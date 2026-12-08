"use client";

import { useContext } from "react";

import { LanguageContext } from "@/lib/i18n/context";

/** Access the current language and the `t()` translator. */
export function useTranslation() {
  const context = useContext(LanguageContext);

  if (context === null) {
    throw new Error("useTranslation must be used inside <LanguageProvider>.");
  }

  return context;
}
