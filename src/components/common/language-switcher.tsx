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
        "inline-flex items-center overflow-hidden rounded-control border border-brand-800 bg-surface",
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
              "border-r border-brand-800 px-2.5 py-1 text-[11px] font-bold leading-5 transition-colors last:border-r-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-800/40",
              isActive
                ? "bg-brand-800 text-white"
                : "bg-surface text-brand-800 hover:bg-brand-50",
            )}
          >
            {localeLabels[item]}
          </button>
        );
      })}
    </div>
  );
}
