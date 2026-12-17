"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";

import { buttonStyles } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { DataTableColumn } from "@/components/ui/data-table";
import { DataTable } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { AdminPager } from "@/features/admin/admin-ui";
import { useTranslation } from "@/hooks/use-translation";
import { cn } from "@/utils/cn";

import type { AdminReportResult } from "./types";

export function ReportDetailView({
  code,
  report,
  basePath,
  query,
  page,
  lastPage,
  total,
}: {
  code: string;
  report: AdminReportResult;
  basePath: string;
  query: Record<string, string>;
  page: number;
  lastPage: number;
  total: number;
}) {
  const { t } = useTranslation();

  const normalizedCols = report.columns.map((c) =>
    typeof c === "string" ? { key: c, label: c.replace(/_/g, " ") } : c,
  );

  const columns: DataTableColumn<Record<string, unknown>>[] = normalizedCols.map(
    (col) => ({
      key: col.key,
      header: col.label,
      cell: (row) => {
        const val = row[col.key];
        return val === null || val === undefined ? "—" : String(val);
      },
    }),
  );

  const summaryEntries = Object.entries(report.summary).filter(
    ([, val]) => val !== null && typeof val !== "object",
  );

  return (
    <div className="space-y-5 font-['Nunito',sans-serif]">
      <div className="flex items-center gap-3">
        <Link
          href="/admin/reports"
          className={cn(
            buttonStyles({ variant: "ghost", size: "icon" }),
            "size-9 rounded-lg border border-line bg-surface text-muted hover:text-ink",
          )}
          aria-label={t("common.back")}
        >
          <ArrowLeft className="size-4" />
        </Link>
        <div>
          <h1 className="text-xl font-bold text-ink">
            {report.meta.name ?? code.replace(/_/g, " ")}
          </h1>
          {report.meta.notes && <p className="text-xs text-muted">{report.meta.notes}</p>}
        </div>
      </div>

      {summaryEntries.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {summaryEntries.map(([key, val]) => (
            <Card key={key} className="border border-line bg-surface p-4">
              <p className="text-xs text-muted capitalize">{key.replace(/_/g, " ")}</p>
              <p className="mt-1 text-lg font-bold text-ink">{String(val)}</p>
            </Card>
          ))}
        </div>
      )}

      {report.related_reports && report.related_reports.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-muted">
            Related reports
          </span>
          {report.related_reports.map((related) => (
            <Link
              key={related.code}
              href={`/admin/reports/${encodeURIComponent(related.code)}`}
              className="rounded-full border border-line bg-surface px-3 py-1 text-xs font-medium text-ink hover:border-brand-600 hover:text-brand-600"
            >
              {related.name}
            </Link>
          ))}
        </div>
      )}

      <Card padded={false} className="overflow-hidden border border-line bg-surface">
        <DataTable
          columns={columns}
          rows={report.rows}
          rowKey={(row) =>
            String(row.id ?? row.code ?? Object.values(row).slice(0, 3).join("-"))
          }
          caption={report.meta.name ?? code}
          empty={<EmptyState compact title={t("admin.reports.empty")} />}
        />
        <div className="border-t border-line px-4 pb-2">
          <AdminPager
            basePath={basePath}
            query={query}
            page={page}
            lastPage={lastPage}
            total={total}
            perPage={25}
          />
        </div>
      </Card>
    </div>
  );
}
