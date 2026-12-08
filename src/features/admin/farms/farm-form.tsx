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
import { RegionPicker } from "@/features/admin/farmers/region-picker";
import type {
  AdminActionResult,
  AdminFarmDetail,
  AdminFarmerRow,
  AdminRegion,
} from "@/features/admin/types";
import { dashboardLabel } from "@/features/dashboard/labels";
import { useTranslation } from "@/hooks/use-translation";
import { cn } from "@/utils/cn";

import { createFarmAction, updateFarmAction } from "./actions";

const farmTypes = ["dairy", "mixed", "calf_rearing", "other"] as const;
const farmStatuses = ["active", "inactive"] as const;
const recordingModes = ["farm_total", "per_animal", "both"] as const;
const areaUnits = ["ropani", "bigha", "kattha", "acre", "hectare", "sq_m"] as const;

export function FarmForm({
  mode,
  farm,
  farmers = [],
  regions = [],
  defaultFarmerCode = "",
}: {
  mode: "create" | "edit";
  farm?: AdminFarmDetail;
  farmers?: AdminFarmerRow[];
  regions?: AdminRegion[];
  defaultFarmerCode?: string;
}) {
  const { t } = useTranslation();
  const router = useRouter();
  const toast = useToast();
  const [isNavigating, startTransition] = useTransition();

  const [state, formAction, isPending] = useActionState<
    AdminActionResult<AdminFarmDetail> | null,
    FormData
  >(async (prev, fd) => {
    const res =
      mode === "edit" && farm
        ? await updateFarmAction(farm.farm_code, prev, fd)
        : await createFarmAction(prev, fd);

    if (res.success) {
      toast.queueSuccess(res.message);
      startTransition(() => {
        router.push("/admin/farms");
      });
    } else {
      toast.error(res.message);
    }
    return res;
  }, null);

  const busy = isPending || isNavigating;

  const backHref =
    mode === "edit" && farm ? `/admin/farms/${farm.farm_code}` : "/admin/farms";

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
              ? t("admin.farms.create")
              : `${t("admin.farms.edit")} · ${farm?.farm_code ?? ""}`}
          </h1>
          <p className="text-xs text-muted">{t("admin.farms.description")}</p>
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
              htmlFor="farm_name"
              required
              error={state?.errors?.farm_name?.[0]}
            >
              <Input
                id="farm_name"
                name="farm_name"
                required
                defaultValue={farm?.farm_name ?? ""}
              />
            </FormField>

            {mode === "create" && (
              <FormField
                label={t("admin.columns.owner")}
                htmlFor="owner_farmer_code"
                required
                error={
                  state?.errors?.owner_farmer_code?.[0] ??
                  state?.errors?.owner_farmer_id?.[0]
                }
              >
                <Select
                  id="owner_farmer_code"
                  name="owner_farmer_code"
                  required
                  defaultValue={defaultFarmerCode}
                >
                  <option value="" disabled>
                    Select farmer...
                  </option>
                  {farmers.map((f) => (
                    <option key={f.farmer_code} value={f.farmer_code}>
                      {f.full_name} ({f.farmer_code} · {f.mobile})
                    </option>
                  ))}
                </Select>
              </FormField>
            )}

            <FormField
              label={t("admin.columns.type")}
              htmlFor="farm_type"
              error={state?.errors?.farm_type?.[0]}
            >
              <Select
                id="farm_type"
                name="farm_type"
                defaultValue={farm?.farm_type ?? "dairy"}
              >
                {farmTypes.map((ft) => (
                  <option key={ft} value={ft}>
                    {dashboardLabel(t, "farmType", ft)}
                  </option>
                ))}
              </Select>
            </FormField>

            <FormField
              label={t("admin.columns.status")}
              htmlFor="farm_status"
              error={state?.errors?.farm_status?.[0]}
            >
              <Select
                id="farm_status"
                name="farm_status"
                defaultValue={farm?.farm_status ?? "active"}
              >
                {farmStatuses.map((fs) => (
                  <option key={fs} value={fs}>
                    {dashboardLabel(t, "farmStatus", fs)}
                  </option>
                ))}
              </Select>
            </FormField>

            <FormField
              label={t("admin.columns.capacity")}
              htmlFor="livestock_capacity"
              error={state?.errors?.livestock_capacity?.[0]}
            >
              <Input
                id="livestock_capacity"
                name="livestock_capacity"
                type="number"
                min={1}
                defaultValue={farm?.livestock_capacity ?? ""}
              />
            </FormField>

            <div className="grid grid-cols-2 gap-3">
              <FormField
                label="Farm Size / Land Area"
                htmlFor="land_area"
                error={state?.errors?.land_area?.[0]}
              >
                <Input
                  id="land_area"
                  name="land_area"
                  type="number"
                  step="0.01"
                  min={0}
                  defaultValue={farm?.land_area ?? ""}
                />
              </FormField>
              <FormField
                label="Area Unit"
                htmlFor="land_area_unit"
                error={state?.errors?.land_area_unit?.[0]}
              >
                <Select
                  id="land_area_unit"
                  name="land_area_unit"
                  defaultValue={farm?.land_area_unit ?? "ropani"}
                >
                  {areaUnits.map((u) => (
                    <option key={u} value={u}>
                      {u.replace("_", " ")}
                    </option>
                  ))}
                </Select>
              </FormField>
            </div>

            <FormField
              label={t("admin.columns.recordingMode")}
              htmlFor="milk_recording_mode"
              error={state?.errors?.milk_recording_mode?.[0]}
            >
              <Select
                id="milk_recording_mode"
                name="milk_recording_mode"
                defaultValue={farm?.milk_recording_mode ?? "farm_total"}
              >
                {recordingModes.map((rm) => (
                  <option key={rm} value={rm}>
                    {rm.replace("_", " ")}
                  </option>
                ))}
              </Select>
            </FormField>

            <FormField
              label={t("admin.columns.established")}
              htmlFor="established_date"
              error={state?.errors?.established_date?.[0]}
            >
              <Input
                id="established_date"
                name="established_date"
                type="date"
                defaultValue={farm?.established_date ?? ""}
              />
            </FormField>

            <FormField
              label="Contact Person"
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
              label="Contact Phone"
              htmlFor="contact_phone"
              error={state?.errors?.contact_phone?.[0]}
            >
              <Input
                id="contact_phone"
                name="contact_phone"
                dir="ltr"
                defaultValue={farm?.contact_phone ?? ""}
              />
            </FormField>

            {regions.length > 0 && (
              <>
                <FormField
                  label={t("admin.columns.location")}
                  htmlFor="farm_tole_or_village"
                  error={state?.errors?.["address.tole_or_village"]?.[0]}
                >
                  <Input
                    id="farm_tole_or_village"
                    name="tole_or_village"
                    placeholder="Tole / Village"
                    defaultValue={farm?.address?.tole_or_village ?? ""}
                  />
                </FormField>
                <RegionPicker
                  regions={regions}
                  name="region_id"
                  wardName="ward_number"
                  defaultRegionId={farm?.address?.region?.id ?? null}
                  defaultWardNumber={farm?.address?.ward_number ?? null}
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
                <Textarea id="notes" name="notes" rows={3} defaultValue={farm?.notes ?? ""} />
              </FormField>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-end gap-3 border-t border-line pt-4">
            <Link href={backHref} className={buttonStyles({ variant: "ghost", size: "sm" })}>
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
