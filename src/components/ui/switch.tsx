"use client";

import { useId, useState, type ReactNode } from "react";

import { cn } from "@/utils/cn";

interface SwitchProps {
  label?: ReactNode;
  description?: ReactNode;
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  disabled?: boolean;
  name?: string;
  className?: string;
}

export function Switch({
  label,
  description,
  checked,
  defaultChecked = false,
  onCheckedChange,
  disabled = false,
  name,
  className,
}: SwitchProps) {
  const id = useId();
  const isControlled = checked !== undefined;
  const [internalChecked, setInternalChecked] = useState(defaultChecked);
  const isChecked = isControlled ? checked : internalChecked;

  const toggle = () => {
    if (disabled) return;

    const next = !isChecked;

    if (!isControlled) setInternalChecked(next);
    onCheckedChange?.(next);
  };

  return (
    <div className={cn("flex items-start gap-3", className)}>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={isChecked}
        disabled={disabled}
        onClick={toggle}
        className={cn(
          "relative mt-0.5 inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600/40 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
          isChecked ? "bg-brand-600" : "bg-line-strong",
        )}
      >
        <span
          aria-hidden="true"
          className={cn(
            "size-4 rounded-full bg-surface shadow-sm transition-transform",
            isChecked ? "translate-x-[18px]" : "translate-x-0.5",
          )}
        />
      </button>
      {name && <input type="hidden" name={name} value={isChecked ? "1" : "0"} />}
      {(label || description) && (
        <label htmlFor={id} className="min-w-0 cursor-pointer text-sm">
          {label && <span className="block font-medium text-ink">{label}</span>}
          {description && (
            <span className="mt-0.5 block text-xs leading-relaxed text-muted">
              {description}
            </span>
          )}
        </label>
      )}
    </div>
  );
}
