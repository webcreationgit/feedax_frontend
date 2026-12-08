import type { ReactNode } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import { InfoHint } from "@/components/ui/tooltip";
import { cn } from "@/utils/cn";

export type StatTone = "blue" | "green" | "violet" | "orange" | "red" | "amber" | "slate";

const toneStyles: Record<StatTone, { tile: string; label: string }> = {
  blue: { tile: "bg-blue-50 text-blue-600", label: "text-blue-600" },
  green: { tile: "bg-emerald-50 text-emerald-600", label: "text-emerald-600" },
  violet: { tile: "bg-violet-50 text-violet-600", label: "text-violet-600" },
  orange: { tile: "bg-orange-50 text-orange-600", label: "text-orange-600" },
  red: { tile: "bg-danger-50 text-danger-600", label: "text-danger-600" },
  amber: { tile: "bg-warning-50 text-warning-600", label: "text-warning-600" },
  slate: { tile: "bg-canvas text-muted", label: "text-muted" },
};

interface StatCardProps {
  label: string;
  value?: ReactNode;
  /** Optional supporting line, e.g. a period or comparison. */
  hint?: ReactNode;
  /** Optional plain-English explanation shown in a tooltip. */
  tooltip?: string;
  icon?: ReactNode;
  tone?: StatTone;
  /** Shows a placeholder for the value while its data is pending. */
  loading?: boolean;
  className?: string;
}

export function StatCard({
  label,
  value,
  hint,
  tooltip,
  icon,
  tone = "green",
  loading = false,
  className,
}: StatCardProps) {
  const styles = toneStyles[tone];

  return (
    <div
      aria-busy={loading || undefined}
      className={cn(
        "flex min-w-0 items-center gap-4 rounded-card border border-line bg-surface px-5 py-4 shadow-card",
        className,
      )}
    >
      {icon && (
        <span
          aria-hidden="true"
          className={cn(
            "grid size-11 shrink-0 place-items-center rounded-control [&_svg]:size-5",
            styles.tile,
          )}
        >
          {icon}
        </span>
      )}
      <div className="min-w-0">
        <div className="flex items-center gap-1.5">
          <p className={cn("truncate text-xs font-semibold uppercase tracking-wide", styles.label)}>{label}</p>
          {tooltip && <InfoHint text={tooltip} position="top" />}
        </div>
        {loading ? (
          <Skeleton className="mt-2 h-7 w-24" />
        ) : (
          <p className="mt-1 truncate text-2xl font-bold tracking-tight text-ink">
            {value}
          </p>
        )}
        {hint && <p className="mt-0.5 truncate text-xs text-muted">{hint}</p>}
      </div>
    </div>
  );
}
