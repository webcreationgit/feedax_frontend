"use client";

import { Check, ChevronDown } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";

import { useTranslation } from "@/hooks/use-translation";
import { locales, localeLabels, type Locale } from "@/lib/i18n/config";
import { cn } from "@/utils/cn";

function LocaleFlag({ locale }: { locale: Locale }) {
  const clipId = useId();

  if (locale === "ne") {
    return (
      <svg viewBox="0 0 24 28" className="h-4 w-3.5 shrink-0" aria-hidden="true">
        <path
          fill="#003893"
          d="M1.2 1.2h12.8L7.6 11.4h13.2L1.2 26.4V1.2Z"
        />
        <path
          fill="#DC143C"
          d="M3.4 3.6h7.4L6.2 11.2h8.2L3.4 23.6V3.6Z"
        />
        <circle cx="7.2" cy="7.8" r="2" fill="#fff" />
        <circle cx="7.4" cy="8.2" r="1.45" fill="#DC143C" />
        <path fill="#fff" d="m5.4 15.4 1.8 2.6 1.9-2.6-.8 3.2H6.2Z" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 60 30" className="h-3.5 w-5 shrink-0 rounded-[2px]" aria-hidden="true">
      <clipPath id={clipId}>
        <rect width="60" height="30" rx="1.5" />
      </clipPath>
      <g clipPath={`url(#${clipId})`}>
        <rect width="60" height="30" fill="#012169" />
        <path d="M0 0 60 30M60 0 0 30" stroke="#fff" strokeWidth="6" />
        <path d="M0 0 60 30M60 0 0 30" stroke="#C8102E" strokeWidth="3.2" />
        <path d="M30 0v30M0 15h60" stroke="#fff" strokeWidth="10" />
        <path d="M30 0v30M0 15h60" stroke="#C8102E" strokeWidth="6" />
      </g>
    </svg>
  );
}

interface LanguageSwitcherProps {
  className?: string;
  /** Inline rows stay visible inside sheets that clip a floating menu. */
  layout?: "dropdown" | "inline";
}

export function LanguageSwitcher({
  className,
  layout = "dropdown",
}: LanguageSwitcherProps) {
  const { locale, setLocale, t } = useTranslation();
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (!wrapperRef.current?.contains(event.target as Node)) setOpen(false);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const options = locales.map((item) => {
    const selected = locale === item;

    return (
      <button
        key={item}
        type="button"
        role={layout === "inline" ? "radio" : "menuitemradio"}
        lang={item}
        aria-checked={selected}
        onClick={() => {
          setLocale(item);
          setOpen(false);
          triggerRef.current?.focus();
        }}
        className={cn(
          "flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm font-medium transition-colors focus-visible:outline-none focus-visible:bg-canvas",
          selected ? "bg-brand-50 text-brand-800" : "text-ink hover:bg-canvas",
        )}
      >
        <LocaleFlag locale={item} />
        <span className="min-w-0 flex-1 truncate">{localeLabels[item]}</span>
        {selected ? <Check className="size-3.5 shrink-0" aria-hidden="true" /> : null}
      </button>
    );
  });

  if (layout === "inline") {
    return (
      <div
        role="radiogroup"
        aria-label={t("common.language")}
        className={cn("grid gap-1", className)}
      >
        {options}
      </div>
    );
  }

  return (
    <div ref={wrapperRef} className={cn("relative inline-flex", className)}>
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={`${t("common.language")}: ${localeLabels[locale]}`}
        onClick={() => setOpen((current) => !current)}
        className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line bg-surface px-2.5 text-xs font-semibold text-ink shadow-xs transition-colors hover:bg-canvas focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600/40"
      >
        <LocaleFlag locale={locale} />
        <span className="hidden sm:inline">{localeLabels[locale]}</span>
        <ChevronDown
          aria-hidden="true"
          className={cn("size-3.5 text-muted transition-transform", open && "rotate-180")}
        />
      </button>

      {open ? (
        <div
          id={menuId}
          role="menu"
          aria-label={t("common.language")}
          className={cn(
            "absolute right-0 top-full z-50 mt-2 w-40 rounded-xl border border-line bg-surface p-1 shadow-elevated",
          )}
        >
          {options}
        </div>
      ) : null}
    </div>
  );
}
