"use client";

import { Eye, Pencil, Plus, ShieldAlert } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { Card } from "@/components/ui/card";
import type { DataTableColumn } from "@/components/ui/data-table";
import { DataTable } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { InfoHint, ShortTerm, Tooltip } from "@/components/ui/tooltip";
import { useTranslation } from "@/hooks/use-translation";
import { formatNumber } from "@/lib/i18n/format";
import { cn } from "@/utils/cn";

import { AdminListUnavailable, AdminPager } from "./admin-ui";
import type { AdminListResult } from "./types";

export type RestronpStatusTone = "emerald" | "amber" | "rose" | "sky" | "neutral";

const toneStyles: Record<RestronpStatusTone, string> = {
  emerald: "border-[#b7eb8f] bg-[#f6ffed] text-[#389e0d]",
  amber: "border-[#ffe58f] bg-[#fffbe6] text-[#d48806]",
  rose: "border-[#ffa39e] bg-[#fff1f0] text-[#cf1322]",
  sky: "border-[#91d5ff] bg-[#e6f7ff] text-[#096dd9]",
  neutral: "border-line bg-gray-50 text-muted",
};

export function statusToneForValue(value: string | null | undefined): RestronpStatusTone {
  switch (value) {
    case "active":
    case "completed":
    case "done":
    case "approved":
    case "resolved":
    case "reviewed_ok":
    case "corrected":
    case "recovered":
    case "recorded":
    case "live_birth":
    case "pregnant":
    case "true":
      return "emerald";
    case "pending":
    case "scheduled":
    case "in_progress":
    case "open":
    case "on_leave":
    case "medium":
    case "high":
    case "under_treatment":
    case "follow_up_required":
    case "overdue":
    case "zero":
    case "not_milked":
    case "dry":
      return "amber";
    case "suspended":
    case "missed":
    case "rejected":
    case "urgent":
    case "deceased":
    case "closed":
    case "sick":
    case "stillbirth":
    case "lost":
      return "rose";
    case "transferred":
    case "sold":
    case "upcoming":
    case "recovering":
      return "sky";
    default:
      return "neutral";
  }
}

const statusTooltips: Record<string, string> = {
  active: "Currently active and running",
  inactive: "Currently turned off or not active",
  completed: "Finished",
  done: "Finished",
  pending: "Waiting for review",
  under_treatment: "Animal is currently receiving treatment",
  recovering: "Animal is getting better",
  recovered: "Animal is healthy again",
  follow_up_required: "Needs another checkup later",
  chronic: "Long-term health condition",
  overdue: "Past the due date — needs attention soon",
  upcoming: "Due soon in the next 30 days",
  scheduled: "Planned for a future date",
  recorded: "Milk amount saved",
  zero: "Animal gave 0 milk",
  not_milked: "Animal was not milked for this session",
  dry: "Animal is not producing milk right now",
  sick: "No milk taken because animal is sick",
  pregnant: "Confirmed pregnant",
  open: "Not pregnant",
  calved: "Already gave birth",
  lost: "Pregnancy did not continue",
  live_birth: "Born alive",
  stillbirth: "Born not alive",
  sold: "Sold to another owner",
  transferred: "Moved to another farm",
  deceased: "Animal passed away",
};

function formatStatusLabel(value: string): string {
  const key = value.trim().toLowerCase().replace(/\s+/g, "_");
  if (key === "follow_up_required") return "Needs Follow-up";
  return value.replace(/_/g, " ");
}

/** Outlined status pill with plain wording and hover explanation. */
export function RestronpStatusPill({
  label,
  tone,
  tooltip,
}: {
  label: string;
  tone?: RestronpStatusTone;
  tooltip?: string;
}) {
  const normalizedKey = label.trim().toLowerCase().replace(/\s+/g, "_");
  const tip = tooltip ?? statusTooltips[normalizedKey];
  const pill = (
    <span
      className={cn(
        "inline-flex items-center whitespace-nowrap rounded-control border px-2 py-0.5 text-[11px] font-medium capitalize",
        toneStyles[tone ?? "neutral"],
      )}
    >
      {formatStatusLabel(label)}
    </span>
  );

  return tip ? <Tooltip content={tip}>{pill}</Tooltip> : pill;
}

/** Plain sequential number cell. */
export function RestronpSnCell({ value }: { value: string | number }) {
  return <span className="font-mono text-xs text-ink">{value}</span>;
}

