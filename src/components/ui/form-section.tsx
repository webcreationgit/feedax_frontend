import type { ReactNode } from "react";

import { cn } from "@/utils/cn";

interface FormSectionProps {
  /** Translated group heading. */
  title: string;
  description?: string;
  children: ReactNode;
  columns?: 1 | 2;
  className?: string;
}

export function FormSection({
  title,
  description,
  children,
  columns = 2,
  className,
}: FormSectionProps) {
  return (
    <fieldset className={cn("min-w-0 border-0 p-0", className)}>
      <legend className="text-sm font-semibold text-ink">{title}</legend>
      {description && (
        <p className="mt-1 text-xs leading-relaxed text-muted">{description}</p>
      )}
      <div className={cn("mt-4 grid gap-4", columns === 2 && "sm:grid-cols-2")}>
        {children}
      </div>
    </fieldset>
  );
}
