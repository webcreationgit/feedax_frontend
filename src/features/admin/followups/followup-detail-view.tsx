"use client";

import { ArrowLeft, CheckCircle2, Pencil, Play, XCircle } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useState, useTransition } from "react";

import { Alert } from "@/components/ui/alert";
import { Button, buttonStyles } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import type { AdminActionResult } from "@/features/admin/types";
import { RestronpStatusPill, statusToneForValue } from "@/features/admin/restronp-ui";
import { dashboardLabel } from "@/features/dashboard/labels";
import { useTranslation } from "@/hooks/use-translation";
import { formatBusinessDate, formatDateTime } from "@/lib/i18n/format";
import { cn } from "@/utils/cn";

import { transitionFollowUpAction, updateFollowUpAction } from "./actions";
import type { AdminFollowUpRow } from "./types";

const priorities = ["low", "normal", "high", "urgent"] as const;

export function FollowUpDetailView({
  followup,
  basePath = "/admin/followups",
  staffOptions = [],
}: {
  followup: AdminFollowUpRow;
  basePath?: string;
  staffOptions?: Array<{ id: number; employee_code: string; user?: { name?: string | null } | null }>;
}) {
  const { t, locale } = useTranslation();
  const router = useRouter();
  const [notes, setNotes] = useState("");
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [isPending, startTransition] = useTransition();
  const [editing, setEditing] = useState(false);

  const [editState, editAction, editPending] = useActionState(
    async (prev: AdminActionResult<AdminFollowUpRow> | null, fd: FormData) => {
      const res = await updateFollowUpAction(followup.id, prev, fd);
      if (res.success) {
        setEditing(false);
        router.refresh();
      }
      return res;
    },
    null,
  );

  const handleTransition = (action: "start" | "complete" | "cancel") => {
    setFeedback(null);
    startTransition(async () => {
      const res = await transitionFollowUpAction(
        followup.id,
        action,
        action === "complete" ? notes : undefined,
      );
      setFeedback({ ok: res.success, text: res.message });
      if (res.success) router.refresh();
    });
  };

  const canAct = followup.status === "open" || followup.status === "in_progress";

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
              <h1 className="text-xl font-bold text-ink">{followup.title}</h1>
              {followup.status && (
                <RestronpStatusPill
                  label={dashboardLabel(t, "followupStatus", followup.status)}
                  tone={statusToneForValue(followup.status)}
                />
              )}
            </div>
            <p className="text-xs text-muted">
              {t("admin.columns.dueDate")}:{" "}
              {followup.due_date ? formatBusinessDate(followup.due_date, locale) : "—"}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canAct && (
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
          {canAct && (
            <div className="flex flex-wrap items-center gap-2">
              {followup.status === "open" && (
              <Button
                type="button"
                variant="secondary"
                disabled={isPending}
                onClick={() => handleTransition("start")}
              >
                <Play className="mr-1.5 size-4" />
                Start
              </Button>
            )}
            <Button
              type="button"
              disabled={isPending}
              onClick={() => handleTransition("complete")}
              className="bg-brand-600 text-white hover:bg-brand-700"
            >
              <CheckCircle2 className="mr-1.5 size-4" />
              Complete
            </Button>
              <Button
                type="button"
                variant="danger"
                disabled={isPending}
                onClick={() => handleTransition("cancel")}
              >
                <XCircle className="mr-1.5 size-4" />
                {t("common.cancel")}
              </Button>
            </div>
          )}
        </div>
      </div>

      {feedback && (
        <Alert tone={feedback.ok ? "success" : "danger"}>{feedback.text}</Alert>
      )}

      <Card className="border border-line bg-surface p-6">
        <dl className="grid gap-4 sm:grid-cols-2 text-sm">
          <div>
            <dt className="text-xs text-muted">{t("admin.columns.farmer")}</dt>
            <dd className="mt-0.5">{followup.farmer?.full_name ?? t("admin.value.notSet")}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted">{t("admin.columns.farm")}</dt>
            <dd className="mt-0.5">{followup.farm?.farm_name ?? t("admin.value.notSet")}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted">{t("admin.columns.assignedTo")}</dt>
            <dd className="mt-0.5">
              {followup.assigned_staff?.name ??
                followup.assigned_staff?.employee_code ??
                t("admin.value.notSet")}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted">{t("admin.columns.priority")}</dt>
            <dd className="mt-0.5">
              {followup.priority
                ? dashboardLabel(t, "priority", followup.priority)
                : t("admin.value.notSet")}
            </dd>
          </div>
          {followup.completed_at && (
            <div>
              <dt className="text-xs text-muted">{t("admin.columns.completedAt")}</dt>
              <dd className="mt-0.5">{formatDateTime(followup.completed_at, locale)}</dd>
            </div>
          )}
          {followup.description && (
            <div className="sm:col-span-2">
              <dt className="text-xs text-muted">{t("admin.columns.notes")}</dt>
              <dd className="mt-1 rounded-lg bg-canvas p-3 text-xs">{followup.description}</dd>
            </div>
          )}
        </dl>

        {canAct && (
          <div className="mt-4 border-t border-line pt-4">
            <label htmlFor="completion_notes" className="mb-1 block text-xs font-medium text-muted">
              Completion notes
            </label>
            <textarea
              id="completion_notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-lg border border-line-strong bg-surface p-2.5 text-sm text-ink focus:border-brand-600 focus:outline-none"
            />
          </div>
        )}
      </Card>

      {editing && canAct && (
        <Card className="border border-line bg-surface p-5">
          {editState && !editState.success && (
            <Alert tone="danger" className="mb-4">
              {editState.message}
            </Alert>
          )}
          <form action={editAction} className="grid gap-4 sm:grid-cols-2">
            <FormField label={t("admin.columns.subject")} htmlFor="edit_title" required>
              <Input
                id="edit_title"
                name="title"
                required
                defaultValue={followup.title}
              />
            </FormField>
            <FormField label={t("admin.columns.dueDate")} htmlFor="edit_due_date" required>
              <Input
                id="edit_due_date"
                name="due_date"
                type="date"
                required
                defaultValue={followup.due_date ?? ""}
              />
            </FormField>
            <FormField label={t("admin.columns.priority")} htmlFor="edit_priority">
              <Select
                id="edit_priority"
                name="priority"
                defaultValue={followup.priority ?? "normal"}
              >
                {priorities.map((p) => (
                  <option key={p} value={p}>
                    {dashboardLabel(t, "priority", p)}
                  </option>
                ))}
              </Select>
            </FormField>
            {staffOptions.length > 0 && (
              <FormField label={t("admin.columns.assignedTo")} htmlFor="edit_assignee">
                <Select
                  id="edit_assignee"
                  name="assigned_staff_id"
                  defaultValue={followup.assigned_staff ? String(followup.assigned_staff.id) : ""}
                >
                  <option value="">{t("admin.value.notSet")}</option>
                  {staffOptions.map((staff) => (
                    <option key={staff.id} value={String(staff.id)}>
                      {staff.user?.name ?? staff.employee_code} ({staff.employee_code})
                    </option>
                  ))}
                </Select>
              </FormField>
            )}
            <div className="sm:col-span-2">
              <FormField label={t("admin.columns.notes")} htmlFor="edit_description">
                <textarea
                  id="edit_description"
                  name="description"
                  rows={3}
                  defaultValue={followup.description ?? ""}
                  className="w-full rounded-lg border border-line-strong bg-surface p-2.5 text-sm text-ink focus:border-brand-600 focus:outline-none"
                />
              </FormField>
            </div>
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
