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
import type {
  AdminActionResult,
  AdminRegion,
  AdminStaffDetail,
} from "@/features/admin/types";
import { dashboardLabel } from "@/features/dashboard/labels";
import { useTranslation } from "@/hooks/use-translation";
import { cn } from "@/utils/cn";

import { createStaffAction, updateStaffAction } from "./actions";

const employmentStatuses = ["active", "on_leave", "left"] as const;

export function StaffForm({
  mode,
  staff,
  regions = [],
}: {
  mode: "create" | "edit";
  staff?: AdminStaffDetail;
  regions?: AdminRegion[];
}) {
  const { t, locale } = useTranslation();
  const router = useRouter();

  const boundAction =
    mode === "edit" && staff
      ? updateStaffAction.bind(null, staff.id)
      : createStaffAction;

  const [state, formAction, isPending] = useActionState<
    AdminActionResult<AdminStaffDetail> | null,
    FormData
  >(boundAction, null);

  useEffect(() => {
    if (state?.success && state.data) {
      router.push(`/admin/staff/${state.data.id}`);
    }
  }, [state, router]);

  const backHref =
    mode === "edit" && staff ? `/admin/staff/${staff.id}` : "/admin/staff";

  return (
    <div className="space-y-5 font-['Nunito',sans-serif]">
      <div className="flex items-center gap-3">
        <Link
          href={backHref}
          className={cn(
            buttonStyles({ variant: "ghost", size: "icon" }),
            "size-9 rounded-lg border border-line bg-surface text-muted hover:text-ink",
          )}
          aria-label={t("common.back")}
        >
          <ArrowLeft className="size-4" />
        </Link>
        <div>
          <h1 className="text-xl font-bold tracking-tight text-ink">
            {mode === "create"
              ? t("admin.staff.create")
              : `${t("admin.staff.edit")} · ${staff?.employee_code ?? ""}`}
          </h1>
          <p className="text-xs text-muted">{t("admin.staff.description")}</p>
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
            {mode === "create" && (
              <>
                <FormField
                  label={t("admin.columns.userId")}
                  htmlFor="user_id"
                  required
                  error={state?.errors?.user_id?.[0]}
                >
                  <Input id="user_id" name="user_id" type="number" min={1} required />
                </FormField>
                <FormField
                  label={t("admin.columns.employee")}
                  htmlFor="employee_code"
                  error={state?.errors?.employee_code?.[0]}
                >
                  <Input id="employee_code" name="employee_code" placeholder="EMP-001" />
                </FormField>
              </>
            )}

            <FormField
              label={t("admin.staff.departmentLabel")}
              htmlFor="department"
              error={state?.errors?.department?.[0]}
            >
              <Input
                id="department"
                name="department"
                defaultValue={staff?.department ?? ""}
              />
            </FormField>

            <FormField
              label={t("admin.staff.designationLabel")}
              htmlFor="designation"
              error={state?.errors?.designation?.[0]}
            >
              <Input
                id="designation"
                name="designation"
                defaultValue={staff?.designation ?? ""}
              />
            </FormField>

            <FormField
              label={t("admin.columns.region")}
              htmlFor="region_id"
              error={state?.errors?.region_id?.[0]}
            >
              <Select
                id="region_id"
                name="region_id"
                defaultValue={staff?.region?.id ? String(staff.region.id) : ""}
              >
                <option value="">{t("admin.value.notSet")}</option>
                {regions.map((region) => (
                  <option key={region.id} value={region.id}>
                    {locale === "ne" ? region.name_ne : region.name_en} ({region.level})
                  </option>
                ))}
              </Select>
            </FormField>

            <FormField
              label={t("admin.columns.employment")}
              htmlFor="employment_status"
              error={state?.errors?.employment_status?.[0]}
            >
              <Select
                id="employment_status"
                name="employment_status"
                defaultValue={staff?.employment_status ?? "active"}
              >
                {employmentStatuses.map((es) => (
                  <option key={es} value={es}>
                    {dashboardLabel(t, "employmentStatus", es)}
                  </option>
                ))}
              </Select>
            </FormField>

            <FormField
              label={t("admin.columns.hired")}
              htmlFor="joining_date"
              error={state?.errors?.joining_date?.[0]}
            >
              <Input
                id="joining_date"
                name="joining_date"
                type="date"
                defaultValue={staff?.joining_date ?? ""}
              />
            </FormField>
          </div>

          <div className="mt-6 flex items-center justify-end gap-3 border-t border-line pt-4">
            <Link href={backHref} className={buttonStyles({ variant: "ghost", size: "sm" })}>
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
