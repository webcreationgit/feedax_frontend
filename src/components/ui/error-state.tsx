import { AlertTriangle } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/utils/cn";

interface ErrorStateProps {
  title: string;
  description?: string;
  /** Usually a retry Button; the page owns the retry behaviour. */
  action?: ReactNode;
  className?: string;
}

export function ErrorState({ title, description, action, className }: ErrorStateProps) {
  return (
    <div
      role="alert"
      className={cn(
        "flex flex-col items-center justify-center gap-3 rounded-xl border border-danger-200 bg-danger-50 px-6 py-10 text-center",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className="grid size-11 place-items-center rounded-full bg-surface text-danger-600"
      >
        <AlertTriangle className="size-5" />
      </span>
      <div>
        <p className="text-sm font-semibold text-danger-700">{title}</p>
        {description && (
          <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-danger-700/80">
            {description}
          </p>
        )}
      </div>
      {action}
    </div>
  );
}
