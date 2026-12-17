"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";

import { cn } from "@/utils/cn";

interface PaginationProps {
  page: number;
  pageCount: number;
  onPageChange: (page: number) => void;
  /** Accessible name for the pagination landmark; translated. */
  ariaLabel: string;
  previousLabel: string;
  nextLabel: string;
  perPage?: number;
  perPageOptions?: number[];
  onPerPageChange?: (perPage: number) => void;
  /** Accessible name for the per-page select; translated. */
  perPageLabel?: string;
  className?: string;
}

/** Builds a compact page list with ellipses, e.g. 1 … 4 5 6 … 20. */
function getPageItems(page: number, pageCount: number): Array<number | "gap"> {
  if (pageCount <= 7) {
    return Array.from({ length: pageCount }, (_, index) => index + 1);
  }

  const pages = new Set([1, pageCount, page - 1, page, page + 1]);
  const sorted = [...pages]
    .filter((item) => item >= 1 && item <= pageCount)
    .sort((a, b) => a - b);

  const items: Array<number | "gap"> = [];

  sorted.forEach((item, index) => {
    const previous = sorted[index - 1];

    if (previous !== undefined && item - previous > 1) {
      items.push("gap");
    }

    items.push(item);
  });

  return items;
}

export function Pagination({
  page,
  pageCount,
  onPageChange,
  ariaLabel,
  previousLabel,
  nextLabel,
  perPage,
  perPageOptions = [10, 20, 50, 100],
  onPerPageChange,
  perPageLabel,
  className,
}: PaginationProps) {
  const safePageCount = Math.max(1, pageCount);
  const items = getPageItems(page, safePageCount);

  return (
    <nav
      aria-label={ariaLabel}
      className={cn(
        "flex flex-wrap items-center justify-between gap-3 px-4 py-3",
        className,
      )}
    >
      <div className="flex items-center gap-2 text-xs text-muted">
        {perPage !== undefined && onPerPageChange && (
          <>
            <select
              value={perPage}
              onChange={(event) => onPerPageChange(Number(event.target.value))}
              aria-label={perPageLabel}
              className="h-8 rounded-md border border-line-strong bg-surface px-2 text-xs text-ink focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
            >
              {perPageOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
            {perPageLabel && <span className="hidden sm:inline">{perPageLabel}</span>}
          </>
        )}
      </div>

      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          aria-label={previousLabel}
          className="grid size-8 place-items-center rounded-md border border-line bg-surface text-muted transition-colors hover:bg-canvas hover:text-ink disabled:pointer-events-none disabled:opacity-40"
        >
          <ChevronLeft aria-hidden="true" className="size-4" />
        </button>

        {items.map((item, index) =>
          item === "gap" ? (
            <span
              key={`gap-${index}`}
              aria-hidden="true"
              className="px-1 text-xs text-subtle"
            >
              …
            </span>
          ) : (
            <button
              key={item}
              type="button"
              onClick={() => onPageChange(item)}
              aria-current={item === page ? "page" : undefined}
              className={cn(
                "grid size-8 place-items-center rounded-md border text-xs font-medium transition-colors",
                item === page
                  ? "border-brand-200 bg-brand-50 text-brand-700"
                  : "border-transparent text-muted hover:border-line hover:bg-canvas hover:text-ink",
              )}
            >
              {item}
            </button>
          ),
        )}

        <button
          type="button"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= safePageCount}
          aria-label={nextLabel}
          className="grid size-8 place-items-center rounded-md border border-line bg-surface text-muted transition-colors hover:bg-canvas hover:text-ink disabled:pointer-events-none disabled:opacity-40"
        >
          <ChevronRight aria-hidden="true" className="size-4" />
        </button>
      </div>
    </nav>
  );
}
