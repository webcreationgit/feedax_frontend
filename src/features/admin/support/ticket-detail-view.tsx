"use client";

import { ArrowLeft, Send } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState, useTransition } from "react";

import { Alert } from "@/components/ui/alert";
import { Button, buttonStyles } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { RestronpStatusPill, statusToneForValue } from "@/features/admin/restronp-ui";
import type { AdminActionResult } from "@/features/admin/types";
import { dashboardLabel } from "@/features/dashboard/labels";
import { useTranslation } from "@/hooks/use-translation";
import { formatDateTime } from "@/lib/i18n/format";
import { cn } from "@/utils/cn";

import {
  replySupportTicketAction,
  triageSupportTicketAction,
  updateSupportTicketAction,
} from "./actions";
import type { AdminSupportMessage, AdminSupportTicket } from "./types";

const ticketStatuses = ["open", "in_progress", "resolved", "closed"] as const;
const ticketPriorities = ["low", "normal", "high", "urgent"] as const;

export function TicketDetailView({
  ticket,
  messages,
  staffOptions = [],
}: {
  ticket: AdminSupportTicket;
  messages: AdminSupportMessage[];
  staffOptions?: Array<{ user: { id: number; name: string } | null; employee_code: string }>;
}) {
  const { t, locale } = useTranslation();
  const router = useRouter();
  const [nextStatus, setNextStatus] = useState(ticket.status);
  const [statusMsg, setStatusMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  const boundReply = replySupportTicketAction.bind(null, ticket.id);
  const boundTriage = triageSupportTicketAction.bind(null, ticket.id);
  const [replyState, replyAction, replyPending] = useActionState<
    AdminActionResult | null,
    FormData
  >(boundReply, null);
  const [triageState, triageAction, triagePending] = useActionState<
    AdminActionResult | null,
    FormData
  >(async (prev, fd) => {
    const res = await boundTriage(prev, fd);
    if (res.success) router.refresh();
    return res;
  }, null);

  useEffect(() => {
    if (replyState?.success) {
      router.refresh();
    }
  }, [replyState?.success, router]);

  const handleStatusChange = () => {
    setStatusMsg(null);
    startTransition(async () => {
      const res = await updateSupportTicketAction(ticket.id, nextStatus);
      setStatusMsg({ ok: res.success, text: res.message });
      if (res.success) router.refresh();
    });
  };

  return (
    <div className="space-y-5 font-['Nunito',sans-serif]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            href="/admin/support"
            className={cn(
              buttonStyles({ variant: "ghost", size: "icon" }),
              "size-9 rounded-lg border border-line bg-surface text-muted hover:text-ink",
            )}
            aria-label={t("common.back")}
          >
            <ArrowLeft className="size-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold text-ink">{ticket.subject}</h1>
              <span className="rounded border border-line bg-canvas px-2 py-0.5 font-mono text-xs text-muted">
                {ticket.ticket_number ?? `#${ticket.id}`}
              </span>
              <RestronpStatusPill
                label={ticket.status.replace(/_/g, " ")}
                tone={statusToneForValue(ticket.status)}
              />
            </div>
            <p className="text-xs text-muted">
              {ticket.farmer_code ?? `Farmer #${ticket.farmer_id}`} ·{" "}
              {dashboardLabel(t, "priority", ticket.priority)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Select
            value={nextStatus}
            onChange={(e) => setNextStatus(e.target.value)}
            aria-label={t("admin.columns.status")}
            className="w-40"
          >
            {ticketStatuses.map((s) => (
              <option key={s} value={s}>
                {s.replace(/_/g, " ")}
              </option>
            ))}
          </Select>
          <Button
            type="button"
            disabled={isPending}
            onClick={handleStatusChange}
            className="bg-brand-600 text-white hover:bg-brand-700"
          >
            {t("common.save")}
          </Button>
        </div>
      </div>

      {statusMsg && (
        <Alert tone={statusMsg.ok ? "success" : "danger"}>{statusMsg.text}</Alert>
      )}

      <Card className="border border-line bg-surface p-5">
        <h2 className="mb-3 text-sm font-bold text-ink">
          {t("admin.support.triageTitle")}
        </h2>
        {triageState && !triageState.success && (
          <Alert tone="danger" className="mb-3">
            {triageState.message}
          </Alert>
        )}
        <form action={triageAction} className="grid gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="triage_status"
              className="mb-1 block text-xs font-medium text-muted"
            >
              {t("admin.columns.status")}
            </label>
            <Select id="triage_status" name="status" defaultValue={ticket.status}>
              {ticketStatuses.map((s) => (
                <option key={s} value={s}>
                  {s.replace(/_/g, " ")}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <label
              htmlFor="triage_priority"
              className="mb-1 block text-xs font-medium text-muted"
            >
              {t("admin.columns.priority")}
            </label>
            <Select id="triage_priority" name="priority" defaultValue={ticket.priority}>
              {ticketPriorities.map((p) => (
                <option key={p} value={p}>
                  {dashboardLabel(t, "priority", p)}
                </option>
              ))}
            </Select>
          </div>
          {staffOptions.length > 0 && (
            <div>
              <label
                htmlFor="triage_assignee"
                className="mb-1 block text-xs font-medium text-muted"
              >
                {t("admin.columns.assignedTo")}
              </label>
              <Select
                id="triage_assignee"
                name="assigned_to_user_id"
                defaultValue={ticket.assigned_to_user_id ?? ""}
              >
                <option value="">{t("admin.support.unassigned")}</option>
                {staffOptions.map((staff) =>
                  staff.user ? (
                    <option key={staff.user.id} value={String(staff.user.id)}>
                      {staff.user.name} ({staff.employee_code})
                    </option>
                  ) : null,
                )}
              </Select>
            </div>
          )}
          <div className={staffOptions.length > 0 ? "" : "sm:col-span-2"}>
            <label
              htmlFor="triage_resolution"
              className="mb-1 block text-xs font-medium text-muted"
            >
              {t("admin.support.resolutionSummary")}
            </label>
            <Textarea
              id="triage_resolution"
              name="resolution_summary"
              rows={2}
              defaultValue={ticket.resolution_summary ?? ""}
              placeholder={t("admin.support.resolutionSummary")}
            />
          </div>
          <div className="sm:col-span-2 flex justify-end">
            <Button
              type="submit"
              size="sm"
              loading={triagePending}
              className="bg-brand-600 text-white hover:bg-brand-700"
            >
              {t("common.save")}
            </Button>
          </div>
        </form>
      </Card>

      {ticket.description && (
        <Card className="border border-line bg-surface p-5">
          <p className="text-sm leading-relaxed text-ink">{ticket.description}</p>
        </Card>
      )}

      <Card className="border border-line bg-surface p-5">
        <h2 className="mb-4 text-sm font-bold text-ink">
          {t("admin.columns.message")} ({messages.length})
        </h2>
        <div className="space-y-3">
          {messages.length === 0 ? (
            <p className="text-sm text-muted">{t("admin.value.notSet")}</p>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className={cn(
                  "rounded-lg border p-3.5 text-sm",
                  msg.is_internal_note
                    ? "border-amber-200 bg-amber-50/70"
                    : "border-line bg-canvas/50",
                )}
              >
                <div className="mb-1 flex items-center justify-between text-xs text-muted">
                  <span className="font-semibold text-ink">
                    {msg.sender_name ?? `User #${msg.sender_user_id ?? ""}`}
                    {msg.is_internal_note && (
                      <span className="ml-2 rounded bg-amber-200/70 px-1.5 py-0.5 text-[10px] font-medium text-amber-800">
                        {t("admin.columns.internal")}
                      </span>
                    )}
                  </span>
                  <span>{msg.created_at ? formatDateTime(msg.created_at, locale) : ""}</span>
                </div>
                <p className="whitespace-pre-wrap text-ink">{msg.message}</p>
              </div>
            ))
          )}
        </div>

        <form action={replyAction} className="mt-5 space-y-3 border-t border-line pt-4">
          {replyState && !replyState.success && (
            <Alert tone="danger">{replyState.message}</Alert>
          )}
          <Textarea name="message" rows={3} required placeholder={t("admin.columns.message")} />
          <div className="flex items-center justify-between gap-3">
            <label className="flex items-center gap-2 text-xs text-muted">
              <input type="checkbox" name="is_internal_note" className="rounded border-line-strong" />
              <span>{t("admin.columns.internal")}</span>
            </label>
            <Button
              type="submit"
              disabled={replyPending}
              className="bg-brand-600 text-white hover:bg-brand-700"
            >
              <Send className="mr-1.5 size-4" />
              {replyPending ? t("common.saving") : t("common.save")}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
