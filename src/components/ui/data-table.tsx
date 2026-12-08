import { ChevronDown, ChevronsUpDown, ChevronUp, GripVertical } from "lucide-react";
import type { ReactNode } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/utils/cn";

export interface DataTableColumn<T> {
  /** Stable column identifier. */
  key: string;
  /** Header content; callers pass translated text. */
  header: ReactNode;
  cell: (row: T, index: number) => ReactNode;
  align?: "left" | "center" | "right";
  className?: string;
  headerClassName?: string;
  /** Show subtle sort indicator arrows matching Restronp table headers. */
  sortable?: boolean;
  /** Current sort direction for this column, set by the caller. */
  sortDirection?: "asc" | "desc";
}

export interface DataTableProps<T> {
  columns: DataTableColumn<T>[];
  rows: T[];
  /** Stable, unique row key. */
  rowKey: (row: T) => string;
  /** Accessible table caption; translated. */
  caption: string;
  empty?: ReactNode;
  loading?: boolean;
  loadingRows?: number;
  /** Optional Restronp leading drag-handle column before S.N. */
  showDragHandle?: boolean;
  className?: string;
}

const alignStyles: Record<"left" | "center" | "right", string> = {
  left: "text-left",
  center: "text-center",
  right: "text-right",
};

/**
 * Presentational table styled cleanly for Restronp-aligned admin directories.
 */
export function DataTable<T>({
  columns,
  rows,
  rowKey,
  caption,
  empty,
  loading = false,
  loadingRows = 5,
  showDragHandle = false,
  className,
}: DataTableProps<T>) {
  const colSpan = columns.length + (showDragHandle ? 1 : 0);

  return (
    <div className={cn("w-full overflow-x-auto rounded-card border border-line bg-surface shadow-card", className)}>
      <table className="w-full min-w-[40rem] border-collapse text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b border-line bg-canvas">
            {showDragHandle && (
              <th
                scope="col"
                aria-label="Reorder"
                className="w-11 border-r border-line/70 px-3 py-3 text-center"
              />
            )}
            {columns.map((column) => (
              <th
                key={column.key}
                scope="col"
                aria-sort={
                  column.sortDirection === "asc"
                    ? "ascending"
                    : column.sortDirection === "desc"
                      ? "descending"
                      : undefined
                }
                className={cn(
                  "whitespace-nowrap border-r border-line/70 px-4 py-3 text-xs font-semibold uppercase tracking-wide text-muted last:border-r-0",
                  alignStyles[column.align ?? "left"],
                  column.headerClassName,
                )}
              >
                <span className="flex items-center justify-between gap-2">
                  <span>{column.header}</span>
                  {column.sortDirection === "asc" ? (
                    <ChevronUp aria-hidden="true" className="size-3.5 text-brand-600" />
                  ) : column.sortDirection === "desc" ? (
                    <ChevronDown aria-hidden="true" className="size-3.5 text-brand-600" />
                  ) : column.sortable ? (
                    <ChevronsUpDown aria-hidden="true" className="size-3 text-subtle" />
                  ) : null}
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {loading &&
            Array.from({ length: loadingRows }).map((_, rowIndex) => (
              <tr key={`skeleton-${rowIndex}`} className="border-b border-line/70">
                {showDragHandle && (
                  <td className="border-r border-line/70 px-3 py-3.5 text-center">
                    <Skeleton className="mx-auto size-4" />
                  </td>
                )}
                {columns.map((column) => (
                  <td key={column.key} className="border-r border-line/70 px-4 py-3.5 last:border-r-0">
                    <Skeleton className="h-4 w-2/3" />
                  </td>
                ))}
              </tr>
            ))}

          {!loading &&
            rows.map((row, rowIndex) => (
              <tr
                key={rowKey(row)}
                className="border-b border-line/70 bg-surface transition-colors last:border-b-0 hover:bg-brand-50/60"
              >
                {showDragHandle && (
                  <td className="w-11 border-r border-line/70 px-3 py-3.5 text-center align-middle text-subtle">
                    <GripVertical className="mx-auto size-3.5" aria-hidden="true" />
                  </td>
                )}
                {columns.map((column) => (
                  <td
                    key={column.key}
                    className={cn(
                      "border-r border-line/70 px-4 py-3.5 align-middle text-ink last:border-r-0",
                      alignStyles[column.align ?? "left"],
                      column.className,
                    )}
                  >
                    {column.cell(row, rowIndex)}
                  </td>
                ))}
              </tr>
            ))}

          {!loading && rows.length === 0 && (
            <tr>
              <td colSpan={colSpan} className="px-4 py-8">
                {empty}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
