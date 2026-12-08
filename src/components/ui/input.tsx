import type { ComponentProps } from "react";

import { cn } from "@/utils/cn";

/** Shared field classes so inputs, selects and textareas stay identical. */
export function fieldStyles({
  invalid = false,
  className,
}: {
  invalid?: boolean;
  className?: string;
} = {}) {
  return cn(
    "w-full rounded-control border bg-surface px-3 text-sm text-ink shadow-card transition-[border-color,box-shadow] placeholder:text-subtle focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:bg-canvas disabled:text-subtle disabled:shadow-none",
    invalid
      ? "border-danger-500 focus:border-danger-500 focus:ring-danger-500/20"
      : "border-line focus:border-brand-600 focus:ring-brand-600/20",
    className,
  );
}

type InputProps = ComponentProps<"input"> & { invalid?: boolean };

export function Input({ className, invalid = false, ...props }: InputProps) {
  return (
    <input
      aria-invalid={invalid || undefined}
      className={fieldStyles({ invalid, className: cn("min-h-10", className) })}
      {...props}
    />
  );
}