/** Side-by-side square icon buttons with tooltips. */
export function RestronpActions({
  viewHref,
  viewLabel,
  editHref,
  editLabel,
  onAction,
  actionLabel,
  actionIcon,
}: {
  viewHref?: string;
  viewLabel?: string;
  editHref?: string;
  editLabel?: string;
  onAction?: () => void;
  actionLabel?: string;
  actionIcon?: ReactNode;
}) {
  return (
    <div className="flex items-center gap-1.5">
      {viewHref && (
        <Tooltip content={viewLabel ?? "View details"}>
          <Link
            href={viewHref}
            className="grid size-7 place-items-center rounded-control bg-sky-500 text-white transition-colors hover:bg-sky-600"
            aria-label={viewLabel ?? "View details"}
          >
            <Eye className="size-3.5" />
          </Link>
        </Tooltip>
      )}
      {editHref && (
        <Tooltip content={editLabel ?? "Edit"}>
          <Link
            href={editHref}
            className="grid size-7 place-items-center rounded-control bg-brand-600 text-white transition-colors hover:bg-brand-700"
            aria-label={editLabel ?? "Edit"}
          >
            <Pencil className="size-3.5" />
          </Link>
        </Tooltip>
      )}
      {onAction && (
        <Tooltip content={actionLabel ?? "More actions"}>
          <button
            type="button"
            onClick={onAction}
            className="grid size-7 cursor-pointer place-items-center rounded-control bg-[#ff4d4f] text-white transition-colors hover:bg-[#ff3537]"
            aria-label={actionLabel ?? "More actions"}
          >
            {actionIcon ?? <ShieldAlert className="size-3.5" />}
          </button>
        </Tooltip>
      )}
    </div>
  );
}

interface RestronpDirectoryProps<T> {
  title: string;
  description: string;
  tooltip?: string;
  basePath: string;
  query: Record<string, string>;
  result: AdminListResult<T>;
  columns: DataTableColumn<T>[];
  rowKey: (row: T) => string;
  emptyTitle: string;
  filters?: ReactNode;
  createHref?: string;
  createLabel?: string;
  summary?: ReactNode;
  headerActions?: ReactNode;
}

/** Shared Restronp-styled admin directory layout. */
export function RestronpDirectory<T>({
  title,
  description,
  tooltip,
  basePath,
  query,
  result,
  columns,
  rowKey,
  emptyTitle,
  filters,
  createHref,
  createLabel,
  summary,
  headerActions,
}: RestronpDirectoryProps<T>) {
  const { t, locale } = useTranslation();

  const normalizedColumns: DataTableColumn<T>[] = columns.map((col, idx) =>
    col.key === "sn"
      ? {
          ...col,
          header: <ShortTerm text="No." meaning="Serial Number" position="bottom" />,
          cell: (_row, rowIndex) => (
            <span className="text-xs text-ink">
              {(result.status === "ok" ? (result.page - 1) * 20 : 0) + rowIndex + 1}
            </span>
          ),
        }
      : {
          ...col,
          sortable: col.sortable ?? (idx > 0 && col.key !== "actions"),
        },
  );

  return (
    <div className="space-y-4 font-['Nunito',sans-serif]">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-1.5">
            <h1 className="text-xl font-bold tracking-tight text-ink">
              {title}
            </h1>
            <InfoHint text={tooltip ?? description} position="bottom" />
          </div>
          <p className="text-xs text-muted">{description}</p>
        </div>
        <div className="flex items-center gap-3">
          {headerActions}
          {result.status === "ok" && (
            <span className="text-xs font-medium text-muted">
              {t("admin.list.total")}:{" "}
              <span className="font-bold text-ink">
                {formatNumber(result.total, locale)}
              </span>
            </span>
          )}
        </div>
      </div>

      {summary}

      {(createHref || filters) && (
        <div className="flex flex-wrap items-end justify-between gap-3 pt-1">
          <div className="min-w-0 flex-1">{filters}</div>

          {createHref && (
            <Link
              href={createHref}
              className="ml-auto inline-flex shrink-0 items-center gap-1.5 rounded-control bg-brand-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-brand-700"
            >
              <Plus className="size-4" />
              <span>{createLabel ?? "New"}</span>
            </Link>
          )}
        </div>
      )}

      {result.status !== "ok" ? (
        <AdminListUnavailable status={result.status} />
      ) : (
        <div>
          <Card padded={false} className="overflow-hidden rounded-[6px] border border-line bg-surface">
            <DataTable
              showDragHandle
              columns={normalizedColumns}
              rows={result.rows}
              rowKey={rowKey}
              caption={title}
              empty={<EmptyState compact title={emptyTitle} />}
            />
          </Card>
          <AdminPager
            basePath={basePath}
            query={query}
            page={result.page}
            lastPage={result.lastPage}
            total={result.total}
          />
        </div>
      )}
    </div>
  );
}
