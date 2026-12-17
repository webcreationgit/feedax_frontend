"use client";

import { Eye, RotateCcw } from "lucide-react";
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

import { retryEmailLogAction } from "./actions";
import type { EmailLogRow, EmailLogSummary, PaginatedLogsResult } from "./types";

export function EmailLogsView({
  result,
  query,
}: {
  result: PaginatedLogsResult<EmailLogRow, EmailLogSummary>;
  query: Record<string, string>;
}) {
  const { locale } = useTranslation();
  const isNe = locale === "ne";
  const toast = useToast();
  const router = useRouter();

  const [selected, setSelected] = useState<EmailLogRow | null>(null);
  const [retryingId, setRetryingId] = useState<number | null>(null);

  async function handleRetry(row: EmailLogRow) {
    setRetryingId(row.id);
    const res = await retryEmailLogAction(row.id);
    setRetryingId(null);
    if (res.success) {
      toast.success(res.message);
      router.refresh();
    } else {
      toast.error(res.message);
    }
  }

  const s = result.summary;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={isNe ? "सूचनाहरू" : "Notifications"}
        title={isNe ? "इमेल लगहरू (Email Logs)" : "Email Logs"}
        description={
          isNe
            ? "इमेल डेलिभरी इतिहास र पुनः प्रयास व्यवस्थापन। भरपर्दो वेबहुक पुष्टि नभएसम्म मेल ट्रान्सपोर्टले स्वीकार गरेको स्थितिलाई 'Transport Accepted' को रूपमा इमानदारीपूर्वक देखाइन्छ।"
            : "Centralized email dispatch history with eligible retries. Transport acceptance is never overstated as inbox delivery or open confirmation unless confirmed by a provider."
        }
        actions={
          <Link
            href="/admin/settings/notifications"
            className="inline-flex items-center rounded-control border border-line bg-surface px-3 py-1.5 text-xs font-semibold text-ink hover:border-brand-700"
          >
            {isNe ? "इमेल कन्फिगरेसन" : "Email Configuration"}
          </Link>
        }
      />

      {s && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Card className="border border-line bg-surface p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">
              {isNe ? "कुल इमेल" : "Total Emails"}
            </p>
            <p className="mt-1 text-lg font-bold text-ink">
              {formatNumber(s.total, locale)}
            </p>
          </Card>
          <Card className="border border-line bg-surface p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">
              {isNe ? "पठाइएको (ट्रान्सपोर्ट स्वीकृत)" : "Sent (Transport Accepted)"}
            </p>
            <p className="mt-1 text-lg font-bold text-brand-800">
              {formatNumber(s.sent_accepted + s.confirmed_delivered, locale)}
            </p>
          </Card>
          <Card className="border border-line bg-surface p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">
              {isNe ? "पर्खाइमा (Pending)" : "Queued / Pending"}
            </p>
            <p className="mt-1 text-lg font-bold text-ink">
              {formatNumber(s.pending, locale)}
            </p>
          </Card>
          <Card className="border border-line bg-surface p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">
              {isNe ? "असफल (पुनः प्रयास योग्य)" : "Failed (Retryable)"}
            </p>
            <p className="mt-1 text-lg font-bold text-ink">
              {formatNumber(s.failed, locale)} ({formatNumber(s.retryable_failed, locale)})
            </p>
          </Card>
        </div>
      )}

      <Card className="border border-line bg-surface p-4">
        <AdminFilters
          action="/admin/notifications/email-logs"
          resetHref="/admin/notifications/email-logs"
        >
          <AdminFilterField label={isNe ? "खोज्नुहोस्" : "Search"} htmlFor="em-q">
            <Input
              id="em-q"
              name="q"
              defaultValue={query.q ?? ""}
              placeholder={
                isNe
                  ? "इमेल, प्राप्तकर्ता, विषय, टेम्प्लेट..."
                  : "Email, recipient, subject, template..."
              }
              className="w-60"
            />
          </AdminFilterField>

          <AdminFilterField label={isNe ? "स्थिति" : "Status"} htmlFor="em-status">
            <Select id="em-status" name="status" defaultValue={query.status ?? ""}>
              <option value="">{isNe ? "सबै" : "All"}</option>
              <option value="sent">Sent (Transport Accepted)</option>
              <option value="delivered">Confirmed Delivered</option>
              <option value="queued">Queued</option>
              <option value="failed">Failed</option>
            </Select>
          </AdminFilterField>

          <AdminFilterField
            label={isNe ? "मेल प्रदायक" : "Provider"}
            htmlFor="em-prov"
          >
            <Select
              id="em-prov"
              name="provider"
              defaultValue={query.provider ?? ""}
            >
              <option value="">{isNe ? "सबै" : "All"}</option>
              <option value="log">Local Log</option>
              <option value="smtp">SMTP</option>
              <option value="ses">Amazon SES</option>
              <option value="sendmail">Sendmail</option>
            </Select>
          </AdminFilterField>

          <AdminFilterField label={isNe ? "देखि" : "From"} htmlFor="em-from">
            <Input
              id="em-from"
              name="from"
              type="date"
              defaultValue={query.from ?? ""}
            />
          </AdminFilterField>

          <AdminFilterField label={isNe ? "सम्म" : "To"} htmlFor="em-to">
            <Input id="em-to" name="to" type="date" defaultValue={query.to ?? ""} />
          </AdminFilterField>

          <AdminFilterField label={isNe ? "क्रमबद्ध" : "Sort"} htmlFor="em-sort">
            <Select id="em-sort" name="sort_by" defaultValue={query.sort_by ?? "id"}>
              <option value="id">Newest First</option>
              <option value="sent_at">Sent Date</option>
              <option value="status">Status</option>
            </Select>
          </AdminFilterField>
        </AdminFilters>
      </Card>

      <Card padded={false} className="overflow-hidden border border-line bg-surface">
        {result.rows.length === 0 ? (
          <div className="p-6">
            <EmptyState
              compact
              title={
                isNe
                  ? "यी फिल्टरसँग मिल्ने कुनै इमेल लग छैन।"
                  : "No email delivery logs match these filters."
              }
            />
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-line bg-canvas text-xs font-semibold uppercase tracking-wide text-muted">
                    <th className="px-4 py-3">{isNe ? "प्राप्तकर्ता र इमेल" : "Recipient & Email"}</th>
                    <th className="px-4 py-3">{isNe ? "विषय र टेम्प्लेट" : "Subject & Template"}</th>
                    <th className="px-4 py-3">{isNe ? "प्रकार / प्रदायक" : "Type / Provider"}</th>
                    <th className="px-4 py-3">{isNe ? "डेलिभरी स्थिति" : "Delivery Status"}</th>
                    <th className="px-4 py-3">{isNe ? "पठाइएको मिति" : "Sent Date & Ref"}</th>
                    <th className="px-4 py-3 text-right">{isNe ? "कार्य" : "Actions"}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {result.rows.map((row) => (
                    <tr key={row.id} className="align-top hover:bg-canvas/40">
                      <td className="px-4 py-3">
                        <div className="font-semibold text-ink">
                          {row.recipient_name || "—"}
                        </div>
                        <div className="font-mono text-xs text-muted">{row.email}</div>
                      </td>
                      <td className="max-w-sm px-4 py-3">
                        <div className="font-semibold text-ink">{row.subject}</div>
                        {row.template_key && (
                          <code className="font-mono text-[11px] text-muted">
                            {row.template_key}
                          </code>
                        )}
                        {row.error_message && (
                          <p className="mt-0.5 line-clamp-1 text-xs text-danger-600">
                            {row.error_message}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <Badge tone="neutral">
                          {row.notification_type || "notification"}
                        </Badge>
                        <div className="mt-1 font-mono uppercase text-muted">
                          {row.provider}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <EmailStatusBadge stage={row.delivery_stage} isNe={isNe} />
                      </td>
                      <td className="px-4 py-3 text-xs text-muted">
                        <div>
                          {row.sent_at
                            ? formatDateTime(row.sent_at, locale)
                            : row.created_at
                              ? formatDateTime(row.created_at, locale)
                              : "—"}
                        </div>
                        {row.provider_reference && (
                          <div className="font-mono text-[11px]">
                            Ref: {row.provider_reference}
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
                          {row.can_retry && (
                            <Button
                              type="button"
                              size="sm"
                              variant="secondary"
                              loading={retryingId === row.id}
                              onClick={() => void handleRetry(row)}
                            >
                              <RotateCcw className="mr-1 size-3.5" aria-hidden="true" />
                              {isNe ? "पुनः प्रयास" : "Retry"}
                            </Button>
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
                basePath="/admin/notifications/email-logs"
                query={query}
                page={result.page}
                lastPage={result.lastPage}
                total={result.total}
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
            ? `${isNe ? "इमेल लग विवरण" : "Email Log Details"} #${selected.id}`
            : "Email Details"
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
                <span className="text-muted">Recipient:</span>
                <p className="font-semibold text-ink">
                  {selected.recipient_name || "—"} ({selected.email})
                </p>
              </div>
              <div>
                <span className="text-muted">Transport & Reference:</span>
                <p className="font-mono font-semibold uppercase text-ink">
                  {selected.provider} · {selected.provider_reference || "—"}
                </p>
              </div>
              <div>
                <span className="text-muted">Template & Type:</span>
                <p className="font-semibold text-ink">
                  {selected.template_key || "—"} ({selected.notification_type || "email"})
                </p>
              </div>
              <div>
                <span className="text-muted">Delivery Status:</span>
                <div className="mt-0.5">
                  <EmailStatusBadge stage={selected.delivery_stage} isNe={isNe} />
                </div>
              </div>
            </div>

            <div className="space-y-1">
              <p className="font-semibold text-ink">Subject: {selected.subject}</p>
              <div className="rounded-control border border-line bg-canvas/40 p-3.5 whitespace-pre-wrap text-ink">
                {selected.body}
              </div>
            </div>

            {selected.error_message && (
              <div className="rounded-control border border-danger-200 bg-danger-50 p-3 text-danger-700">
                <strong>Failure Reason:</strong> {selected.error_message}
              </div>
            )}
          </div>
        )}
      </Dialog>
    </div>
  );
}

function EmailStatusBadge({
  stage,
  isNe,
}: {
  stage: EmailLogRow["delivery_stage"];
  isNe: boolean;
}) {
  if (stage === "confirmed_delivered") {
    return (
      <Badge tone="success">
        {isNe ? "डेलिभरी पुष्टि" : "Confirmed Delivered"}
      </Badge>
    );
  }
  if (stage === "transport_accepted") {
    return (
      <Badge tone="info">
        {isNe ? "पठाइएको (स्वीकृत)" : "Sent (Transport Accepted)"}
      </Badge>
    );
  }
  if (stage === "failed") {
    return <Badge tone="danger">{isNe ? "असफल" : "Failed"}</Badge>;
  }
  return <Badge tone="warning">{isNe ? "लाममा" : "Queued"}</Badge>;
}
