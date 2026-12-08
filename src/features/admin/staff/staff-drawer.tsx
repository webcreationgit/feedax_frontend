"use client";

import { Check, Pencil } from "lucide-react";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState } from "react";

import { Alert } from "@/components/ui/alert";
import { SlideDrawer } from "@/components/ui/drawer";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { adminRegionName } from "@/features/admin/format";
import {
  RestronpStatusPill,
  statusToneForValue,
} from "@/features/admin/restronp-ui";
import type {
  AdminActionResult,
  AdminRegion,
  AdminStaffDetail,
  AdminStaffRow,
  AdminUserRow,
} from "@/features/admin/types";
import { dashboardLabel } from "@/features/dashboard/labels";
import { useTranslation } from "@/hooks/use-translation";

import { createStaffAction, updateStaffAction } from "./actions";

const employmentStatuses = ["active", "on_leave", "left"] as const;

export type StaffDrawerMode = "view" | "edit" | "create";

export function StaffDrawer({
  open,
  mode,
  staff,
  regions,
  users,
  onClose,
  onSwitchToEdit,
}: {
  open: boolean;
  mode: StaffDrawerMode;
  staff: AdminStaffRow | null;
  regions: AdminRegion[];
  users: AdminUserRow[];
  onClose: () => void;
  onSwitchToEdit: () => void;
}) {
  const { t, locale } = useTranslation();
  const router = useRouter();
  const [formKey, setFormKey] = useState(0);

  const boundAction =
    mode === "edit" && staff
      ? updateStaffAction.bind(null, staff.id)
      : createStaffAction;

  const [state, formAction, isPending] = useActionState<
    AdminActionResult<AdminStaffDetail> | null,
    FormData
  >(boundAction, null);

  useEffect(() => {
    if (state?.success) {
      router.refresh();
      onClose();
    }
  }, [state?.success, router, onClose]);

  const title =
    mode === "create"
      ? t("admin.staff.create")
      : mode === "edit"
        ? `${t("admin.staff.edit")} · ${staff?.user?.name ?? staff?.employee_code ?? ""}`
        : `${t("admin.staff.details")} · ${staff?.user?.name ?? staff?.employee_code ?? ""}`;

  const inputFocusClass =
    "h-10 rounded border border-line bg-surface px-3 text-sm text-ink focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/20";

  return (
    <SlideDrawer
      open={open}
      onClose={onClose}
      title={title}
      size="lg"
      footer={
        mode === "view" ? (
          <>
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded border border-line bg-surface px-4 py-1.5 text-sm font-medium text-gray-700 hover:bg-canvas"
            >
              {t("common.close")}
            </button>
            <button
              type="button"
              onClick={() => {
                setFormKey((k) => k + 1);
                onSwitchToEdit();
              }}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded bg-brand-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-brand-700"
            >
              <Pencil className="size-3.5" />
              <span>{t("admin.actions.edit")}</span>
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded border border-line bg-surface px-4 py-1.5 text-sm font-medium text-gray-700 hover:bg-canvas"
            >
              {t("common.cancel")}
            </button>
            <button
              type="submit"
              form="staff-drawer-form"
              disabled={isPending}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded bg-brand-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-60"
            >
              <Check className="size-4" />
              <span>
                {isPending
                  ? t("common.saving")
                  : mode === "edit"
                    ? "Update"
                    : t("common.save")}
              </span>
            </button>
          </>
        )
      }
    >
      {mode === "view" && staff ? (
        <div className="space-y-5">
          <div className="flex items-center justify-between border-b border-line/70 pb-4">
            <div>
              <h3 className="text-base font-bold text-ink">
                {staff.user?.name ?? staff.employee_code}
              </h3>
              <p className="mt-0.5 font-mono text-xs text-muted">{staff.employee_code}</p>
            </div>
            {staff.employment_status && (
              <RestronpStatusPill
                label={dashboardLabel(t, "employmentStatus", staff.employment_status)}
                tone={statusToneForValue(staff.employment_status)}
              />
            )}
          </div>

          <dl className="grid gap-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs text-muted">{t("admin.columns.mobile")}</dt>
              <dd className="mt-0.5 font-mono" dir="ltr">
                {staff.user?.mobile ?? t("admin.value.notSet")}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted">{t("admin.columns.email")}</dt>
              <dd className="mt-0.5">{staff.user?.email ?? t("admin.value.notSet")}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">{t("admin.staff.designationLabel")}</dt>
              <dd className="mt-0.5">{staff.designation ?? t("admin.value.notSet")}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">{t("admin.staff.departmentLabel")}</dt>
              <dd className="mt-0.5">{staff.department ?? t("admin.value.notSet")}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">{t("admin.columns.region")}</dt>
              <dd className="mt-0.5">
                {adminRegionName(staff.region, locale) || t("admin.value.notSet")}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted">{t("admin.columns.supervisor")}</dt>
              <dd className="mt-0.5 font-mono">
                {staff.supervisor?.employee_code ?? t("admin.value.notSet")}
              </dd>
            </div>
          </dl>
        </div>
      ) : (
        <form id="staff-drawer-form" key={formKey} action={formAction} className="space-y-4">
          {state && !state.success && (
            <Alert tone="danger" title={t("common.error")}>
              {state.message}
            </Alert>
          )}

          {mode === "create" && (
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                label={t("admin.columns.user")}
                htmlFor="drawer_user_id"
                required
                error={state?.errors?.user_id?.[0]}
              >
                <Select
                  id="drawer_user_id"
                  name="user_id"
                  required
                  defaultValue=""
                  className={inputFocusClass}
                >
                  <option value="" disabled>
                    {t("admin.value.notSet")}
                  </option>
                  {users.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name} ({u.mobile})
                    </option>
                  ))}
                </Select>
              </FormField>

              <FormField
                label={t("admin.columns.employee")}
                htmlFor="drawer_employee_code"
                error={state?.errors?.employee_code?.[0]}
              >
                <Input
                  id="drawer_employee_code"
                  name="employee_code"
                  placeholder="EMP-001"
                  className={inputFocusClass}
                />
              </FormField>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label={t("admin.staff.designationLabel")}
              htmlFor="drawer_designation"
              error={state?.errors?.designation?.[0]}
            >
              <Input
                id="drawer_designation"
                name="designation"
                defaultValue={staff?.designation ?? ""}
                className={inputFocusClass}
              />
            </FormField>

            <FormField
              label={t("admin.staff.departmentLabel")}
              htmlFor="drawer_department"
              error={state?.errors?.department?.[0]}
            >
              <Input
                id="drawer_department"
                name="department"
                defaultValue={staff?.department ?? ""}
                className={inputFocusClass}
              />
            </FormField>

            <FormField
              label={t("admin.columns.region")}
              htmlFor="drawer_region_id"
              error={state?.errors?.region_id?.[0]}
            >
              <Select
                id="drawer_region_id"
                name="region_id"
                defaultValue={staff?.region?.id ? String(staff.region.id) : ""}
                className={inputFocusClass}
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
              htmlFor="drawer_employment_status"
              error={state?.errors?.employment_status?.[0]}
            >
              <Select
                id="drawer_employment_status"
                name="employment_status"
                defaultValue={staff?.employment_status ?? "active"}
                className={inputFocusClass}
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
              htmlFor="drawer_joining_date"
              error={state?.errors?.joining_date?.[0]}
            >
              <Input
                id="drawer_joining_date"
                name="joining_date"
                type="date"
                className={inputFocusClass}
              />
            </FormField>
          </div>
        </form>
      )}
    </SlideDrawer>
  );
}
