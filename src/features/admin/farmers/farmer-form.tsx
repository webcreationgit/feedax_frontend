"use client";

import { ArrowLeft, Check } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useTransition } from "react";

import { Alert } from "@/components/ui/alert";
import { Button, buttonStyles } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toast";
import type {
  AdminActionResult,
  AdminFarmerDetail,
  AdminRegion,
} from "@/features/admin/types";
import { dashboardLabel } from "@/features/dashboard/labels";
import { useTranslation } from "@/hooks/use-translation";
import { stripNepalPrefix } from "@/lib/nepal-mobile";
import { cn } from "@/utils/cn";

import { createFarmerAction, updateFarmerAction } from "./actions";
import { RegionPicker } from "./region-picker";

const farmerTypes = ["feedax", "non_feedax", "unknown"] as const;

export function FarmerForm({
  mode,
  farmer,
  regions = [],
}: {
  mode: "create" | "edit";
  farmer?: AdminFarmerDetail;
  regions?: AdminRegion[];
}) {
  const { t } = useTranslation();
  const router = useRouter();
  const toast = useToast();
  const [isNavigating, startTransition] = useTransition();

  const [state, formAction, isPending] = useActionState<
    AdminActionResult<AdminFarmerDetail> | null,
    FormData
  >(async (prev, fd) => {
    const res =
      mode === "edit" && farmer
        ? await updateFarmerAction(farmer.farmer_code, prev, fd)
        : await createFarmerAction(prev, fd);

    if (res.success) {
      toast.queueSuccess(res.message);
      startTransition(() => {
        router.push("/admin/farmers");
      });
    } else {
      toast.error(res.message);
    }
    return res;
  }, null);

  const busy = isPending || isNavigating;

  const backHref =
    mode === "edit" && farmer ? `/admin/farmers/${farmer.farmer_code}` : "/admin/farmers";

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
              ? t("admin.farmers.create")
              : `${t("admin.farmers.edit")} · ${farmer?.farmer_code ?? ""}`}
          </h1>
          <p className="text-xs text-muted">{t("admin.farmers.description")}</p>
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
              label={t("admin.users.nameLabel")}
              htmlFor="full_name"
              required
              error={state?.errors?.full_name?.[0]}
            >
              <Input
                id="full_name"
                name="full_name"
                required
                defaultValue={farmer?.full_name ?? ""}
              />
            </FormField>

            <FormField
              label={t("admin.users.mobileLabel")}
              htmlFor="mobile"
              required
              hint={
                mode === "edit"
                  ? "Mobile changes are handled through a profile change request."
                  : t("auth.mobile.hint")
              }
              error={state?.errors?.mobile?.[0]}
            >
              <Input
                id="mobile"
                name="mobile"
                dir="ltr"
                required
                disabled={mode === "edit"}
                aria-readonly={mode === "edit" || undefined}
                placeholder={t("auth.mobile.placeholder")}
                defaultValue={stripNepalPrefix(farmer?.mobile)}
              />
            </FormField>

            <FormField
              label={t("admin.columns.alternateMobile")}
              htmlFor="alternate_mobile"
              error={state?.errors?.alternate_mobile?.[0]}
            >
              <Input
                id="alternate_mobile"
                name="alternate_mobile"
                dir="ltr"
                placeholder={t("auth.mobile.placeholder")}
                defaultValue={stripNepalPrefix(farmer?.alternate_mobile)}
              />
            </FormField>

            <FormField
              label={t("admin.users.emailLabel")}
              htmlFor="email"
              error={state?.errors?.email?.[0]}
            >
              <Input
                id="email"
                name="email"
                type="email"
                defaultValue={farmer?.email ?? ""}
              />
            </FormField>

            <FormField
              label={t("admin.columns.type")}
              htmlFor="farmer_type"
              error={state?.errors?.farmer_type?.[0]}
            >
              <Select
                id="farmer_type"
                name="farmer_type"
                defaultValue={farmer?.farmer_type ?? "feedax"}
              >
                {farmerTypes.map((ft) => (
                  <option key={ft} value={ft}>
                    {dashboardLabel(t, "farmerType", ft)}
                  </option>
                ))}
              </Select>
            </FormField>

            <FormField
              label={t("admin.settings.language")}
              htmlFor="preferred_language"
              error={state?.errors?.preferred_language?.[0]}
            >
              <Select
                id="preferred_language"
                name="preferred_language"
                defaultValue={farmer?.preferred_language ?? "ne"}
              >
                <option value="ne">नेपाली (Nepali)</option>
                <option value="en">English</option>
              </Select>
            </FormField>

            {mode === "create" && (
              <>
                <FormField
                  label={t("admin.columns.membership")}
                  htmlFor="membership_status"
                  error={state?.errors?.membership_status?.[0]}
                >
                  <Select
                    id="membership_status"
                    name="membership_status"
                    defaultValue="pending"
                  >
                    <option value="pending">
                      {dashboardLabel(t, "membership", "pending")}
                    </option>
                    <option value="active">
                      {dashboardLabel(t, "membership", "active")}
                    </option>
                  </Select>
                </FormField>

                <FormField
                  label={t("admin.columns.registration")}
                  htmlFor="registration_date"
                  error={state?.errors?.registration_date?.[0]}
                >
                  <Input
                    id="registration_date"
                    name="registration_date"
                    type="date"
                    defaultValue={new Date().toISOString().slice(0, 10)}
                  />
                </FormField>

                <FormField
                  label={t("admin.columns.location")}
                  htmlFor="tole_or_village"
                  error={state?.errors?.["address.tole_or_village"]?.[0]}
                >
                  <Input
                    id="tole_or_village"
                    name="tole_or_village"
                    placeholder="Tole / Village"
                  />
                </FormField>

                <RegionPicker
                  regions={regions}
                  name="region_id"
                  error={state?.errors?.["address.region_id"]?.[0]}
                />
              </>
            )}

            <div className="sm:col-span-2">
              <FormField
                label={t("admin.columns.notes")}
                htmlFor="notes"
                error={state?.errors?.notes?.[0]}
              >
                <Textarea
                  id="notes"
                  name="notes"
                  rows={3}
                  defaultValue={farmer?.notes ?? ""}
                />
              </FormField>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-end gap-3 border-t border-line pt-4">
            <Link
              href={backHref}
              className={buttonStyles({ variant: "ghost", size: "sm" })}
            >
              {t("common.cancel")}
            </Link>
            <Button
              type="submit"
              loading={busy}
              className="bg-brand-600 text-white hover:bg-brand-700"
            >
              <Check className="mr-1.5 size-4" />
              {busy ? t("common.saving") : t("common.save")}
            </Button>
          </div>
        </Card>
      </form>
    </div>
  );
}
