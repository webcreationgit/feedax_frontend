import type { ReactNode } from "react";

import { cn } from "@/utils/cn";

export interface TimelineItem {
  title: string;
  description?: string;
  meta?: string;
  icon?: ReactNode;
  tone?: "brand" | "info" | "warning" | "danger" | "neutral";
}

const toneStyles: Record<NonNullable<TimelineItem["tone"]>, string> = {
  brand: "bg-brand-50 text-brand-700",
  info: "bg-info-50 text-info-700",
  warning: "bg-warning-50 text-warning-700",
  danger: "bg-danger-50 text-danger-700",
  neutral: "bg-canvas text-muted",
};

interface TimelineProps {
  items: TimelineItem[];
  className?: string;
}

export function Timeline({ items, className }: TimelineProps) {
  return (
    <ol className={cn("space-y-4", className)}>
      {items.map((item, index) => (
        <li key={`${item.title}-${index}`} className="relative flex gap-3">
          {index < items.length - 1 && (
            <span
              aria-hidden="true"
              className="absolute left-4 top-9 h-[calc(100%-1rem)] w-px bg-line"
            />
          )}
          <span
            aria-hidden="true"
            className={cn(
              "grid size-8 shrink-0 place-items-center rounded-full [&_svg]:size-4",
              toneStyles[item.tone ?? "brand"],
            )}
          >
            {item.icon}
          </span>
          <div className="min-w-0 pb-1">
            <p className="text-sm font-medium text-ink">{item.title}</p>
            {item.description && (
              <p className="mt-0.5 text-xs leading-relaxed text-muted">
                {item.description}
              </p>
            )}
            {item.meta && (
              <p className="mt-1 text-[11px] font-medium uppercase tracking-wide text-subtle">
                {item.meta}
              </p>
            )}
          </div>
        </li>
      ))}
    </ol>
  );
}
