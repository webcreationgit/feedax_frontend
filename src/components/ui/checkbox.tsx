import type { ComponentProps, ReactNode } from "react";

import { cn } from "@/utils/cn";

type CheckboxProps = Omit<ComponentProps<"input">, "type"> & {
  label?: ReactNode;
  description?: ReactNode;
};

export function Checkbox({
  label,
  description,
  className,
  disabled,
  ...props
}: CheckboxProps) {
  return (
    <label
      className={cn(
        "flex cursor-pointer items-start gap-2.5 text-sm",
        disabled && "cursor-not-allowed opacity-60",
        className,
      )}
    >
      <input
        type="checkbox"
        disabled={disabled}
        className="mt-0.5 size-4 shrink-0 cursor-pointer rounded border-line-strong accent-brand-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600/40 focus-visible:ring-offset-1 disabled:cursor-not-allowed"
        {...props}
      />
      {(label || description) && (
        <span className="min-w-0">
          {label && <span className="block font-medium text-ink">{label}</span>}
          {description && (
            <span className="mt-0.5 block text-xs leading-relaxed text-muted">
              {description}
            </span>
          )}
        </span>
      )}
    </label>
  );
}

type RadioProps = Omit<ComponentProps<"input">, "type"> & {
  label?: ReactNode;
  description?: ReactNode;
};

export function Radio({ label, description, className, disabled, ...props }: RadioProps) {
  return (
    <label
      className={cn(
        "flex cursor-pointer items-start gap-2.5 text-sm",
        disabled && "cursor-not-allowed opacity-60",
        className,
      )}
    >
      <input
        type="radio"
        disabled={disabled}
        className="mt-0.5 size-4 shrink-0 cursor-pointer accent-brand-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600/40 focus-visible:ring-offset-1 disabled:cursor-not-allowed"
        {...props}
      />
      {(label || description) && (
        <span className="min-w-0">
          {label && <span className="block font-medium text-ink">{label}</span>}
          {description && (
            <span className="mt-0.5 block text-xs leading-relaxed text-muted">
              {description}
            </span>
          )}
        </span>
      )}
    </label>
  );
}
