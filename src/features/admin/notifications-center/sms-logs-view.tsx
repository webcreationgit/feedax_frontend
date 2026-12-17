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

import { retrySmsLogAction } from "./actions";
import type { PaginatedLogsResult, SmsLogRow, SmsLogSummary } from "./types";

export function SmsLogsView({
  result,
  query,
}: {
  result: PaginatedLogsResult<SmsLogRow, SmsLogSummary>;
  query: Record<string, string>;
}) {
  const { locale } = useTranslation();
  const isNe = locale === "ne";
  const toast = useToast();
  const router = useRouter();

  const [selected, setSelected] = useState<SmsLogRow | null>(null);
  const [retryingId, setRetryingId] = useState<number | null>(null);

  async function handleRetry(row: SmsLogRow) {
    setRetryingId(row.id);
    const res = await retrySmsLogAction(row.id);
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
        title={isNe ? "SMS लगहरू (SMS Logs)" : "SMS Logs"}
        description={
          isNe
            ? "नेपाल (Sparrow SMS) र भारत (Twilio) मार्फत पठाइएका सबै SMS हरूको स्वीकृति, पुष्टि भएको डेलिभरी, लागत र पुनः प्रयास इतिहास। सुरक्षाका लागि OTP कोडहरू गोप्य राखिन्छन्।"
            : "Centralized SMS delivery ledger distinguishing provider acceptance from confirmed delivery, with OTP masking, segment/cost tracking, and eligible retries."
        }
        actions={
          <Link
            href="/admin/settings/notifications"
            className="inline-flex items-center rounded-control border border-line bg-surface px-3 py-1.5 text-xs font-semibold text-ink hover:border-brand-700"
          >
            {isNe ? "SMS प्लेटफर्म सेटिङ" : "SMS Platform Settings"}
          </Link>
        }
      />

      {s && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <StatCard label={isNe ? "कुल SMS" : "Total SMS"} value={formatNumber(s.total, locale)} />
          <StatCard
            label={isNe ? "प्रदायकद्वारा स्वीकृत" : "Accepted by Provider"}
            value={formatNumber(s.provider_accepted, locale)}
            hint={isNe ? "गेटवेले स्वीकार गरेको" : "Gateway accepted"}
          />
          <StatCard
            label={isNe ? "डेलिभरी पुष्टि" : "Confirmed Delivered"}
            value={formatNumber(s.confirmed_delivered, locale)}
            tone="brand"
          />
          <StatCard
            label={isNe ? "पेन्डिङ / असफल" : "Pending / Failed"}
            value={`${formatNumber(s.pending, locale)} / ${formatNumber(s.failed, locale)}`}
            hint={
              s.retryable_failed > 0
                ? `${s.retryable_failed} retryable`
                : undefined
            }
          />
          <StatCard
            label={isNe ? "सेग्मेन्ट र कुल लागत" : "Segments & Est. Cost"}
            value={formatNumber(s.total_segments, locale)}
            hint={s.cost_totals?.map(({ amount, currency, source }) =>
              [currency, amount.toFixed(4), source === "estimate" ? "(est.)" : ""].filter(Boolean).join(" "),
            ).join(" · ")}
          />
        </div>
      )}

      <Card className="border border-line bg-surface p-4">
        <AdminFilters
          action="/admin/notifications/sms-logs"
          resetHref="/admin/notifications/sms-logs"
        >
          <AdminFilterField label={isNe ? "खोज्नुहोस्" : "Search"} htmlFor="sms-q">
            <Input
              id="sms-q"
              name="q"
              defaultValue={query.q ?? ""}
              placeholder={
                isNe
                  ? "मोबाइल, नाम, किसान कोड, सन्दर्भ..."
                  : "Mobile, recipient, code, ref..."
              }
              className="w-56"
            />
          </AdminFilterField>

          <AdminFilterField label={isNe ? "स्थिति" : "Status"} htmlFor="sms-status">
            <Select id="sms-status" name="status" defaultValue={query.status ?? ""}>
              <option value="">{isNe ? "सबै" : "All"}</option>
              <option value="sent">Accepted by Provider</option>
              <option value="delivered">Confirmed Delivered</option>
              <option value="queued">Queued / Pending</option>
              <option value="failed">Failed</option>
            </Select>
          </AdminFilterField>

          <AdminFilterField label={isNe ? "देश" : "Country"} htmlFor="sms-country">
            <Select
              id="sms-country"
              name="country_code"
              defaultValue={query.country_code ?? ""}
            >
              <option value="">{isNe ? "सबै देश" : "All"}</option>
              <option value="NP">Nepal (NP)</option>
              <option value="IN">India (IN)</option>
            </Select>
          </AdminFilterField>

          <AdminFilterField label={isNe ? "प्रदायक" : "Provider"} htmlFor="sms-prov">
            <Select id="sms-prov" name="provider" defaultValue={query.provider ?? ""}>
              <option value="">{isNe ? "सबै" : "All"}</option>
              <option value="sparrow">Sparrow SMS</option>
              <option value="twilio">Twilio</option>
              <option value="log">Local Log</option>
            </Select>
          </AdminFilterField>

          <AdminFilterField label={isNe ? "प्रकार" : "Type"} htmlFor="sms-purpose">
            <Select id="sms-purpose" name="purpose" defaultValue={query.purpose ?? ""}>
              <option value="">{isNe ? "सबै" : "All"}</option>
              <option value="otp">OTP / Verification</option>
              <option value="notification">Notification / Broadcast</option>
              <option value="farm_report">15-Day Farm Report</option>
              <option value="test">Test SMS</option>
            </Select>
          </AdminFilterField>

          <AdminFilterField label={isNe ? "देखि" : "From"} htmlFor="sms-from">
            <Input
              id="sms-from"
              name="from"
              type="date"
              defaultValue={query.from ?? ""}
            />
          </AdminFilterField>

          <AdminFilterField label={isNe ? "सम्म" : "To"} htmlFor="sms-to">
            <Input id="sms-to" name="to" type="date" defaultValue={query.to ?? ""} />
          </AdminFilterField>

          <AdminFilterField label={isNe ? "क्रमबद्ध" : "Sort"} htmlFor="sms-sort">
            <Select
              id="sms-sort"
              name="sort_by"
              defaultValue={query.sort_by ?? "id"}
            >
              <option value="id">Newest First</option>
              <option value="sent_at">Sent Date</option>
              <option value="cost">Cost</option>
              <option value="segment_count">Segments</option>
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
                  ? "यी फिल्टरसँग मिल्ने कुनै SMS लग छैन।"
                  : "No SMS logs match these filters."
              }
            />
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-line bg-canvas text-xs font-semibold uppercase tracking-wide text-muted">
                    <th className="px-4 py-3">{isNe ? "प्राप्तकर्ता र मोबाइल" : "Recipient & Mobile"}</th>
                    <th className="px-4 py-3">{isNe ? "देश / प्रदायक" : "Country / Provider"}</th>
                    <th className="px-4 py-3">{isNe ? "प्रकार र सन्देश" : "Type & Message"}</th>
                    <th className="px-4 py-3">{isNe ? "डेलिभरी स्थिति" : "Delivery Status"}</th>
                    <th className="px-4 py-3">{isNe ? "सेग्मेन्ट / लागत" : "Segments / Cost"}</th>
                    <th className="px-4 py-3">{isNe ? "पठाइएको / डेलिभर समय" : "Sent / Delivered"}</th>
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
                        <div className="font-mono text-xs text-muted">
                          {row.mobile}
                          {row.farmer_code ? ` · ${row.farmer_code}` : ""}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <div className="flex flex-wrap items-center gap-1">
                          {row.country_code && (
                            <Badge tone="neutral">{row.country_code}</Badge>
                          )}
                          <span className="font-semibold uppercase text-ink">
                            {row.provider}
                          </span>
                        </div>
                        {row.provider_reference && (
                          <div className="mt-0.5 font-mono text-[11px] text-muted">
                            Ref: {row.provider_reference}
                          </div>
                        )}
                      </td>
                      <td className="max-w-xs px-4 py-3 text-xs">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge tone="info">{row.purpose || "sms"}</Badge>
                          {row.template_key && (
                            <code className="font-mono text-[11px] text-muted">
                              {row.template_key}
                            </code>
                          )}
                        </div>
                        <p className="mt-1 line-clamp-2 text-ink/90">{row.message}</p>
                        {row.error_message && (
                          <p className="mt-0.5 line-clamp-1 text-danger-600">
                            {row.error_message}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <SmsDeliveryBadge stage={row.delivery_stage} isNe={isNe} />
                      </td>
                      <td className="px-4 py-3 text-xs text-ink">
                        <div>{row.segment_count} seg</div>
                        <div className="text-muted">
                          {formatSmsCost(row)}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-muted">
                        <div>
                          Sent:{" "}
                          {row.sent_at
                            ? formatDateTime(row.sent_at, locale)
                            : row.created_at
                              ? formatDateTime(row.created_at, locale)
                              : "—"}
                        </div>
                        {row.delivered_at && (
                          <div className="text-brand-800">
                            Delivered: {formatDateTime(row.delivered_at, locale)}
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
                basePath="/admin/notifications/sms-logs"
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
            ? `${isNe ? "SMS लग विवरण" : "SMS Log Details"} #${selected.id}`
            : "SMS Details"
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
                  {selected.recipient_name || "—"} ({selected.mobile})
                </p>
              </div>
              <div>
                <span className="text-muted">Country & Provider:</span>
                <p className="font-semibold uppercase text-ink">
                  {selected.country_code || "—"} · {selected.provider}
                </p>
              </div>
              <div>
                <span className="text-muted">Template / Type:</span>
                <p className="font-semibold text-ink">
                  {selected.template_key || "—"} ({selected.purpose || "sms"})
                </p>
              </div>
              <div>
                <span className="text-muted">Delivery Status:</span>
                <div className="mt-0.5">
                  <SmsDeliveryBadge stage={selected.delivery_stage} isNe={isNe} />
                </div>
              </div>
              <div>
                <span className="text-muted">Segments / Cost / Attempts:</span>
                <p className="font-semibold text-ink">
                  {selected.segment_count} seg ·{" "}
                  {formatSmsCost(selected)} ·{" "}
                  {selected.attempts} attempt(s)
                </p>
              </div>
              <div>
                <span className="text-muted">Provider Reference:</span>
                <p className="font-mono text-ink">
                  {selected.provider_reference || "—"}
                </p>
              </div>
            </div>

            <div className="space-y-1">
              <p className="font-semibold text-ink">
                {isNe ? "सन्देश (OTP गोप्य राखिएको):" : "Message Content (OTP Redacted):"}
              </p>
              <div className="rounded-control border border-line bg-canvas/40 p-3 whitespace-pre-wrap text-ink">
                {selected.message}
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

function SmsDeliveryBadge({
  stage,
  isNe,
}: {
  stage: SmsLogRow["delivery_stage"];
  isNe: boolean;
}) {
  if (stage === "confirmed_delivered") {
    return (
      <Badge tone="success">
        {isNe ? "डेलिभरी पुष्टि" : "Confirmed Delivered"}
      </Badge>
    );
  }
  if (stage === "provider_accepted") {
    return (
      <Badge tone="info">
        {isNe ? "प्रदायकद्वारा स्वीकृत" : "Accepted by Provider"}
      </Badge>
    );
  }
  if (stage === "failed") {
    return <Badge tone="danger">{isNe ? "असफल" : "Failed"}</Badge>;
  }
  return <Badge tone="warning">{isNe ? "लाममा" : "Queued"}</Badge>;
}

function StatCard({
  label,
  value,
  hint,
  tone = "default",
}: {
  label: string;
  value: string;
  hint?: string;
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
      {hint && <p className="mt-0.5 text-[11px] text-muted">{hint}</p>}
    </Card>
  );
}

function formatSmsCost(row: SmsLogRow) {
  if (row.cost === null) return "—";
  const currency = row.provider_response?.currency;
  const estimated = row.provider_response?.cost_source === "estimate";
  return [typeof currency === "string" ? currency : "", row.cost.toFixed(4), estimated ? "(est.)" : ""]
    .filter(Boolean)
    .join(" ");
}
