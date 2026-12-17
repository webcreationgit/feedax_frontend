import { Info } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/utils/cn";

export type TooltipPosition = "top" | "bottom";

interface TooltipProps {
  /** Tooltip text. Callers pass plain, helpful copy. */
  content: ReactNode;
  children: ReactNode;
  position?: TooltipPosition;
  className?: string;
}

const positionClasses: Record<TooltipPosition, string> = {
  top: "bottom-full left-1/2 mb-2 -translate-x-1/2",
  bottom: "top-full left-1/2 mt-2 -translate-x-1/2",
};

const arrowClasses: Record<TooltipPosition, string> = {
  top: "-bottom-1 left-1/2 -translate-x-1/2",
  bottom: "-top-1 left-1/2 -translate-x-1/2",
};

/**
 * Clean dark tooltip with pointer caret shown on hover or keyboard focus-visible.
 * Never stays stuck open after mouse clicks and never triggers a second native title popup.
 */
export function Tooltip({
  content,
  children,
  position = "top",
  className,
}: TooltipProps) {
  if (!content) {
    return <>{children}</>;
  }

  return (
    <span
      className={cn(
        "group/tt relative inline-flex items-center [&:has(>:focus-visible)>[role=tooltip]]:visible [&:has(>:focus-visible)>[role=tooltip]]:opacity-100",
        className,
      )}
    >
      {children}
      <span
        role="tooltip"
        className={cn(
          "pointer-events-none invisible absolute z-50 w-max max-w-[240px] whitespace-normal rounded-[6px] bg-[#262626] px-3 py-1.5 text-center text-[12px] font-normal leading-snug text-white opacity-0 shadow-[0_6px_16px_rgba(0,0,0,0.18)] transition-opacity duration-150 group-hover/tt:visible group-hover/tt:opacity-100",
          positionClasses[position],
        )}
      >
        {content}
        <span
          aria-hidden="true"
          className={cn(
            "absolute size-2 rotate-45 bg-[#262626]",
            arrowClasses[position],
          )}
        />
      </span>
    </span>
  );
}

/** Small subtle info icon with a tooltip for stats, statuses, and page titles. */
export function InfoHint({
  text,
  position = "top",
  className,
}: {
  text: string;
  position?: TooltipPosition;
  className?: string;
}) {
  return (
    <Tooltip content={text} position={position} className={className}>
      <span
        tabIndex={0}
        aria-label={text}
        className="inline-flex cursor-help items-center text-muted/80 transition-colors hover:text-brand-600 focus:outline-none focus:text-brand-600"
      >
        <Info className="size-3.5" aria-hidden="true" />
      </span>
    </Tooltip>
  );
}

/** Explains short forms and abbreviations (AI, SNF, QR, L/d, etc.) cleanly on hover. */
export function ShortTerm({
  text,
  meaning,
  position = "top",
}: {
  text: string;
  meaning: string;
  position?: TooltipPosition;
}) {
  return (
    <Tooltip content={meaning} position={position}>
      <abbr
        aria-label={`${text}: ${meaning}`}
        className="cursor-help border-b border-dotted border-gray-400 no-underline"
      >
        {text}
      </abbr>
    </Tooltip>
  );
}
