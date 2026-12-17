"use client";

import { ArrowLeft, CheckCircle2, Pencil } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useState, useTransition } from "react";

import { Alert } from "@/components/ui/alert";
import { Button, buttonStyles } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import type { AdminActionResult } from "@/features/admin/types";
import { RestronpStatusPill, statusToneForValue } from "@/features/admin/restronp-ui";
import { dashboardLabel } from "@/features/dashboard/labels";
import { useTranslation } from "@/hooks/use-translation";
import { formatBusinessDate, formatDateTime } from "@/lib/i18n/format";
import { cn } from "@/utils/cn";

import { updateVisitAction, updateVisitStatusAction } from "./actions";
import type { AdminVisitRow } from "./types";

const visitTypes = ["routine", "followup", "complaint", "training", "trial"] as const;

export function VisitDetailView({
  visit,
  basePath = "/admin/visits",
  canEdit = true,
}: {
  visit: AdminVisitRow;
  basePath?: string;
  canEdit?: boolean;
}) {
  const { t, locale } = useTranslation();
  const router = useRouter();
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [isPending, startTransition] = useTransition();
  const [editing, setEditing] = useState(false);

  const [editState, editAction, editPending] = useActionState(
    async (prev: AdminActionResult<AdminVisitRow> | null, fd: FormData) => {
      const res = await updateVisitAction(visit.id, prev, fd);
      if (res.success) {
        setEditing(false);
        router.refresh();
      }
      return res;
    },
    null,
  );

  const handleStatus = (status: string) => {
    setFeedback(null);
    startTransition(async () => {
      const res = await updateVisitStatusAction(visit.id, status);
      setFeedback({ ok: res.success, text: res.message });
      if (res.success) router.refresh();
    });
  };

  const toDateTimeLocal = (value: string | null) => {
    if (!value) return "";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
  };

  return (
    <div className="space-y-5 font-['Nunito',sans-serif]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            href={basePath}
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
              <h1 className="text-xl font-bold text-ink">
                {t("admin.visits.title")} #{visit.id}
              </h1>
              {visit.status && (
                <RestronpStatusPill
                  label={dashboardLabel(t, "visitStatus", visit.status)}
                  tone={statusToneForValue(visit.status)}
                />
              )}
            </div>
            <p className="text-xs text-muted">
              {visit.visit_date ? formatDateTime(visit.visit_date, locale) : ""}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canEdit && (
            <Button
              type="button"
              variant="secondary"
              disabled={isPending}
              onClick={() => setEditing((value) => !value)}
            >
              <Pencil className="mr-1.5 size-4" />
              {t("admin.actions.edit")}
            </Button>
          )}
          {visit.status === "scheduled" && (
            <>
              <Button
                type="button"
                disabled={isPending}
                onClick={() => handleStatus("completed")}
                className="bg-brand-600 text-white hover:bg-brand-700"
              >
                <CheckCircle2 className="mr-1.5 size-4" />
                {dashboardLabel(t, "visitStatus", "completed")}
              </Button>
              <Button
                type="button"
                variant="secondary"
                disabled={isPending}
                onClick={() => handleStatus("missed")}
              >
                {dashboardLabel(t, "visitStatus", "missed")}
              </Button>
              <Button
                type="button"
                variant="ghost"
                disabled={isPending}
                onClick={() => handleStatus("cancelled")}
              >
                {dashboardLabel(t, "visitStatus", "cancelled")}
              </Button>
              </>
            )}
          </div>
      </div>

      {feedback && (
        <Alert tone={feedback.ok ? "success" : "danger"}>{feedback.text}</Alert>
      )}

      <Card className="border border-line bg-surface p-6">
        <dl className="grid gap-4 sm:grid-cols-2 text-sm">
          <div>
            <dt className="text-xs text-muted">{t("admin.columns.farm")}</dt>
            <dd className="mt-0.5 font-medium">
              {visit.farm ? (
                <Link
                  href={`/admin/farms/${encodeURIComponent(visit.farm.farm_code)}`}
                  className="text-brand-600 hover:underline"
                >
                  {visit.farm.farm_name} ({visit.farm.farm_code})
                </Link>
              ) : (
                t("admin.value.notSet")
              )}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted">{t("admin.columns.farmer")}</dt>
            <dd className="mt-0.5">{visit.farmer?.full_name ?? t("admin.value.notSet")}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted">{t("admin.columns.staff")}</dt>
            <dd className="mt-0.5">
              {visit.staff?.name ?? visit.staff?.employee_code ?? t("admin.value.notSet")}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted">{t("admin.columns.visitType")}</dt>
            <dd className="mt-0.5">
              {visit.visit_type
                ? dashboardLabel(t, "visitType", visit.visit_type)
                : t("admin.value.notSet")}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted">Next Follow-up Date</dt>
            <dd className="mt-0.5">
              {visit.next_followup_date
                ? formatBusinessDate(visit.next_followup_date, locale)
                : t("admin.value.notSet")}
            </dd>
          </div>
          {visit.purpose && (
            <div className="sm:col-span-2">
              <dt className="text-xs text-muted">{t("admin.columns.purpose")}</dt>
              <dd className="mt-1 rounded-lg bg-canvas p-3 text-xs">{visit.purpose}</dd>
            </div>
          )}
          {visit.observations && (
            <div className="sm:col-span-2">
              <dt className="text-xs text-muted">{t("admin.columns.observations")}</dt>
              <dd className="mt-1 rounded-lg bg-canvas p-3 text-xs">{visit.observations}</dd>
            </div>
          )}
          {visit.recommendations && (
            <div className="sm:col-span-2">
              <dt className="text-xs text-muted">{t("admin.columns.recommendations")}</dt>
              <dd className="mt-1 rounded-lg bg-canvas p-3 text-xs">{visit.recommendations}</dd>
            </div>
          )}
        </dl>
      </Card>

      {editing && canEdit && (
        <Card className="border border-line bg-surface p-5">
          {editState && !editState.success && (
            <Alert tone="danger" className="mb-4">
              {editState.message}
            </Alert>
          )}
          <form action={editAction} className="grid gap-4 sm:grid-cols-2">
            <FormField label={t("admin.columns.visitDate")} htmlFor="edit_visit_date">
              <Input
                id="edit_visit_date"
                name="visit_date"
                type="datetime-local"
                defaultValue={toDateTimeLocal(visit.visit_date)}
              />
            </FormField>
            <FormField label={t("admin.columns.visitType")} htmlFor="edit_visit_type">
              <Select
                id="edit_visit_type"
                name="visit_type"
                defaultValue={visit.visit_type ?? "routine"}
              >
                {visitTypes.map((vt) => (
                  <option key={vt} value={vt}>
                    {dashboardLabel(t, "visitType", vt)}
                  </option>
                ))}
              </Select>
            </FormField>
            <div className="sm:col-span-2">
              <FormField label={t("admin.columns.purpose")} htmlFor="edit_purpose">
                <Textarea
                  id="edit_purpose"
                  name="purpose"
                  rows={2}
                  defaultValue={visit.purpose ?? ""}
                />
              </FormField>
            </div>
            <div className="sm:col-span-2">
              <FormField
                label={t("admin.columns.observations")}
                htmlFor="edit_observations"
              >
                <Textarea
                  id="edit_observations"
                  name="observations"
                  rows={2}
                  defaultValue={visit.observations ?? ""}
                />
              </FormField>
            </div>
            <div className="sm:col-span-2">
              <FormField
                label={t("admin.columns.recommendations")}
                htmlFor="edit_recommendations"
              >
                <Textarea
                  id="edit_recommendations"
                  name="recommendations"
                  rows={2}
                  defaultValue={visit.recommendations ?? ""}
                />
              </FormField>
            </div>
            <FormField
              label={t("admin.columns.nextFollowup")}
              htmlFor="edit_next_followup_date"
            >
              <Input
                id="edit_next_followup_date"
                name="next_followup_date"
                type="date"
                defaultValue={visit.next_followup_date ?? ""}
              />
            </FormField>
            <div className="sm:col-span-2 flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={() => setEditing(false)}>
                {t("common.cancel")}
              </Button>
              <Button
                type="submit"
                loading={editPending}
                className="bg-brand-600 text-white hover:bg-brand-700"
              >
                {t("common.save")}
              </Button>
            </div>
          </form>
        </Card>
      )}
    </div>
  );
}
