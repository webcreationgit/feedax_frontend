import type { ComponentProps } from "react";

import { cn } from "@/utils/cn";

interface SearchInputProps extends Omit<ComponentProps<"input">, "type"> {
  /**
   * Accessible name for the search field, shown to screen readers only.
   * Callers pass translated copy.
   */
  label: string;
  invalid?: boolean;
}

export function SearchInput({
  label,
  className,
  invalid = false,
  ...props
}: SearchInputProps) {
  return (
    <div className={cn("relative w-full sm:w-80 lg:w-96", className)}>
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-subtle"
      >
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" />
      </svg>
      <input
        type="search"
        aria-label={label}
        aria-invalid={invalid || undefined}
        className={cn(
          "h-9 w-full rounded-control border border-line bg-surface pl-9 pr-3 text-sm text-ink transition-colors placeholder:text-subtle focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/20 disabled:cursor-not-allowed disabled:bg-canvas",
          invalid && "border-danger-500 focus:border-danger-500 focus:ring-danger-500/20",
        )}
        {...props}
      />
    </div>
  );
}
