import Link from "next/link";
import type { ReactNode } from "react";

import { Alert } from "@/components/ui/alert";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/utils/cn";

/** Nulls here mean "the provider did not report it", not zero. */
export function metric(value: number | null, suffix = ""): string {
  return value === null ? "Not measured" : `${value}${suffix}`;
}

export function money(value: number | null, currency = "USD"): string {
  if (value === null) return "Not measured";

  return `${currency} ${value.toFixed(4)}`;
}

export function duration(seconds: number | null): string {
  if (seconds === null) return "—";

  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;

  return minutes > 0 ? `${minutes}m ${rest}s` : `${rest}s`;
}

export function timestamp(iso: string | null): string {
  if (!iso) return "—";

  const date = new Date(iso);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/**
 * Server Action results land on the query string, so the page can confirm a
 * change without any client-side state.
 */
export function ActionResultBanner({ outcome }: { outcome?: string }) {
  if (outcome !== "saved" && outcome !== "failed") return null;

  return outcome === "saved" ? (
    <Alert tone="success" title="Saved">
      The change was applied.
    </Alert>
  ) : (
    <Alert tone="danger" title="Not saved">
      The change could not be applied. Check the values and try again.
    </Alert>
  );
}

export function StatCard({
  label,
  value,
  hint,
  href,
}: {
  label: string;
  value: ReactNode;
  hint?: string;
  href?: string;
}) {
  const body = (
    <>
      <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">
        {label}
      </p>
      <p className="mt-2 text-2xl font-bold tabular-nums text-ink">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </>
  );

  if (href) {
    return (
      <Link
        href={href}
        className="rounded-card border border-line bg-surface p-4 shadow-card transition-colors hover:border-brand-600/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600/40"
      >
        {body}
      </Link>
    );
  }

  return (
    <Card padded={false} className="p-4">
      {body}
    </Card>
  );
}

const statusTones: Record<string, string> = {
  active: "bg-brand-50 text-brand-700 border-brand-200",
  ended: "bg-canvas text-muted border-line",
  escalated: "bg-warning-50 text-warning-700 border-warning-200",
  approved: "bg-brand-50 text-brand-700 border-brand-200",
  in_review: "bg-warning-50 text-warning-700 border-warning-200",
  draft: "bg-canvas text-muted border-line",
  retired: "bg-danger-50 text-danger-700 border-danger-200",
  open: "bg-warning-50 text-warning-700 border-warning-200",
  acknowledged: "bg-canvas text-muted border-line",
  resolved: "bg-brand-50 text-brand-700 border-brand-200",
};

/**
 * Route-level loading frame. The page title and the table header are real text
 * and paint immediately; only the data area shimmers, so a navigation never
 * blanks the screen and switching pages never reloads the whole document.
 */
export function AiSectionSkeleton({
  title,
  description,
  columns = [],
  stats = 0,
  filterFields = 0,
  cards = 0,
}: {
  title: string;
  description: string;
  columns?: readonly string[];
  stats?: number;
  filterFields?: number;
  /** Card placeholders used where the page renders panels instead of a table. */
  cards?: number;
}) {
  return (
    <div className="space-y-5">
      <PageHeader eyebrow="AI assistant" title={title} description={description} />

      {stats > 0 && (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {Array.from({ length: stats }).map((_, index) => (
            <Card key={index} padded={false} className="p-4">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="mt-3 h-7 w-16" />
              <Skeleton className="mt-2 h-3 w-32" />
            </Card>
          ))}
        </div>
      )}

      {filterFields > 0 && (
        <div className="flex flex-wrap items-end gap-2.5">
          {Array.from({ length: filterFields }).map((_, index) => (
            <div key={index} className="min-w-[10rem]">
              <Skeleton className="mb-1 h-3 w-16" />
              <Skeleton className="h-9 w-44" />
            </div>
          ))}
        </div>
      )}

      {columns.length === 0 && cards > 0 && (
        <div className="grid gap-4 lg:grid-cols-2">
          {Array.from({ length: cards }).map((_, index) => (
            <Card key={index}>
              <Skeleton className="h-4 w-32" />
              <Skeleton className="mt-3 h-3 w-56" />
              <Skeleton className="mt-5 h-9 w-full" />
              <Skeleton className="mt-2 h-9 w-full" />
            </Card>
          ))}
        </div>
      )}

      {columns.length > 0 && (
      <div className="overflow-x-auto rounded-card border border-line bg-surface shadow-card">
        <table className="w-full min-w-[40rem] border-collapse text-sm">
          <thead>
            <tr className="border-b border-line bg-canvas">
              {columns.map((column) => (
                <th
                  key={column}
                  scope="col"
                  className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wide text-muted"
                >
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: 6 }).map((_, rowIndex) => (
              <tr key={rowIndex} className="border-b border-line/60 last:border-0">
                {columns.map((column, columnIndex) => (
                  <td key={column} className="px-4 py-3">
                    <Skeleton
                      className={cn(
                        "h-4",
                        columnIndex === 0 ? "w-40" : "w-24",
                      )}
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      )}
    </div>
  );
}

/** Plain status pill: readable without colour, so the UI stays simple. */
export function StatusPill({ value }: { value: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold capitalize",
        statusTones[value] ?? "bg-canvas text-muted border-line",
      )}
    >
      {value.replace(/_/g, " ")}
    </span>
  );
}
