"use client";

import { useTranslation } from "@/hooks/use-translation";

export function SiteFooter() {
  const { t } = useTranslation();

  return (
    <footer className="border-t-4 border-[#38A810] bg-[#224D89] text-white">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-4 py-8 text-xs text-white/90 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
        <p>{t("landing.footer")}</p>
        <p className="font-mono text-[#a6f4c5]">{t("app.tagline")}</p>
      </div>
    </footer>
  );
}
