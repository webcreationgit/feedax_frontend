"use client";

import { ArrowLeft, Check } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState, useTransition } from "react";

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
import { cn } from "@/utils/cn";

import { createFarmerAction, updateFarmerAction } from "./actions";
import { RegionPicker } from "./region-picker";

const farmerTypes = ["feedax", "non_feedax", "unknown"] as const;

function nationalMobile(mobile: string | null | undefined): string {
  if (!mobile) return "";
  return mobile.replace(/^\+(977|91)/, "");
}

export function FarmerForm({
  mode,
  farmer,
  regions = [],
  listPath = "/admin/farmers",
}: {
  mode: "create" | "edit";
  farmer?: AdminFarmerDetail;
  regions?: AdminRegion[];
  listPath?: string;
}) {
  const { t } = useTranslation();
  const router = useRouter();
  const toast = useToast();
  const [isNavigating, startTransition] = useTransition();
  const [callingCode, setCallingCode] = useState("+977");
  const [countries, setCountries] = useState<Array<{ code: string; name_en: string; name_ne: string; calling_code: string }>>([]);

  useEffect(() => {
    void fetch("/api/public/countries", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((payload: { countries?: Array<{ code: string; name_en: string; name_ne: string; calling_code: string }> } | null) => {
        const list = payload?.countries ?? [];
        setCountries(list);
        if (list[0]?.calling_code) setCallingCode(list.find((c) => c.code === "NP")?.calling_code ?? list[0].calling_code);
      })
      .catch(() => undefined);
  }, []);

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
        router.push(listPath);
      });
    } else {
      toast.error(res.message);
    }
    return res;
  }, null);

  const busy = isPending || isNavigating;

  const backHref =
    mode === "edit" && farmer ? `${listPath}/${farmer.farmer_code}` : listPath;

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

            {mode === "create" && countries.length > 1 && (
              <FormField label={t("admin.columns.country")} htmlFor="farmer-country">
                <Select
                  id="farmer-country"
                  value={callingCode}
                  onChange={(e) => setCallingCode(e.target.value)}
                >
                  {countries.map((country) => (
                    <option key={country.code} value={country.calling_code}>
                      {country.name_en} ({country.calling_code})
                    </option>
                  ))}
                </Select>
              </FormField>
            )}
            <input type="hidden" name="calling_code" value={callingCode} />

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
                defaultValue={nationalMobile(farmer?.mobile)}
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
                defaultValue={nationalMobile(farmer?.alternate_mobile)}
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
