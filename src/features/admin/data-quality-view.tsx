"use client";

import { Check, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import type { DataTableColumn } from "@/components/ui/data-table";
import { dashboardLabel } from "@/features/dashboard/labels";
import { useTranslation } from "@/hooks/use-translation";
import { formatDateTime } from "@/lib/i18n/format";

import {
  AdminFilterField,
  AdminFilters,
  adminSelectClassName,
} from "./admin-ui";
import type { AdminQualityFilters } from "./data";
import { reviewQualityFlagAction } from "./data-quality/actions";
import { humanizeCode } from "./format";
import {
  RestronpDirectory,
  RestronpSnCell,
  RestronpStatusPill,
  statusToneForValue,
} from "./restronp-ui";
import type { AdminListResult, AdminQualityFlagRow } from "./types";

const statuses = ["open", "reviewed_ok", "corrected", "dismissed"] as const;
const severities = ["low", "medium", "high"] as const;

export function AdminDataQualityView({
  result,
  filters,
  query,
}: {
  result: AdminListResult<AdminQualityFlagRow>;
  filters: AdminQualityFilters;
  query: Record<string, string>;
}) {
  const { t, locale } = useTranslation();
  const router = useRouter();
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleReview = (id: number, status: "reviewed_ok" | "dismissed") => {
    setFeedback(null);
    startTransition(async () => {
      const res = await reviewQualityFlagAction(id, status);
      setFeedback({ ok: res.success, text: res.message });
      if (res.success) router.refresh();
    });
  };

  const columns: DataTableColumn<AdminQualityFlagRow>[] = [
    { key: "sn", header: "S.N", cell: (row) => <RestronpSnCell value={row.id} /> },
    {
      key: "flag",
      header: t("admin.columns.flag"),
      cell: (row) => (
        <div className="min-w-0 max-w-sm">
          <p className="font-semibold text-ink">
            {dashboardLabel(t, "flagType", row.flag_type)}
          </p>
          {row.description && (
            <p className="mt-0.5 line-clamp-2 text-[11px] leading-relaxed text-muted">
              {row.description}
            </p>
          )}
        </div>
      ),
    },
    {
      key: "entity",
      header: t("admin.columns.entity"),
      cell: (row) => (
        <div className="min-w-0">
          <p className="truncate text-xs">{humanizeCode(row.entity_type)}</p>
          <p className="mt-0.5 font-mono text-[11px] text-muted">#{row.entity_id}</p>
        </div>
      ),
    },
    {
      key: "severity",
      header: t("admin.columns.severity"),
      cell: (row) => (
        <RestronpStatusPill
          label={dashboardLabel(t, "severity", row.severity)}
          tone={statusToneForValue(row.severity)}
        />
      ),
    },
    {
      key: "status",
      header: t("admin.columns.status"),
      cell: (row) => (
        <RestronpStatusPill
          label={dashboardLabel(t, "flagStatus", row.status)}
          tone={statusToneForValue(row.status)}
        />
      ),
    },
    {
      key: "detected",
      header: t("admin.columns.detected"),
      cell: (row) =>
        row.created_at ? (
          formatDateTime(row.created_at, locale)
        ) : (
          <span className="text-muted">{t("admin.value.notSet")}</span>
        ),
    },
    {
      key: "actions",
      header: t("admin.columns.actions"),
      cell: (row) =>
        row.status === "open" ? (
          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              size="sm"
              disabled={isPending}
              onClick={() => handleReview(row.id, "reviewed_ok")}
              className="h-7 bg-brand-600 px-2 text-xs text-white hover:bg-brand-700"
              title={t("admin.quality.markOk")}
            >
              <Check className="size-3.5" />
            </Button>
            <Button
              type="button"
              size="sm"
              variant="danger"
              disabled={isPending}
              onClick={() => handleReview(row.id, "dismissed")}
              className="h-7 px-2 text-xs"
              title={t("admin.quality.dismiss")}
            >
              <X className="size-3.5" />
            </Button>
          </div>
        ) : null,
    },
  ];

  return (
    <div className="space-y-4">
      {feedback && (
        <Alert tone={feedback.ok ? "success" : "danger"}>{feedback.text}</Alert>
      )}
      <RestronpDirectory
        title={t("admin.quality.title")}
        description={t("admin.quality.description")}
        basePath="/admin/data-quality"
        query={query}
        result={result}
        columns={columns}
        rowKey={(row) => String(row.id)}
        emptyTitle={t("admin.quality.empty")}
        headerActions={
          <Link
            href="/admin/data-quality/revisions"
            className="rounded-control border border-brand-600 bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-600 hover:bg-brand-600 hover:text-white transition-colors"
          >
            {t("admin.quality.revisions")} →
          </Link>
        }
        filters={
          <AdminFilters action="/admin/data-quality" resetHref="/admin/data-quality">
            <AdminFilterField label={t("admin.filters.status")} htmlFor="flag-status">
              <select
                id="flag-status"
                name="status"
                defaultValue={filters.status || "all"}
                className={adminSelectClassName}
              >
                <option value="all">{t("admin.filters.all")}</option>
                {statuses.map((status) => (
                  <option key={status} value={status}>
                    {dashboardLabel(t, "flagStatus", status)}
                  </option>
                ))}
              </select>
            </AdminFilterField>
            <AdminFilterField label={t("admin.filters.severity")} htmlFor="flag-severity">
              <select
                id="flag-severity"
                name="severity"
                defaultValue={filters.severity}
                className={adminSelectClassName}
              >
                <option value="">{t("admin.filters.all")}</option>
                {severities.map((severity) => (
                  <option key={severity} value={severity}>
                    {dashboardLabel(t, "severity", severity)}
                  </option>
                ))}
              </select>
            </AdminFilterField>
          </AdminFilters>
        }
      />
    </div>
  );
}
