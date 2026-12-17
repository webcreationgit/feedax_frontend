"use client";

import { ArrowLeft, Check } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useEffect } from "react";

import { Alert } from "@/components/ui/alert";
import { Button, buttonStyles } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import type { AdminActionResult } from "@/features/admin/types";
import { dashboardLabel } from "@/features/dashboard/labels";
import { useTranslation } from "@/hooks/use-translation";
import { cn } from "@/utils/cn";

import { createFollowUpAction } from "./actions";
import type { AdminFollowUpRow } from "./types";

const priorities = ["low", "normal", "high", "urgent"] as const;

export function FollowUpCreateForm({
  basePath = "/admin/followups",
  staffOptions = [],
}: {
  basePath?: string;
  staffOptions?: Array<{ id: number; employee_code: string; user?: { name?: string | null } | null }>;
}) {
  const { t } = useTranslation();
  const router = useRouter();

  const [state, formAction, isPending] = useActionState<
    AdminActionResult<AdminFollowUpRow> | null,
    FormData
  >(createFollowUpAction, null);

  useEffect(() => {
    if (state?.success && state.data) {
      router.push(`${basePath}/${state.data.id}`);
    }
  }, [state, router, basePath]);

  return (
    <div className="space-y-5 font-['Nunito',sans-serif]">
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
          <h1 className="text-xl font-bold text-ink">
            {t("admin.followups.newFollowUp")}
          </h1>
          <p className="text-xs text-muted">{t("admin.followups.description")}</p>
        </div>
      </div>

      {state && !state.success && (
        <Alert tone="danger" title={t("common.error")}>
          {state.message}
        </Alert>
      )}

      <form action={formAction}>
        <Card className="border border-line bg-surface p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label={t("admin.columns.subject")}
              htmlFor="title"
              required
              error={state?.errors?.title?.[0]}
            >
              <Input id="title" name="title" required />
            </FormField>
            <FormField
              label={t("admin.columns.farmerCode")}
              htmlFor="farmer_code"
              required
              error={state?.errors?.farmer_code?.[0]}
            >
              <Input id="farmer_code" name="farmer_code" required placeholder="FMR-0001" />
            </FormField>
            <FormField
              label={t("admin.columns.farmCode")}
              htmlFor="farm_code"
              error={state?.errors?.farm_code?.[0]}
            >
              <Input id="farm_code" name="farm_code" placeholder="FRM-0001" />
            </FormField>
            {staffOptions.length > 0 && (
              <FormField
                label={t("admin.columns.assignedTo")}
                htmlFor="assigned_staff_id"
                error={state?.errors?.assigned_staff_id?.[0]}
              >
                <Select id="assigned_staff_id" name="assigned_staff_id" defaultValue="">
                  <option value="">{t("admin.followups.ownProfile")}</option>
                  {staffOptions.map((staff) => (
                    <option key={staff.id} value={String(staff.id)}>
                      {staff.user?.name ?? staff.employee_code} ({staff.employee_code})
                    </option>
                  ))}
                </Select>
              </FormField>
            )}
            <FormField
              label={t("admin.columns.relatedVisit")}
              htmlFor="related_visit_id"
              error={state?.errors?.related_visit_id?.[0]}
            >
              <Input
                id="related_visit_id"
                name="related_visit_id"
                type="number"
                min={1}
                placeholder="#"
              />
            </FormField>
            <FormField
              label={t("admin.columns.dueDate")}
              htmlFor="due_date"
              required
              error={state?.errors?.due_date?.[0]}
            >
              <Input id="due_date" name="due_date" type="date" required />
            </FormField>
            <FormField label={t("admin.columns.priority")} htmlFor="priority">
              <Select id="priority" name="priority" defaultValue="normal">
                {priorities.map((p) => (
                  <option key={p} value={p}>
                    {dashboardLabel(t, "priority", p)}
                  </option>
                ))}
              </Select>
            </FormField>
            <div className="sm:col-span-2">
              <FormField label={t("admin.columns.notes")} htmlFor="description">
                <Textarea id="description" name="description" rows={3} />
              </FormField>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-end gap-3 border-t border-line pt-4">
            <Link href={basePath} className={buttonStyles({ variant: "ghost", size: "sm" })}>
              {t("common.cancel")}
            </Link>
            <Button
              type="submit"
              disabled={isPending}
              className="bg-brand-600 text-white hover:bg-brand-700"
            >
              <Check className="mr-1.5 size-4" />
              {isPending ? t("common.saving") : t("common.save")}
            </Button>
          </div>
        </Card>
      </form>
    </div>
  );
}
