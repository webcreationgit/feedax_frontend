import type { ReactNode } from "react";

import { cn } from "@/utils/cn";

interface TableToolbarProps {
  /** Primary actions such as a "New" button. */
  left?: ReactNode;
  /** Search, filters and view controls. */
  right?: ReactNode;
  className?: string;
}

export function TableToolbar({ left, right, className }: TableToolbarProps) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3",
        className,
      )}
    >
      <div className="flex flex-wrap items-center gap-2">{left}</div>
      <div className="flex flex-1 flex-wrap items-center justify-end gap-2">{right}</div>
    </div>
  );
}
