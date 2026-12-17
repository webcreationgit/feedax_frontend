import type { ReactNode } from "react";

import { cn } from "@/utils/cn";

interface SectionHeadingProps {
  title: string;
  description?: string;
  /** Right-aligned action, e.g. a "View all" link. */
  action?: ReactNode;
  /** Renders an h2 by default; use h3 inside a page section. */
  as?: "h2" | "h3";
  className?: string;
}

export function SectionHeading({
  title,
  description,
  action,
  as: Heading = "h2",
  className,
}: SectionHeadingProps) {
  return (
    <div className={cn("flex flex-wrap items-center justify-between gap-3", className)}>
      <div className="min-w-0">
        <Heading className="text-sm font-semibold text-ink">{title}</Heading>
        {description && (
          <p className="mt-1 text-xs leading-relaxed text-muted">{description}</p>
        )}
      </div>
      {action}
    </div>
  );
}
