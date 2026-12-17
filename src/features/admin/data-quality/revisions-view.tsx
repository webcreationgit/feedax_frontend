"use client";

import { Check, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import type { DataTableColumn } from "@/components/ui/data-table";
import {
  RestronpDirectory,
  RestronpSnCell,
  RestronpStatusPill,
  statusToneForValue,
} from "@/features/admin/restronp-ui";
import type { AdminListResult, AdminRecordRevision } from "@/features/admin/types";
import { useTranslation } from "@/hooks/use-translation";
import { formatDateTime } from "@/lib/i18n/format";

import { decideRecordRevisionAction } from "./actions";

export function RecordRevisionsView({
  result,
  query,
}: {
  result: AdminListResult<AdminRecordRevision>;
  query: Record<string, string>;
}) {
  const { t, locale } = useTranslation();
  const router = useRouter();
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleDecision = (id: number, decision: "approve" | "reject") => {
    setFeedback(null);
    startTransition(async () => {
      const res = await decideRecordRevisionAction(id, decision);
      setFeedback({ ok: res.success, text: res.message });
      if (res.success) router.refresh();
    });
  };

  const columns: DataTableColumn<AdminRecordRevision>[] = [
    { key: "sn", header: "S.N", cell: (r) => <RestronpSnCell value={r.id} /> },
    {
      key: "entity",
      header: t("admin.columns.entity"),
      cell: (r) => (
        <div>
          <p className="font-semibold text-ink">{r.entity_type.replace(/_/g, " ")}</p>
          <p className="font-mono text-[11px] text-muted">#{r.entity_id}</p>
        </div>
      ),
    },
    {
      key: "reason",
      header: t("admin.columns.reason"),
      cell: (r) => r.reason ?? t("admin.value.notSet"),
    },
    {
      key: "status",
      header: t("admin.columns.status"),
      cell: (r) => (
        <RestronpStatusPill
          label={r.status}
          tone={statusToneForValue(r.status)}
        />
      ),
    },
    {
      key: "requested",
      header: t("admin.columns.submittedAt"),
      cell: (r) =>
        r.requested_at ? formatDateTime(r.requested_at, locale) : t("admin.value.notSet"),
    },
    {
      key: "actions",
      header: t("admin.columns.actions"),
      cell: (r) =>
        r.status === "pending" ? (
          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              size="sm"
              disabled={isPending}
              onClick={() => handleDecision(r.id, "approve")}
              className="h-7 bg-brand-600 px-2 text-xs text-white hover:bg-brand-700"
            >
              <Check className="mr-1 size-3" />
              {t("admin.quality.approve")}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="danger"
              disabled={isPending}
              onClick={() => handleDecision(r.id, "reject")}
              className="h-7 px-2 text-xs"
            >
              <X className="mr-1 size-3" />
              {t("admin.quality.reject")}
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
        title={t("admin.quality.revisions")}
        description={t("admin.quality.description")}
        basePath="/admin/data-quality/revisions"
        query={query}
        result={result}
        columns={columns}
        rowKey={(r) => String(r.id)}
        emptyTitle={t("admin.quality.empty")}
        headerActions={
          <Link
            href="/admin/data-quality"
            className="text-xs font-semibold text-brand-600 hover:underline"
          >
            ← {t("admin.quality.title")}
          </Link>
        }
      />
    </div>
  );
}
