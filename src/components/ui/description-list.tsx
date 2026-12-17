import type { ReactNode } from "react";

import { cn } from "@/utils/cn";

export interface DescriptionItem {
  label: string;
  value: ReactNode;
}

interface DescriptionListProps {
  items: DescriptionItem[];
  className?: string;
}

export function DescriptionList({ items, className }: DescriptionListProps) {
  return (
    <dl className={cn("divide-y divide-line", className)}>
      {items.map((item, index) => (
        <div
          key={`${item.label}-${index}`}
          className="flex flex-wrap items-start justify-between gap-2 py-3 first:pt-0 last:pb-0"
        >
          <dt className="text-xs font-medium text-muted">{item.label}</dt>
          <dd className="max-w-[60%] text-right text-sm font-medium text-ink">
            {item.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
