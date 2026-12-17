"use client";

import { Download, Eye, FileSpreadsheet } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { DataTableColumn } from "@/components/ui/data-table";
import { DataTable } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { TabStrip } from "@/components/ui/tabs";
import { RestronpSnCell, RestronpStatusPill, statusToneForValue } from "@/features/admin/restronp-ui";
import type { AdminListResult } from "@/features/admin/types";
import { ReportsPanel } from "@/features/farmer/reports-panel";
import { useTranslation } from "@/hooks/use-translation";
import { formatDateTime, formatNumber } from "@/lib/i18n/format";

import { generateReportExportAction } from "./actions";
import type { AdminReportCatalogItem, AdminReportExportLog } from "./types";

export function ReportsManagementView({
  catalog,
  exportsResult,
  farms = [],
  initialTab = "reports",
}: {
  catalog: AdminReportCatalogItem[];
  exportsResult: AdminListResult<AdminReportExportLog>;
  farms?: Array<{ farm_code: string; farm_name: string }>;
  initialTab?: "reports" | "pdf";
}) {
  const { t, locale } = useTranslation();
  const isNe = locale === "ne";
  const router = useRouter();
  const [tab, setTab] = useState<"reports" | "pdf">(initialTab);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  function selectTab(next: "reports" | "pdf") {
    setTab(next);
    window.history.replaceState(null, "", next === "pdf" ? "/admin/reports?tab=pdf" : "/admin/reports");
  }

  const handleExport = (code: string) => {
    setFeedback(null);
    startTransition(async () => {
      const res = await generateReportExportAction(code);
      setFeedback({ ok: res.success, text: res.message });
      if (res.success) router.refresh();
    });
  };

  const catalogColumns: DataTableColumn<AdminReportCatalogItem>[] = [
    {
      key: "sn",
      header: "S.N",
      cell: (_r, index) => <RestronpSnCell value={index + 1} />,
      className: "w-16",
    },
    {
      key: "name",
      header: t("admin.columns.name"),
      cell: (r) => (
        <div className="min-w-0">
          <Link
            href={`/admin/reports/${encodeURIComponent(r.code)}`}
            className="font-semibold text-ink hover:text-brand-600"
          >
            {r.name}
          </Link>
          <p className="mt-0.5 font-mono text-[11px] text-subtle">{r.code}</p>
        </div>
      ),
    },
    {
      key: "identifiable",
      header: t("admin.columns.privacyScope"),
      cell: (r) => (
        <RestronpStatusPill
          label={t(
            r.contains_identifiable_data
              ? "admin.reports.scope.identifiable"
              : "admin.reports.scope.aggregated",
          )}
          tone={r.contains_identifiable_data ? "amber" : "emerald"}
        />
      ),
    },
    {
      key: "formats",
      header: t("admin.columns.format"),
      cell: (r) => r.formats.map((f) => f.toUpperCase()).join(", "),
    },
    {
      key: "actions",
      header: t("admin.columns.actions"),
      cell: (r) => (
        <div className="flex items-center gap-2">
          <Link
            href={`/admin/reports/${encodeURIComponent(r.code)}`}
            className="inline-flex h-7 items-center gap-1 rounded bg-sky-500 px-2.5 text-xs font-medium text-white hover:bg-sky-600"
          >
            <Eye className="size-3.5" />
            <span>{t("admin.actions.view")}</span>
          </Link>
          <Button
            type="button"
            size="sm"
            disabled={isPending}
            onClick={() => handleExport(r.code)}
            className="h-7 bg-brand-600 px-2.5 text-xs text-white hover:bg-brand-700"
          >
            <FileSpreadsheet className="mr-1 size-3.5" />
            {t("admin.reports.generate")}
          </Button>
        </div>
      ),
    },
  ];

  const exportColumns: DataTableColumn<AdminReportExportLog>[] = [
    { key: "sn", header: "S.N", cell: (r) => <RestronpSnCell value={r.id} /> },
    {
      key: "code",
      header: t("admin.columns.reportType"),
      cell: (r) => <span className="font-mono text-xs">{r.report_code}</span>,
    },
    {
      key: "format",
      header: t("admin.columns.format"),
      cell: (r) => r.export_format.toUpperCase(),
    },
    {
      key: "count",
      header: t("admin.columns.rows"),
      cell: (r) =>
        r.record_count !== null ? formatNumber(r.record_count, locale) : "—",
    },
    {
      key: "status",
      header: t("admin.columns.status"),
      cell: (r) => (
        <RestronpStatusPill label={r.status} tone={statusToneForValue(r.status === "ready" ? "active" : r.status)} />
      ),
    },
    {
      key: "created",
      header: t("admin.columns.submittedAt"),
      cell: (r) => (r.created_at ? formatDateTime(r.created_at, locale) : "—"),
    },
    {
      key: "download",
      header: t("admin.reports.download"),
      cell: (r) =>
        r.download_url ? (
          <a
            href={r.download_url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:underline"
          >
            <Download className="size-3.5" />
            CSV
          </a>
        ) : (
          <span className="text-muted">—</span>
        ),
    },
  ];

  return (
    <div className="space-y-6 font-['Nunito',sans-serif]">
      <div>
        <h1 className="text-xl font-bold text-ink">{t("admin.reports.title")}</h1>
        <p className="text-xs text-muted">{t("admin.reports.description")}</p>
      </div>

      <TabStrip
        ariaLabel={t("admin.reports.title")}
        value={tab}
        onChange={selectTab}
        items={[
          { id: "reports", label: isNe ? "रिपोर्ट र CSV निर्यात" : "Reports & CSV Exports" },
          { id: "pdf", label: isNe ? "फार्म PDF रिपोर्टहरू" : "Farm PDF Reports" },
        ]}
      />

      {tab === "pdf" ? (
        <ReportsPanel farms={farms} />
      ) : (
        <>
          {feedback && (
            <Alert tone={feedback.ok ? "success" : "danger"}>{feedback.text}</Alert>
          )}

          <Card padded={false} className="overflow-hidden border border-line bg-surface">
            <DataTable
              columns={catalogColumns}
              rows={catalog}
              rowKey={(r) => r.code}
              caption={t("admin.reports.title")}
              empty={<EmptyState compact title={t("admin.reports.empty")} />}
            />
          </Card>

          {exportsResult.status === "ok" && (
            <div className="space-y-2">
              <h2 className="text-base font-bold text-ink">{t("admin.reports.exports")}</h2>
              <Card padded={false} className="overflow-hidden border border-line bg-surface">
                <DataTable
                  columns={exportColumns}
                  rows={exportsResult.rows}
                  rowKey={(r) => String(r.id)}
                  caption={t("admin.reports.exports")}
                  empty={<EmptyState compact title={t("admin.reports.exportsEmpty")} />}
                />
              </Card>
            </div>
          )}
        </>
      )}
    </div>
  );
}
