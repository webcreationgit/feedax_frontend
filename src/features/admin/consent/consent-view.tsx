"use client";

import { Check, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { DataTableColumn } from "@/components/ui/data-table";
import { DataTable } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { AdminPager } from "@/features/admin/admin-ui";
import {
  RestronpSnCell,
  RestronpStatusPill,
  statusToneForValue,
} from "@/features/admin/restronp-ui";
import type { AdminListResult } from "@/features/admin/types";
import { useTranslation } from "@/hooks/use-translation";
import { formatDateTime } from "@/lib/i18n/format";
import { cn } from "@/utils/cn";

import { resolvePrivacyRequestAction } from "./actions";
import type {
  AdminConsentType,
  AdminPrivacyRequest,
  AdminRetentionPolicy,
} from "./types";

export function ConsentPrivacyView({
  consentTypes,
  privacyResult,
  policies,
}: {
  consentTypes: AdminConsentType[];
  privacyResult: AdminListResult<AdminPrivacyRequest>;
  policies: AdminRetentionPolicy[];
}) {
  const { t, locale } = useTranslation();
  const router = useRouter();
  const [tab, setTab] = useState<"types" | "requests" | "retention">("types");
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  const handlePrivacyDecision = (id: number, status: "completed" | "rejected") => {
    setFeedback(null);
    startTransition(async () => {
      const res = await resolvePrivacyRequestAction(id, status);
      setFeedback({ ok: res.success, text: res.message });
      if (res.success) router.refresh();
    });
  };

  const typeColumns: DataTableColumn<AdminConsentType>[] = [
    { key: "sn", header: "S.N", cell: (r) => <RestronpSnCell value={r.id} /> },
    {
      key: "name",
      header: t("admin.columns.consentType"),
      cell: (r) => (
        <div>
          <p className="font-semibold text-ink">
            {locale === "ne" ? r.name_ne : r.name_en}
          </p>
          <p className="font-mono text-[11px] text-muted">{r.slug}</p>
        </div>
      ),
    },
    {
      key: "version",
      header: t("admin.columns.version"),
      cell: (r) => r.latest_version?.version ?? t("admin.value.notSet"),
    },
    {
      key: "required",
      header: t("admin.columns.required"),
      cell: (r) => (
        <RestronpStatusPill
          label={r.is_required ? "Required" : "Optional"}
          tone={r.is_required ? "amber" : "neutral"}
        />
      ),
    },
    {
      key: "status",
      header: t("admin.columns.status"),
      cell: (r) => (
        <RestronpStatusPill
          label={r.is_active ? t("dash.userStatus.active") : t("dash.userStatus.inactive")}
          tone={r.is_active ? "emerald" : "neutral"}
        />
      ),
    },
  ];

  const requestColumns: DataTableColumn<AdminPrivacyRequest>[] = [
    { key: "sn", header: "S.N", cell: (r) => <RestronpSnCell value={r.id} /> },
    {
      key: "farmer",
      header: t("admin.columns.farmer"),
      cell: (r) => r.farmer_code ?? `Farmer #${r.farmer_id}`,
    },
    {
      key: "type",
      header: t("admin.columns.requestType"),
      cell: (r) => <span className="capitalize">{r.request_type.replace(/_/g, " ")}</span>,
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
      key: "submitted",
      header: t("admin.columns.submittedAt"),
      cell: (r) =>
        r.requested_at ? formatDateTime(r.requested_at, locale) : t("admin.value.notSet"),
    },
    {
      key: "actions",
      header: t("admin.columns.actions"),
      cell: (r) =>
        r.status === "pending" || r.status === "in_review" ? (
          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              size="sm"
              disabled={isPending}
              onClick={() => handlePrivacyDecision(r.id, "completed")}
              className="h-7 bg-brand-600 px-2 text-xs text-white hover:bg-brand-700"
            >
              <Check className="size-3.5" />
            </Button>
            <Button
              type="button"
              size="sm"
              variant="danger"
              disabled={isPending}
              onClick={() => handlePrivacyDecision(r.id, "rejected")}
              className="h-7 px-2 text-xs"
            >
              <X className="size-3.5" />
            </Button>
          </div>
        ) : null,
    },
  ];

  const policyColumns: DataTableColumn<AdminRetentionPolicy>[] = [
    { key: "sn", header: "S.N", cell: (r) => <RestronpSnCell value={r.id} /> },
    {
      key: "entity",
      header: t("admin.columns.entity"),
      cell: (r) => r.entity_type.replace(/_/g, " "),
    },
    {
      key: "days",
      header: "Retention Days",
      cell: (r) => `${r.retention_days} days`,
    },
    {
      key: "action",
      header: "Expiry Action",
      cell: (r) => r.action_after_expiry ?? t("admin.value.notSet"),
    },
    {
      key: "status",
      header: t("admin.columns.status"),
      cell: (r) => (
        <RestronpStatusPill
          label={r.is_active ? t("dash.userStatus.active") : t("dash.userStatus.inactive")}
          tone={r.is_active ? "emerald" : "neutral"}
        />
      ),
    },
  ];

  return (
    <div className="space-y-4 font-['Nunito',sans-serif]">
      <div>
        <h1 className="text-xl font-bold text-ink">{t("admin.consent.title")}</h1>
        <p className="text-xs text-muted">{t("admin.consent.description")}</p>
      </div>

      {feedback && (
        <Alert tone={feedback.ok ? "success" : "danger"}>{feedback.text}</Alert>
      )}

      <div className="flex flex-wrap gap-2 border-b border-line pb-2">
        {(
          [
            ["types", `${t("admin.consent.tabTypes")} (${consentTypes.length})`],
            ["requests", t("admin.consent.tabPrivacy")],
            ["retention", `Retention Policies (${policies.length})`],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={cn(
              "cursor-pointer rounded-control px-3 py-1.5 text-sm font-medium transition-colors",
              tab === key
                ? "bg-brand-50 text-brand-600"
                : "text-muted hover:bg-canvas hover:text-ink",
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "types" && (
        <Card padded={false} className="overflow-hidden border border-line bg-surface">
          <DataTable
            columns={typeColumns}
            rows={consentTypes}
            rowKey={(r) => String(r.id)}
            caption={t("admin.consent.tabTypes")}
            empty={<EmptyState compact title={t("admin.consent.empty")} />}
          />
        </Card>
      )}

      {tab === "requests" && privacyResult.status === "ok" && (
        <Card padded={false} className="overflow-hidden border border-line bg-surface">
          <DataTable
            columns={requestColumns}
            rows={privacyResult.rows}
            rowKey={(r) => String(r.id)}
            caption={t("admin.consent.tabPrivacy")}
            empty={<EmptyState compact title={t("admin.consent.empty")} />}
          />
          <AdminPager
            basePath="/admin/privacy"
            query={{}}
            page={privacyResult.page}
            lastPage={privacyResult.lastPage}
            total={privacyResult.total}
          />
        </Card>
      )}

      {tab === "retention" && (
        <Card padded={false} className="overflow-hidden border border-line bg-surface">
          <DataTable
            columns={policyColumns}
            rows={policies}
            rowKey={(r) => String(r.id)}
            caption="Retention Policies"
            empty={<EmptyState compact title={t("admin.consent.empty")} />}
          />
        </Card>
      )}
    </div>
  );
}
