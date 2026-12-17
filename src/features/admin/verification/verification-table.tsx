"use client";

import { Check, Clock, X } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { DataTableColumn } from "@/components/ui/data-table";
import { DataTable } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { TabLinkStrip } from "@/components/ui/tabs";
import {
  RestronpSnCell,
  RestronpStatusPill,
  statusToneForValue,
} from "@/features/admin/restronp-ui";
import type { AdminFarmerRow } from "@/features/admin/types";
import { dashboardLabel } from "@/features/dashboard/labels";
import { useTranslation } from "@/hooks/use-translation";
import { formatBusinessDate } from "@/lib/i18n/format";

import { setFarmerVerificationAction } from "./actions";

const tabs = [
  { key: "pending", status: "pending", labelKey: "verify.tabs.pending" },
  { key: "active", status: "active", labelKey: "verify.tabs.active" },
  { key: "closed", status: "closed", labelKey: "verify.tabs.closed" },
] as const;

export function VerificationTable({
  rows,
  status,
  total,
}: {
  rows: AdminFarmerRow[];
  status: string;
  total: number;
}) {
  const { t, locale } = useTranslation();
  const [expanded, setExpanded] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, startTransition] = useTransition();

  function apply(farmerCode: string, next: "active" | "closed" | "suspended", reason: string | null, confirmMobileVerified = false) {
    startTransition(async () => {
      const result = await setFarmerVerificationAction(farmerCode, next, reason, confirmMobileVerified);
      setFeedback({
        ok: result.success,
        text: result.success ? t("verify.saved") : result.message,
      });
      if (result.success) {
        setExpanded(null);
        setNote("");
      }
    });
  }

  const columns: DataTableColumn<AdminFarmerRow>[] = [
    { key: "sn", header: "S.N", cell: (row) => <RestronpSnCell value={Number(row.farmer_code.replace(/\D/g, "").slice(-5) || 0)} /> },
    {
      key: "farmer",
      header: t("register.name"),
      cell: (row) => (
        <div className="min-w-0">
          <Link
            href={`/admin/farmers/${row.farmer_code}`}
            className="truncate font-semibold text-ink hover:text-brand-600"
          >
            {row.full_name}
          </Link>
          <p className="font-mono text-[11px] text-muted">{row.farmer_code}</p>
        </div>
      ),
    },
    {
      key: "mobile",
      header: t("register.mobile"),
      cell: (row) => (
        <div>
          <span className="font-mono text-xs">{row.mobile}</span>
          {row.primary_user?.mobile_verified !== undefined && (
            <p className="text-xs text-muted">
              {t(row.primary_user.mobile_verified ? "verify.mobileVerified" : "verify.mobileUnverified")}
            </p>
          )}
        </div>
      ),
    },
    {
      key: "address",
      header: t("register.municipality"),
      cell: (row) => {
        const address = row.addresses?.[0];

        return (
          <span className="text-xs text-muted">
            {address?.region ? address.region.name_ne : t("admin.value.notSet")}
            {address?.tole_or_village ? ` · ${address.tole_or_village}` : ""}
          </span>
        );
      },
    },
    {
      key: "submitted",
      header: t("verify.submitted"),
      cell: (row) => (
        <span className="text-xs text-muted">
          {row.registration_date ? formatBusinessDate(row.registration_date, locale) : "—"}
        </span>
      ),
    },
    {
      key: "status",
      header: t("admin.columns.status"),
      cell: (row) =>
        row.membership_status ? (
          <RestronpStatusPill
            label={dashboardLabel(t, "membership", row.membership_status)}
            tone={statusToneForValue(row.membership_status)}
          />
        ) : (
          t("admin.value.notSet")
        ),
    },
    {
      key: "actions",
      header: t("verify.actions"),
      cell: (row) => {
        const open = expanded === row.farmer_code;
        const needsManualVerification =
          row.registration_source === "self" && row.primary_user?.mobile_verified === false;

        return (
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {(row.membership_status !== "active" || needsManualVerification) && (
                <Button
                  type="button"
                  size="sm"
                  disabled={pending}
                  onClick={() => {
                    if (needsManualVerification && !window.confirm(t("verify.confirmMobile"))) return;
                    apply(row.farmer_code, "active", null, needsManualVerification);
                  }}
                >
                  <Check className="mr-1 size-3.5" />
                  {needsManualVerification
                    ? t(row.membership_status === "active" ? "verify.verifyMobile" : "verify.verifyMobileAndApprove")
                    : t("verify.approve")}
                </Button>
              )}

              {row.membership_status !== "closed" && (
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  disabled={pending}
                  onClick={() => {
                    setExpanded(open ? null : row.farmer_code);
                    setNote("");
                  }}
                >
                  <X className="mr-1 size-3.5" />
                  {t("verify.reject")}
                </Button>
              )}

              {row.membership_status === "active" && (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  disabled={pending}
                  onClick={() => apply(row.farmer_code, "suspended", "Suspended from the verification queue")}
                >
                  {t("verify.suspend")}
                </Button>
              )}
            </div>

            {open && (
              <div className="space-y-1.5 rounded-control border border-line bg-canvas/50 p-2">
                <label
                  htmlFor={`reason-${row.farmer_code}`}
                  className="block text-[11px] font-medium text-muted"
                >
                  {t("verify.reason")}
                </label>
                <textarea
                  id={`reason-${row.farmer_code}`}
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  rows={2}
                  maxLength={1000}
                  className="w-full rounded-control border border-line bg-surface p-2 text-xs"
                  placeholder={t("verify.reason.required")}
                />
                <Button
                  type="button"
                  size="sm"
                  variant="danger"
                  disabled={pending || note.trim().length === 0}
                  onClick={() => apply(row.farmer_code, "closed", note)}
                >
                  {t("verify.reject")}
                </Button>
              </div>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold text-ink">{t("verify.title")}</h1>
        <p className="text-xs text-muted">{t("verify.description")}</p>
      </div>

      <div className="space-y-2">
        <TabLinkStrip
          ariaLabel={t("verify.title")}
          activeId={status}
          items={tabs.map((tab) => ({
            id: tab.status,
            label: t(tab.labelKey),
            href: `/admin/farmer-verifications?status=${tab.status}`,
          }))}
        />
        <p className="text-right text-xs text-muted">{total}</p>
      </div>

      {feedback && (
        <Alert tone={feedback.ok ? "success" : "danger"}>{feedback.text}</Alert>
      )}

      <Card padded={false} className="overflow-hidden rounded-control border border-line bg-surface">
        <DataTable
          columns={columns}
          rows={rows}
          rowKey={(row) => row.farmer_code}
          caption={t("verify.title")}
          empty={
            <EmptyState
              compact
              icon={<Clock className="size-5" />}
              title={t("verify.empty")}
            />
          }
        />
      </Card>
    </div>
  );
}
