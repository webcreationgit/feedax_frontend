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
import type {
  AdminFarmRow,
  AdminStaffRow,
} from "@/features/admin/types";
import type { AdminActionResult } from "@/features/admin/types";
import { dashboardLabel } from "@/features/dashboard/labels";
import { useTranslation } from "@/hooks/use-translation";
import { cn } from "@/utils/cn";

import { createVisitAction } from "./actions";
import type { AdminVisitRow } from "./types";

const visitTypes = ["routine", "followup", "complaint", "training", "trial"] as const;
const visitStatuses = ["scheduled", "completed"] as const;

export function VisitCreateForm({
  basePath = "/admin/visits",
  farms = [],
  staffOptions = [],
  defaultFarmCode = "",
}: {
  basePath?: string;
  farms?: AdminFarmRow[];
  staffOptions?: AdminStaffRow[];
  defaultFarmCode?: string;
}) {
  const { t } = useTranslation();
  const router = useRouter();

  const [state, formAction, isPending] = useActionState<
    AdminActionResult<AdminVisitRow> | null,
    FormData
  >(createVisitAction, null);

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
          <h1 className="text-xl font-bold text-ink">{t("admin.visits.newVisit")}</h1>
          <p className="text-xs text-muted">{t("admin.visits.description")}</p>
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
              label={t("admin.columns.farm")}
              htmlFor="farm_code"
              required
              error={state?.errors?.farm_code?.[0]}
            >
              {farms.length > 0 ? (
                <Select
                  id="farm_code"
                  name="farm_code"
                  required
                  defaultValue={defaultFarmCode}
                >
                  <option value="" disabled>
                    {t("admin.value.notSet")}
                  </option>
                  {farms.map((farm) => (
                    <option key={farm.farm_code} value={farm.farm_code}>
                      {farm.farm_name} ({farm.farm_code})
                    </option>
                  ))}
                </Select>
              ) : (
                <Input
                  id="farm_code"
                  name="farm_code"
                  required
                  defaultValue={defaultFarmCode}
                  placeholder="FRM-0001"
                />
              )}
            </FormField>
            {staffOptions.length > 0 && (
              <FormField
                label={t("admin.columns.staff")}
                htmlFor="staff_id"
                error={state?.errors?.staff_id?.[0]}
              >
                <Select id="staff_id" name="staff_id" defaultValue="">
                  <option value="">{t("admin.visits.ownProfile")}</option>
                  {staffOptions.map((staff) => (
                    <option key={staff.id} value={String(staff.id)}>
                      {staff.user?.name ?? staff.employee_code} ({staff.employee_code})
                    </option>
                  ))}
                </Select>
              </FormField>
            )}
            <FormField
              label={t("admin.columns.visitDate")}
              htmlFor="visit_date"
              required
              error={state?.errors?.visit_date?.[0]}
            >
              <Input id="visit_date" name="visit_date" type="datetime-local" required />
            </FormField>
            <FormField label={t("admin.columns.visitType")} htmlFor="visit_type">
              <Select id="visit_type" name="visit_type" defaultValue="routine">
                {visitTypes.map((vt) => (
                  <option key={vt} value={vt}>
                    {dashboardLabel(t, "visitType", vt)}
                  </option>
                ))}
              </Select>
            </FormField>
            <FormField label={t("admin.columns.status")} htmlFor="status">
              <Select id="status" name="status" defaultValue="scheduled">
                {visitStatuses.map((vs) => (
                  <option key={vs} value={vs}>
                    {dashboardLabel(t, "visitStatus", vs)}
                  </option>
                ))}
              </Select>
            </FormField>
            <div className="sm:col-span-2">
              <FormField label={t("admin.columns.purpose")} htmlFor="purpose">
                <Textarea id="purpose" name="purpose" rows={2} />
              </FormField>
            </div>
            <div className="sm:col-span-2">
              <FormField label={t("admin.columns.observations")} htmlFor="observations">
                <Textarea id="observations" name="observations" rows={2} />
              </FormField>
            </div>
            <div className="sm:col-span-2">
              <FormField
                label={t("admin.columns.recommendations")}
                htmlFor="recommendations"
              >
                <Textarea id="recommendations" name="recommendations" rows={2} />
              </FormField>
            </div>
            <FormField
              label={t("admin.columns.nextFollowup")}
              htmlFor="next_followup_date"
            >
              <Input id="next_followup_date" name="next_followup_date" type="date" />
            </FormField>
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
