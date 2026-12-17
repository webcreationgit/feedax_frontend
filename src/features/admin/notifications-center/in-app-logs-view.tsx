"use client";

import { CheckCheck, Eye } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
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
import { queryKeys } from "@/lib/query/query-keys";

import {
  markAllNotificationsReadAction,
  markNotificationReadAction,
} from "./actions";
import type {
  AdminSentNotification,
  InAppLogSummary,
  PaginatedLogsResult,
} from "./types";

export function InAppLogsView({
  result,
  query,
}: {
  result: PaginatedLogsResult<AdminSentNotification, InAppLogSummary>;
  query: Record<string, string>;
}) {
  const { locale } = useTranslation();
  const isNe = locale === "ne";
  const toast = useToast();
  const router = useRouter();
  const queryClient = useQueryClient();

  const [selected, setSelected] = useState<AdminSentNotification | null>(null);
  const [markingAll, setMarkingAll] = useState(false);

  const summary = result.summary;
  const isAllScope = summary?.scope === "all";

  async function handleMarkAllOwnRead() {
    setMarkingAll(true);
    const res = await markAllNotificationsReadAction();
    setMarkingAll(false);
    if (res.success) {
      toast.success(res.message);
      void queryClient.invalidateQueries({ queryKey: queryKeys.admin.notificationsRoot });
      router.refresh();
    } else {
      toast.error(res.message);
    }
  }

  async function handleMarkSingleRead(id: number) {
    const res = await markNotificationReadAction(id);
    if (res.success) {
      toast.success(res.message);
      void queryClient.invalidateQueries({ queryKey: queryKeys.admin.notificationsRoot });
      router.refresh();
    } else {
      toast.error(res.message);
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={isNe ? "सूचनाहरू" : "Notifications"}
        title={isNe ? "इन-एप लगहरू (In-App Logs)" : "In-App Logs"}
        description={
          isAllScope
            ? isNe
              ? "सम्पूर्ण प्लेटफर्ममा पठाइएका इन-एप सूचनाहरूको श्रेणी, स्रोत मोड्युल, पठन स्थिति र सम्बन्धित स्रोत इतिहास।"
              : "Centralized in-app notification history across recipients, categories, source modules, and read statuses."
            : isNe
              ? "तपाईंको खाताका लागि अधिकृत इन-एप सूचना इतिहास र पठन स्थिति।"
              : "Authorized in-app notification history and read status for your account."
        }
        actions={
          <Button
            type="button"
            size="sm"
            variant="secondary"
            loading={markingAll}
            onClick={() => void handleMarkAllOwnRead()}
          >
            <CheckCheck className="mr-1.5 size-4" aria-hidden="true" />
            {isNe ? "मेरा नपढिएका पढिएको चिन्ह लगाउनुहोस्" : "Mark My Unread as Read"}
          </Button>
        }
      />

      {summary && (
        <div className="grid gap-3 sm:grid-cols-3">
          <Card className="border border-line bg-surface p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">
              {isNe ? "कुल इन-एप सूचना" : "Total In-App Notifications"}
            </p>
            <p className="mt-1 text-lg font-bold text-ink">
              {formatNumber(summary.total, locale)}
            </p>
          </Card>
          <Card className="border border-line bg-surface p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">
              {isNe ? "नपढिएको (Unread)" : "Unread"}
            </p>
            <p className="mt-1 text-lg font-bold text-brand-800">
              {formatNumber(summary.unread, locale)}
            </p>
          </Card>
          <Card className="border border-line bg-surface p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">
              {isNe ? "पढिएको (Read)" : "Read"}
            </p>
            <p className="mt-1 text-lg font-bold text-ink">
              {formatNumber(summary.read, locale)}
            </p>
          </Card>
        </div>
      )}

      <Card className="border border-line bg-surface p-4">
        <AdminFilters
          action="/admin/notifications/in-app-logs"
          resetHref="/admin/notifications/in-app-logs"
        >
          <AdminFilterField label={isNe ? "खोज्नुहोस्" : "Search"} htmlFor="inapp-q">
            <Input
              id="inapp-q"
              name="q"
              defaultValue={query.q ?? ""}
              placeholder={
                isNe
                  ? "शीर्षक, सन्देश, प्राप्तकर्ता..."
                  : "Title, content, recipient..."
              }
              className="w-56"
            />
          </AdminFilterField>

          <AdminFilterField
            label={isNe ? "पठन स्थिति" : "Read Status"}
            htmlFor="inapp-read"
          >
            <Select
              id="inapp-read"
              name="read_status"
              defaultValue={query.read_status ?? ""}
            >
              <option value="">{isNe ? "सबै" : "All"}</option>
              <option value="unread">Unread</option>
              <option value="read">Read</option>
            </Select>
          </AdminFilterField>

          <AdminFilterField
            label={isNe ? "श्रेणी" : "Category"}
            htmlFor="inapp-cat"
          >
            <Select
              id="inapp-cat"
              name="category"
              defaultValue={query.category ?? ""}
            >
              <option value="">{isNe ? "सबै" : "All"}</option>
              <option value="broadcast">Broadcast</option>
              <option value="registration">Registration</option>
              <option value="welcome">Welcome</option>
              <option value="subscription">Subscription</option>
              <option value="payment">Payment</option>
              <option value="health">Health & Vaccination</option>
              <option value="reproduction">Reproduction</option>
              <option value="veterinary">Veterinary</option>
              <option value="support">Support</option>
              <option value="report">Farm Report</option>
            </Select>
          </AdminFilterField>

          <AdminFilterField
            label={isNe ? "स्रोत मोड्युल" : "Source Module"}
            htmlFor="inapp-src"
          >
            <Select
              id="inapp-src"
              name="source_module"
              defaultValue={query.source_module ?? ""}
            >
              <option value="">{isNe ? "सबै" : "All"}</option>
              <option value="broadcast">Broadcast</option>
              <option value="farmers">Farmers</option>
              <option value="subscriptions">Subscriptions</option>
              <option value="animal_health">Animal Health</option>
              <option value="reproduction">Reproduction</option>
              <option value="veterinary">Veterinary</option>
              <option value="support">Support</option>
              <option value="sms_reports">15-Day Reports</option>
            </Select>
          </AdminFilterField>

          <AdminFilterField label={isNe ? "देखि" : "From"} htmlFor="inapp-from">
            <Input
              id="inapp-from"
              name="from"
              type="date"
              defaultValue={query.from ?? ""}
            />
          </AdminFilterField>

          <AdminFilterField label={isNe ? "सम्म" : "To"} htmlFor="inapp-to">
            <Input id="inapp-to" name="to" type="date" defaultValue={query.to ?? ""} />
          </AdminFilterField>

          <AdminFilterField label={isNe ? "क्रमबद्ध" : "Sort"} htmlFor="inapp-sort">
            <Select
              id="inapp-sort"
              name="sort_by"
              defaultValue={query.sort_by ?? "id"}
            >
              <option value="id">Newest First</option>
              <option value="read_at">Read Date</option>
              <option value="category">Category</option>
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
                  ? "कुनै इन-एप सूचना भेटिएन।"
                  : "No in-app notifications match these filters."
              }
            />
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-line bg-canvas text-xs font-semibold uppercase tracking-wide text-muted">
                    {isAllScope && (
                      <th className="px-4 py-3">{isNe ? "प्राप्तकर्ता" : "Recipient"}</th>
                    )}
                    <th className="px-4 py-3">{isNe ? "शीर्षक र सामग्री" : "Title & Content"}</th>
                    <th className="px-4 py-3">{isNe ? "श्रेणी / मोड्युल" : "Category & Module"}</th>
                    <th className="px-4 py-3">{isNe ? "सम्बन्धित स्रोत" : "Related Resource"}</th>
                    <th className="px-4 py-3">{isNe ? "स्थिति र मिति" : "Read Status & Dates"}</th>
                    <th className="px-4 py-3 text-right">{isNe ? "कार्य" : "Actions"}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {result.rows.map((row) => (
                    <tr key={row.id} className="align-top hover:bg-canvas/40">
                      {isAllScope && (
                        <td className="px-4 py-3">
                          <div className="font-semibold text-ink">
                            {row.recipient?.name || "—"}
                          </div>
                          <div className="font-mono text-xs text-muted">
                            {row.recipient?.mobile || ""}
                            {row.recipient?.farmer_code
                              ? ` · ${row.recipient.farmer_code}`
                              : ""}
                          </div>
                        </td>
                      )}
                      <td className="max-w-md px-4 py-3">
                        <div className="font-semibold text-ink">{row.title || "—"}</div>
                        <p className="mt-0.5 line-clamp-2 text-xs text-muted">
                          {row.message || "—"}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <Badge tone="info">{row.category || "general"}</Badge>
                        <div className="mt-1 font-mono text-[11px] text-muted">
                          {row.source_module || "system"}
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-muted">
                        {row.related_entity_type && row.related_entity_id
                          ? `${row.related_entity_type} #${row.related_entity_id}`
                          : "—"}
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <Badge tone={row.read_at ? "neutral" : "brand"}>
                          {row.read_at
                            ? isNe
                              ? "पढिएको"
                              : "Read"
                            : isNe
                              ? "नपढिएको"
                              : "Unread"}
                        </Badge>
                        <div className="mt-1 text-muted">
                          Created:{" "}
                          {row.created_at
                            ? formatDateTime(row.created_at, locale)
                            : "—"}
                        </div>
                        {row.read_at && (
                          <div className="text-muted">
                            Read: {formatDateTime(row.read_at, locale)}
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
                          {!isAllScope && !row.read_at && (
                            <Button
                              type="button"
                              size="sm"
                              variant="secondary"
                              onClick={() => void handleMarkSingleRead(row.id)}
                            >
                              {isNe ? "पढियो" : "Mark Read"}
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
                basePath="/admin/notifications/in-app-logs"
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
        title={selected?.title || (isNe ? "इन-एप सूचना विवरण" : "In-App Notification Details")}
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
                  {selected.recipient?.name || "Current Account"}{" "}
                  {selected.recipient?.mobile ? `(${selected.recipient.mobile})` : ""}
                </p>
              </div>
              <div>
                <span className="text-muted">Category & Source Module:</span>
                <p className="font-semibold text-ink">
                  {selected.category || "general"} · {selected.source_module || "system"}
                </p>
              </div>
              <div>
                <span className="text-muted">Created At:</span>
                <p className="font-semibold text-ink">
                  {selected.created_at
                    ? formatDateTime(selected.created_at, locale)
                    : "—"}
                </p>
              </div>
              <div>
                <span className="text-muted">Read Status:</span>
                <p className="font-semibold text-ink">
                  {selected.read_at
                    ? `Read (${formatDateTime(selected.read_at, locale)})`
                    : "Unread"}
                </p>
              </div>
              <div className="col-span-2">
                <span className="text-muted">Related Resource:</span>
                <p className="font-mono text-ink">
                  {selected.related_entity_type && selected.related_entity_id
                    ? `${selected.related_entity_type} #${selected.related_entity_id}`
                    : "None"}
                </p>
              </div>
            </div>

            <div className="rounded-control border border-line bg-canvas/40 p-3.5 whitespace-pre-wrap text-ink">
              {selected.message}
            </div>
          </div>
        )}
      </Dialog>
    </div>
  );
}
