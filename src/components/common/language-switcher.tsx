"use client";

import { useTranslation } from "@/hooks/use-translation";
import { locales, localeLabels } from "@/lib/i18n/config";
import { cn } from "@/utils/cn";

export function LanguageSwitcher({ className }: { className?: string }) {
  const { locale, setLocale, t } = useTranslation();

  return (
    <div
      role="group"
      aria-label={t("common.language")}
      className={cn(
        "inline-flex items-center gap-0.5 rounded-lg border border-line bg-surface p-0.5 shadow-card",
        className,
      )}
    >
      {locales.map((item) => {
        const isActive = locale === item;

        return (
          <button
            key={item}
            type="button"
            lang={item}
            onClick={() => setLocale(item)}
            aria-pressed={isActive}
            className={cn(
              "rounded-md px-2 py-1 text-[11px] font-semibold leading-5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600/40",
              isActive
                ? "bg-brand-700 text-white"
                : "text-muted hover:bg-canvas hover:text-ink",
            )}
          >
            {localeLabels[item]}
          </button>
        );
      })}
    </div>
  );
}
