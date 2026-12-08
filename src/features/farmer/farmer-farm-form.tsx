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
import { createFarmAction, updateFarmAction } from "@/features/admin/farms/actions";
import { RegionPicker } from "@/features/admin/farmers/region-picker";
import type {
  AdminActionResult,
  AdminFarmDetail,
  AdminRegion,
} from "@/features/admin/types";
import { dashboardLabel } from "@/features/dashboard/labels";
import { useTranslation } from "@/hooks/use-translation";

const farmTypes = ["dairy", "mixed", "calf_rearing", "other"] as const;
const farmStatuses = ["active", "inactive"] as const;

export function FarmerFarmForm({
  mode,
  farm,
  regions = [],
}: {
  mode: "create" | "edit";
  farm?: AdminFarmDetail;
  regions?: AdminRegion[];
}) {
  const { t } = useTranslation();
  const router = useRouter();
  const toast = useToast();
  const [isNavigating, startTransition] = useTransition();

  const [state, formAction, isPending] = useActionState<
    AdminActionResult<AdminFarmDetail> | null,
    FormData
  >(async (prev, formData) => {
    const result =
      mode === "edit" && farm
        ? await updateFarmAction(farm.farm_code, prev, formData)
        : await createFarmAction(prev, formData);

    if (result.success) {
      toast.queueSuccess(result.message);
      const code = result.data?.farm_code ?? farm?.farm_code;
      startTransition(() => {
        router.push(code ? `/farmer/farms/${encodeURIComponent(code)}` : "/farmer/farms");
      });
    } else {
      toast.error(result.message);
    }
    return result;
  }, null);

  const busy = isPending || isNavigating;
  const backHref =
    mode === "edit" && farm
      ? `/farmer/farms/${encodeURIComponent(farm.farm_code)}`
      : "/farmer/farms";

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div className="flex items-center gap-3">
        <Link
          href={backHref}
          aria-label={t("common.back")}
          className={buttonStyles({
            variant: "ghost",
            size: "icon",
            className: "size-10",
          })}
        >
          <ArrowLeft aria-hidden="true" />
        </Link>
        <div className="min-w-0">
          <h1 className="text-xl font-bold tracking-tight text-ink">
            {mode === "create" ? t("farmer.farms.add") : t("farmer.farms.edit")}
          </h1>
          <p className="text-sm text-muted">{t("farmer.farms.formHint")}</p>
        </div>
      </div>

      {state && !state.success && (
        <Alert tone="danger" title={t("common.error")}>
          {state.message}
        </Alert>
      )}

      <form action={formAction}>
        <Card className="space-y-5">
          <FormField
            label={t("farmer.farms.name")}
            htmlFor="farm_name"
            required
            error={state?.errors?.farm_name?.[0]}
          >
            <Input
              id="farm_name"
              name="farm_name"
              required
              autoComplete="off"
              defaultValue={farm?.farm_name ?? ""}
            />
          </FormField>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label={t("farmer.farms.type")}
              htmlFor="farm_type"
              error={state?.errors?.farm_type?.[0]}
            >
              <Select
                id="farm_type"
                name="farm_type"
                defaultValue={farm?.farm_type ?? "dairy"}
              >
                {farmTypes.map((type) => (
                  <option key={type} value={type}>
                    {dashboardLabel(t, "farmType", type)}
                  </option>
                ))}
              </Select>
            </FormField>

            <FormField
              label={t("farmer.farms.status")}
              htmlFor="farm_status"
              error={state?.errors?.farm_status?.[0]}
            >
              <Select
                id="farm_status"
                name="farm_status"
                defaultValue={farm?.farm_status ?? "active"}
              >
                {farmStatuses.map((status) => (
                  <option key={status} value={status}>
                    {dashboardLabel(t, "farmStatus", status)}
                  </option>
                ))}
              </Select>
            </FormField>
          </div>

          <div className="space-y-4 border-t border-line pt-4">
            <h2 className="text-sm font-bold text-ink">{t("farmer.farms.location")}</h2>
            <FormField
              label={t("farmer.farms.village")}
              htmlFor="tole_or_village"
              error={state?.errors?.["address.tole_or_village"]?.[0]}
            >
              <Input
                id="tole_or_village"
                name="tole_or_village"
                defaultValue={farm?.address?.tole_or_village ?? ""}
              />
            </FormField>
            {regions.length > 0 && (
              <RegionPicker
                regions={regions}
                name="region_id"
                wardName="ward_number"
                defaultRegionId={farm?.address?.region?.id ?? null}
                defaultWardNumber={farm?.address?.ward_number ?? null}
                error={state?.errors?.["address.region_id"]?.[0]}
              />
            )}
          </div>

          <div className="grid gap-4 border-t border-line pt-4 sm:grid-cols-2">
            <FormField
              label={t("farmer.farms.contactPerson")}
              htmlFor="contact_person"
              error={state?.errors?.contact_person?.[0]}
            >
              <Input
                id="contact_person"
                name="contact_person"
                defaultValue={farm?.contact_person ?? ""}
              />
            </FormField>
            <FormField
              label={t("farmer.farms.contactPhone")}
              htmlFor="contact_phone"
              error={state?.errors?.contact_phone?.[0]}
            >
              <Input
                id="contact_phone"
                name="contact_phone"
                inputMode="tel"
                dir="ltr"
                defaultValue={farm?.contact_phone ?? ""}
              />
            </FormField>
          </div>

          <FormField
            label={t("farmer.panel.notes")}
            htmlFor="notes"
            error={state?.errors?.notes?.[0]}
          >
            <Textarea id="notes" name="notes" rows={3} defaultValue={farm?.notes ?? ""} />
          </FormField>

          <div className="flex flex-col-reverse gap-2 border-t border-line pt-4 sm:flex-row sm:justify-end">
            <Link
              href={backHref}
              className={buttonStyles({ variant: "secondary", size: "lg" })}
            >
              {t("common.cancel")}
            </Link>
            <Button type="submit" size="lg" loading={busy}>
              <Check aria-hidden="true" />
              {busy ? t("common.saving") : t("common.save")}
            </Button>
          </div>
        </Card>
      </form>
    </div>
  );
}
