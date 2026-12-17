"use client";

import {
  CheckCircle2,
  Eye,
  FileEdit,
  Plus,
  Settings2,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/ui/page-header";
import { Select } from "@/components/ui/select";
import { useToast } from "@/components/ui/toast";
import { AdminFilterField, AdminFilters, AdminPager } from "@/features/admin/admin-ui";
import { useTranslation } from "@/hooks/use-translation";
import { formatDateTime, formatNumber } from "@/lib/i18n/format";

import { cancelBroadcastAction } from "./actions";
import type {
  BroadcastSummary,
  NotificationBroadcastRow,
  PaginatedLogsResult,
} from "./types";

export function BroadcastCenterView({
  history,
  query,
}: {
  history: PaginatedLogsResult<NotificationBroadcastRow, BroadcastSummary>;
  query: Record<string, string>;
}) {
  const { locale } = useTranslation();
  const isNe = locale === "ne";
  const toast = useToast();
  const router = useRouter();

  const [cancellingId, setCancellingId] = useState<number | null>(null);
  const [selected, setSelected] = useState<NotificationBroadcastRow | null>(null);

  async function handleCancelScheduled(id: number) {
    setCancellingId(id);
    const res = await cancelBroadcastAction(id);
    setCancellingId(null);
    if (res.success) {
      toast.success(res.message);
      router.refresh();
    } else {
      toast.error(res.message);
    }
  }

  const summary = history.summary;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={isNe ? "सूचनाहरू" : "Notifications"}
        title={isNe ? "केन्द्रीय प्रसारण (Broadcast)" : "Broadcast"}
        description={
          isNe
            ? "पठाइएका, तालिकाबद्ध र मस्यौदा प्रसारणहरूको सूची र डेलिभरी सारांश। नयाँ प्रसारण पठाउन माथिको बटन थिच्नुहोस्।"
            : "Centralized broadcast history and delivery summaries across SMS, Email, and In-App channels."
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/admin/settings/notifications"
              className="inline-flex h-9 items-center gap-1.5 rounded-control border border-line bg-surface px-3 text-xs font-semibold text-ink transition-colors hover:border-brand-700"
            >
              <Settings2 className="size-3.5" aria-hidden="true" />
              {isNe ? "सूचना सेटिङ" : "Notification Settings"}
            </Link>
            <Link
              href="/admin/notifications/broadcast/create"
              className="inline-flex h-9 items-center gap-1.5 rounded-control bg-brand-800 px-3.5 text-xs font-bold text-white shadow-xs transition-colors hover:bg-brand-900"
            >
              <Plus className="size-4" aria-hidden="true" />
              {isNe ? "नयाँ प्रसारण (New Broadcast)" : "New Broadcast"}
            </Link>
          </div>
        }
      />

      {summary && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <SummaryCard
            label={isNe ? "कुल प्रसारण" : "Total Broadcasts"}
            value={formatNumber(summary.total, locale)}
          />
          <SummaryCard
            label={isNe ? "पठाइएको" : "Sent"}
            value={formatNumber(summary.sent, locale)}
            tone="brand"
          />
          <SummaryCard
            label={isNe ? "तालिकाबद्ध" : "Scheduled"}
            value={formatNumber(summary.scheduled, locale)}
          />
          <SummaryCard
            label={isNe ? "मस्यौदा (Drafts)" : "Drafts"}
            value={formatNumber(summary.draft, locale)}
          />
          <SummaryCard
            label={
              isNe
                ? "डेलिभरी (In-App / SMS / Email)"
                : "Deliveries (App / SMS / Mail)"
            }
            value={`${summary.in_app_delivered} / ${summary.sms_delivered} / ${summary.email_delivered}`}
          />
        </div>
      )}

      <Card className="border border-line bg-surface p-4">
        <AdminFilters
          action="/admin/notifications/broadcast"
          resetHref="/admin/notifications/broadcast"
        >
          <AdminFilterField
            label={isNe ? "खोज्नुहोस्" : "Search"}
            htmlFor="bc-hist-q"
          >
            <Input
              id="bc-hist-q"
              name="q"
              defaultValue={query.q ?? ""}
              placeholder={isNe ? "शीर्षक वा सन्देश..." : "Title or message..."}
              className="w-64"
            />
          </AdminFilterField>
          <AdminFilterField
            label={isNe ? "स्थिति" : "Status"}
            htmlFor="bc-hist-status"
          >
            <Select
              id="bc-hist-status"
              name="status"
              defaultValue={query.status ?? ""}
            >
              <option value="">{isNe ? "सबै" : "All"}</option>
              <option value="sent">Sent</option>
              <option value="scheduled">Scheduled</option>
              <option value="draft">Draft</option>
              <option value="processing">Processing</option>
              <option value="partially_failed">Partially Failed</option>
              <option value="cancelled">Cancelled</option>
              <option value="failed">Failed</option>
            </Select>
          </AdminFilterField>
        </AdminFilters>
      </Card>

      <Card padded={false} className="overflow-hidden border border-line bg-surface">
        {history.rows.length === 0 ? (
          <div className="p-8 text-center">
            <EmptyState
              compact
              title={
                isNe
                  ? "अहिलेसम्म कुनै प्रसारण पठाइएको छैन।"
                  : "No broadcasts found yet."
              }
            />
            <div className="mt-4">
              <Link
                href="/admin/notifications/broadcast/create"
                className="inline-flex h-9 items-center gap-1.5 rounded-control bg-brand-800 px-4 text-xs font-bold text-white hover:bg-brand-900"
              >
                <Plus className="size-4" aria-hidden="true" />
                {isNe ? "पहिलो प्रसारण पठाउनुहोस्" : "Create First Broadcast"}
              </Link>
            </div>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-line bg-canvas text-xs font-semibold uppercase tracking-wide text-muted">
                    <th className="px-4 py-3">{isNe ? "शीर्षक र सन्देश" : "Broadcast"}</th>
                    <th className="px-4 py-3">{isNe ? "लक्षित समूह र च्यानल" : "Audience & Channels"}</th>
                    <th className="px-4 py-3">{isNe ? "स्थिति" : "Status"}</th>
                    <th className="px-4 py-3">{isNe ? "डेलिभरी सारांश" : "Delivery Summary"}</th>
                    <th className="px-4 py-3">{isNe ? "मिति र समय" : "Timing"}</th>
                    <th className="px-4 py-3 text-right">{isNe ? "कार्य" : "Actions"}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {history.rows.map((row) => (
                    <tr key={row.id} className="align-top hover:bg-canvas/40">
                      <td className="max-w-sm px-4 py-3">
                        <div className="font-semibold text-ink">{row.title}</div>
                        <p className="mt-0.5 line-clamp-2 text-xs text-muted">
                          {row.message_ne}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <div className="font-medium text-ink">
                          {formatAudienceLabel(row.audience_type, isNe)} (
                          {row.recipient_count} {isNe ? "प्राप्तकर्ता" : "recipients"})
                        </div>
                        <div className="mt-1 flex flex-wrap gap-1">
                          {(row.channels ?? []).map((ch) => (
                            <Badge key={ch} tone="info">
                              {ch === "in_app" ? "In-App" : ch.toUpperCase()}
                            </Badge>
                          ))}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <Badge
                          tone={
                            row.status === "sent"
                              ? "success"
                              : row.status === "failed" ||
                                  row.status === "cancelled"
                                ? "danger"
                                : row.status === "scheduled"
                                  ? "info"
                                  : "warning"
                          }
                        >
                          {row.status}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-xs text-muted">
                        <div>
                          App: <strong className="text-ink">{row.in_app_sent}</strong> ·
                          SMS: <strong className="text-ink">{row.sms_sent}</strong> ·
                          Mail: <strong className="text-ink">{row.email_sent}</strong>
                        </div>
                        {row.failed_count > 0 && (
                          <div className="text-danger-600">
                            Failed: {row.failed_count}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs text-muted">
                        {row.sent_at ? (
                          <div>Sent: {formatDateTime(row.sent_at, locale)}</div>
                        ) : row.scheduled_at ? (
                          <div>
                            Scheduled: {formatDateTime(row.scheduled_at, locale)}
                          </div>
                        ) : (
                          <div>
                            Created:{" "}
                            {row.created_at
                              ? formatDateTime(row.created_at, locale)
                              : "—"}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            onClick={() => setSelected(row)}
                          >
                            <Eye className="mr-1 size-3.5" aria-hidden="true" />
                            {isNe ? "विवरण" : "Details"}
                          </Button>
                          {(row.status === "draft" ||
                            row.status === "scheduled") && (
                            <Link
                              href={`/admin/notifications/broadcast/create?edit=${row.id}`}
                              className="inline-flex h-8 items-center gap-1 rounded-control border border-line bg-surface px-2.5 text-xs font-semibold text-ink hover:bg-canvas"
                            >
                              <FileEdit className="size-3.5" aria-hidden="true" />
                              {isNe ? "सम्पादन" : "Edit"}
                            </Link>
                          )}
                          {row.status === "scheduled" && (
                            <Button
                              type="button"
                              size="sm"
                              variant="danger"
                              loading={cancellingId === row.id}
                              onClick={() => void handleCancelScheduled(row.id)}
                            >
                              <XCircle className="mr-1 size-3.5" aria-hidden="true" />
                              {isNe ? "रद्द" : "Cancel"}
                            </Button>
                          )}
                          {row.status === "sent" && (
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-brand-700">
                              <CheckCircle2 className="size-3.5" aria-hidden="true" />
                              {isNe ? "सम्पन्न" : "Done"}
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="px-4 pb-3">
              <AdminPager
                basePath="/admin/notifications/broadcast"
                query={query}
                page={history.page}
                lastPage={history.lastPage}
                total={history.total}
                perPage={15}
              />
            </div>
          </>
        )}
      </Card>

      <Dialog
        open={selected !== null}
        onClose={() => setSelected(null)}
        title={
          selected
            ? `${isNe ? "प्रसारण विवरण" : "Broadcast Details"} #${selected.id}`
            : "Broadcast Details"
        }
        size="md"
        footer={
          <Button
            type="button"
            variant="secondary"
            onClick={() => setSelected(null)}
          >
            {isNe ? "बन्द गर्नुहोस्" : "Close"}
          </Button>
        }
      >
        {selected && (
          <div className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-3 rounded-control border border-line bg-canvas/50 p-3">
              <div>
                <span className="text-muted">Title:</span>
                <p className="font-semibold text-ink">{selected.title}</p>
              </div>
              <div>
                <span className="text-muted">Status:</span>
                <p className="font-semibold uppercase text-ink">{selected.status}</p>
              </div>
              <div>
                <span className="text-muted">Audience:</span>
                <p className="font-semibold text-ink">
                  {formatAudienceLabel(selected.audience_type, isNe)} (
                  {selected.recipient_count})
                </p>
              </div>
              <div>
                <span className="text-muted">Channels:</span>
                <p className="font-semibold uppercase text-ink">
                  {(selected.channels ?? []).join(", ")}
                </p>
              </div>
              <div className="col-span-2">
                <span className="text-muted">Delivery Summary:</span>
                <p className="font-semibold text-ink">
                  In-App: {selected.in_app_sent} · SMS: {selected.sms_sent} ·
                  Email: {selected.email_sent} · Failed: {selected.failed_count}
                </p>
              </div>
            </div>

            <div className="space-y-1">
              <p className="font-semibold text-ink">
                {selected.title_ne}
                {selected.title_en ? ` / ${selected.title_en}` : ""}
              </p>
              <div className="rounded-control border border-line bg-canvas/40 p-3 whitespace-pre-wrap text-ink">
                {selected.message_ne}
              </div>
              {selected.message_en && (
                <div className="rounded-control border border-line bg-canvas/40 p-3 whitespace-pre-wrap text-muted">
                  {selected.message_en}
                </div>
              )}
            </div>
          </div>
        )}
      </Dialog>
    </div>
  );
}

function formatAudienceLabel(audienceType: string, isNe: boolean): string {
  switch (audienceType) {
    case "all_farmers":
      return isNe ? "सबै किसान" : "All Farmers";
    case "selected_farmers":
    case "farmers":
      return isNe ? "छानिएका किसान" : "Selected Farmers";
    case "staff":
      return isNe ? "स्टाफ" : "Staff";
    case "roles":
      return isNe ? "भूमिकाहरू" : "User Roles";
    default:
      return audienceType;
  }
}

function SummaryCard({
  label,
  value,
  tone = "default",
}: {
  label: string;
  value: string;
  tone?: "default" | "brand";
}) {
  return (
    <Card className="border border-line bg-surface p-4">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">
        {label}
      </p>
      <p
        className={`mt-1 text-lg font-bold ${
          tone === "brand" ? "text-brand-800" : "text-ink"
        }`}
      >
        {value}
      </p>
    </Card>
  );
}
