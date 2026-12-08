import type { ReactNode } from "react";

import { cn } from "@/utils/cn";

interface FormFieldProps {
  /** Translated field label. */
  label: string;
  /** Must match the control's id so the label is associated. */
  htmlFor?: string;
  required?: boolean;
  /** Short translated guidance shown under the label. */
  hint?: string;
  /** Translated validation error. Controls should also set aria-invalid. */
  error?: string;
  children: ReactNode;
  className?: string;
}

export function FormField({
  label,
  htmlFor,
  required = false,
  hint,
  error,
  children,
  className,
}: FormFieldProps) {
  const hintId = htmlFor ? `${htmlFor}-hint` : undefined;
  const errorId = htmlFor ? `${htmlFor}-error` : undefined;

  return (
    <div className={cn("min-w-0", className)}>
      <label
        htmlFor={htmlFor}
        className="mb-1.5 flex flex-wrap items-center gap-x-1 text-sm font-medium text-ink"
      >
        {label}
        {required && (
          <span aria-hidden="true" className="text-danger-600">
            *
          </span>
        )}
      </label>
      {hint && (
        <p id={hintId} className="mb-1.5 text-xs leading-relaxed text-muted">
          {hint}
        </p>
      )}
      {children}
      {error && (
        <p
          id={errorId}
          role="alert"
          className="mt-1.5 text-xs font-medium text-danger-700"
        >
          {error}
        </p>
      )}
    </div>
  );
}
