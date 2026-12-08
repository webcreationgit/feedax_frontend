"use client";

import { useTranslation } from "@/hooks/use-translation";
import { cn } from "@/utils/cn";

/**
 * Brand loading state: the FEEDAX logo framed by two counter-rotating rings.
 *
 * No visible text — the rings carry the "working" signal. The translated
 * label stays in the accessibility tree through `sr-only` inside a
 * `role="status"` region, so screen readers still announce the state.
 */
export function LogoLoader({
  className,
  compact = false,
}: {
  className?: string;
  /** Smaller variant for in-page sections that already have chrome. */
  compact?: boolean;
}) {
  const { t } = useTranslation();

  return (
    <div
      role="status"
      aria-busy="true"
      aria-live="polite"
      className={cn(
        "flex w-full items-center justify-center",
        compact ? "py-10" : "min-h-[55vh] py-16",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "relative grid shrink-0 place-items-center",
                      compact ? "size-24" : "size-36",
        )}
      >
        {/* Outer ring, clockwise. */}
        <span
          className={cn(
            "absolute inset-0 animate-spin rounded-full border-brand-100 border-t-brand-600",
            compact ? "border-2" : "border-[3px]",
          )}
        />
        {/* Inner ring, counter-clockwise and slightly faster for depth. */}
        <span
          className={cn(
            "absolute animate-spin rounded-full border-brand-100 border-b-brand-500 [animation-direction:reverse] [animation-duration:1.8s]",
            compact ? "inset-1 border-2" : "inset-2 border-[3px]",
          )}
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/logo.png"
          alt=""
          width={96}
          height={136}
          className={cn(
            "select-none rounded-md bg-white object-contain",
            compact ? "h-12" : "h-20",
          )}
        />
      </span>
      <span className="sr-only">{t("common.loading")}</span>
    </div>
  );
}
