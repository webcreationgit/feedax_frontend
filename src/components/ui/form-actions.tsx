import type { ReactNode } from "react";

import { cn } from "@/utils/cn";

interface FormActionsProps {
  children: ReactNode;
  /** Keeps the primary action visible on long forms. */
  sticky?: boolean;
  className?: string;
}

export function FormActions({ children, sticky = false, className }: FormActionsProps) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-center justify-end gap-2 border-t border-line pt-4",
        sticky && "sticky bottom-0 z-10 -mx-5 mt-6 bg-surface/95 px-5 pb-4 backdrop-blur",
        className,
      )}
    >
      {children}
    </div>
  );
}
