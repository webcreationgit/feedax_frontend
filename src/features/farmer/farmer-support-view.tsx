"use client";

import { Headset, MessageCircle, Send, Star } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";

import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { fieldStyles } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { useTranslation } from "@/hooks/use-translation";
import { formatDateTime } from "@/lib/i18n/format";
import { cn } from "@/utils/cn";

import {
  createSupportTicketAction,
  replyToTicketAction,
  submitSupportFeedbackAction,
} from "./support-actions";
import type { FarmerSupportCategory, FarmerSupportTicket } from "./support-types";

const statusTones: Record<string, BadgeTone> = {
  open: "info",
  assigned: "info",
  in_progress: "warning",
  reopened: "warning",
  resolved: "success",
  closed: "neutral",
};

const priorityTones: Record<string, BadgeTone> = {
  low: "neutral",
  normal: "brand",
  high: "warning",
  urgent: "danger",
};

export function FarmerSupportView({
  tickets,
  categories,
  farmerCode,
}: {
  tickets: FarmerSupportTicket[];
  categories: FarmerSupportCategory[];
  farmerCode: string | null;
}) {
  const { t, locale } = useTranslation();
  const toast = useToast();

  const notify = (result: { success: boolean; message: string }) =>
    result.success ? toast.success(result.message) : toast.error(result.message);
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [openTicket, setOpenTicket] = useState<number | null>(null);
  const [reply, setReply] = useState("");
  const [rating, setRating] = useState(0);
  const [comments, setComments] = useState("");

  const categoryName = (category: FarmerSupportTicket["category"]) =>
    category ? (locale === "en" ? category.name_en || category.name_ne : category.name_ne) : null;

  const submitTicket = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);

    startTransition(async () => {
      const result = await createSupportTicketAction(formData);
      notify(result);
      if (result.success) {
        form.reset();
        router.refresh();
      }
    });
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={t("farmer.support.title")}
        description={t("farmer.support.description")}
      />

      <div className="grid gap-5 lg:grid-cols-[1fr_22rem] lg:items-start">
        <Card padded={false} className="overflow-hidden">
          <div className="border-b border-line px-5 py-4">
            <CardTitle>{t("farmer.support.myTickets")}</CardTitle>
            <CardDescription>{t("farmer.support.myTicketsDescription")}</CardDescription>
          </div>

          {tickets.length === 0 ? (
            <EmptyState
              icon={<Headset />}
              title={t("farmer.support.empty")}
              description={t("farmer.support.emptyDescription")}
            />
          ) : (
            <ul className="divide-y divide-line">
              {tickets.map((ticket) => {
                const expanded = openTicket === ticket.id;

                return (
                  <li key={ticket.id} className="px-5 py-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-ink">{ticket.subject}</p>
                        <p className="mt-0.5 text-xs text-muted">
                          {ticket.ticket_number}
                          {categoryName(ticket.category) ? ` · ${categoryName(ticket.category)}` : ""}
                          {ticket.created_at ? ` · ${formatDateTime(ticket.created_at, locale)}` : ""}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge tone={priorityTones[ticket.priority] ?? "neutral"}>
                          {t(`farmer.support.priority.${ticket.priority}` as never)}
                        </Badge>
                        <Badge tone={statusTones[ticket.status] ?? "neutral"}>
                          {t(`farmer.support.status.${ticket.status}` as never)}
                        </Badge>
                      </div>
                    </div>

                    <p className="mt-2 text-sm leading-relaxed text-muted">{ticket.description}</p>

                    {ticket.resolution_summary && (
                      <p className="mt-3 rounded-control border border-brand-200 bg-brand-50 px-3 py-2 text-sm leading-relaxed text-brand-800">
                        {ticket.resolution_summary}
                      </p>
                    )}

                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        onClick={() => {
                          setOpenTicket(expanded ? null : ticket.id);
                          setReply("");
                          setRating(0);
                          setComments("");
                        }}
                      >
                        <MessageCircle aria-hidden="true" />
                        {expanded ? t("farmer.support.hideReply") : t("farmer.support.reply")}
                      </Button>
                    </div>

                    {expanded && (
                      <div className="mt-3 space-y-3 rounded-control border border-line bg-canvas p-3">
                        <label className="block text-xs font-semibold text-muted" htmlFor={`reply-${ticket.id}`}>
                          {t("farmer.support.replyLabel")}
                        </label>
                        <textarea
                          id={`reply-${ticket.id}`}
                          rows={3}
                          value={reply}
                          onChange={(event) => setReply(event.target.value)}
                          className={cn(fieldStyles(), "py-2")}
                          placeholder={t("farmer.support.replyPlaceholder")}
                        />
                        <Button
                          type="button"
                          size="sm"
                          loading={isPending}
                          disabled={reply.trim().length === 0}
                          onClick={() =>
                            startTransition(async () => {
                              const result = await replyToTicketAction(ticket.id, reply.trim());
                              notify(result);
                              if (result.success) {
                                setReply("");
                                router.refresh();
                              }
                            })
                          }
                        >
                          <Send aria-hidden="true" />
                          {t("farmer.support.send")}
                        </Button>

                        {(ticket.status === "resolved" || ticket.status === "closed") && !ticket.feedback && (
                          <div className="border-t border-line pt-3">
                            <p className="text-xs font-semibold text-muted">{t("farmer.support.rateTitle")}</p>
                            <div className="mt-1.5 flex items-center gap-1">
                              {[1, 2, 3, 4, 5].map((value) => (
                                <button
                                  key={value}
                                  type="button"
                                  aria-label={`${value}`}
                                  aria-pressed={rating === value}
                                  onClick={() => setRating(value)}
                                  className="rounded p-0.5 text-warning-600 transition-colors hover:text-warning-700"
                                >
                                  <Star
                                    aria-hidden="true"
                                    className={cn("size-5", rating >= value ? "fill-current" : "")}
                                  />
                                </button>
                              ))}
                            </div>
                            <textarea
                              rows={2}
                              value={comments}
                              onChange={(event) => setComments(event.target.value)}
                              className={cn(fieldStyles(), "mt-2 py-2")}
                              placeholder={t("farmer.support.ratePlaceholder")}
                            />
                            <Button
                              type="button"
                              size="sm"
                              variant="secondary"
                              className="mt-2"
                              loading={isPending}
                              disabled={rating === 0}
                              onClick={() =>
                                startTransition(async () => {
                                  const result = await submitSupportFeedbackAction(
                                    ticket.id,
                                    rating,
                                    comments.trim(),
                                  );
                                  notify(result);
                                  if (result.success) router.refresh();
                                })
                              }
                            >
                              {t("farmer.support.submitFeedback")}
                            </Button>
                          </div>
                        )}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>{t("farmer.support.newTicket")}</CardTitle>
              <CardDescription>{t("farmer.support.newTicketDescription")}</CardDescription>
            </div>
          </CardHeader>

          {!farmerCode ? (
            <p className="mt-4 rounded-control bg-warning-50 px-3 py-2 text-sm text-warning-700">
              {t("farmer.support.noProfile")}
            </p>
          ) : (
            <form onSubmit={submitTicket} className="mt-4 space-y-3">
              <div>
                <label htmlFor="support-category" className="text-xs font-semibold text-muted">
                  {t("farmer.support.category")}
                </label>
                <select
                  id="support-category"
                  name="category_id"
                  required
                  className={cn(fieldStyles(), "mt-1 min-h-10")}
                  defaultValue=""
                >
                  <option value="" disabled>
                    {t("farmer.support.selectCategory")}
                  </option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {locale === "en" ? category.name_en || category.name_ne : category.name_ne}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="support-subject" className="text-xs font-semibold text-muted">
                  {t("farmer.support.subject")}
                </label>
                <input
                  id="support-subject"
                  name="subject"
                  required
                  maxLength={200}
                  className={cn(fieldStyles(), "mt-1 min-h-10")}
                />
              </div>

              <div>
                <label htmlFor="support-priority" className="text-xs font-semibold text-muted">
                  {t("farmer.support.priorityLabel")}
                </label>
                <select
                  id="support-priority"
                  name="priority"
                  defaultValue="normal"
                  className={cn(fieldStyles(), "mt-1 min-h-10")}
                >
                  <option value="low">{t("farmer.support.priority.low")}</option>
                  <option value="normal">{t("farmer.support.priority.normal")}</option>
                  <option value="high">{t("farmer.support.priority.high")}</option>
                </select>
              </div>

              <div>
                <label htmlFor="support-description" className="text-xs font-semibold text-muted">
                  {t("farmer.support.message")}
                </label>
                <textarea
                  id="support-description"
                  name="description"
                  required
                  rows={4}
                  maxLength={10000}
                  className={cn(fieldStyles(), "mt-1 py-2")}
                />
              </div>

              <Button type="submit" loading={isPending} className="w-full">
                {t("farmer.support.send")}
              </Button>
            </form>
          )}
        </Card>
      </div>
    </div>
  );
}
