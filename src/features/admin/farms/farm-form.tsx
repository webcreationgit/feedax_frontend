"use client";

import { ArrowLeft, Check } from "lucide-react";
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
import { useToast } from "@/components/ui/toast";
import { RegionPicker } from "@/features/admin/farmers/region-picker";
import type {
  AdminActionResult,
  AdminAddress,
  AdminFarmDetail,
  AdminFarmerRow,
  AdminRegion,
} from "@/features/admin/types";
import type { ShedEnvironmentOption } from "@/features/admin/feedback-data";
import { dashboardLabel } from "@/features/dashboard/labels";
import { useTranslation } from "@/hooks/use-translation";
import { cn } from "@/utils/cn";

import { createFarmAction, updateFarmAction } from "./actions";

const farmTypes = ["dairy", "mixed", "calf_rearing", "other"] as const;
const farmStatuses = ["active", "inactive"] as const;
const recordingModes = ["farm_total", "per_animal", "both"] as const;
const areaUnits = ["ropani", "bigha", "kattha", "acre", "hectare", "sq_m"] as const;

function primaryAddressIndex(farmer: AdminFarmerRow | null) {
  if (!farmer?.addresses?.length) return -1;
  const primaryIndex = farmer.addresses.findIndex((address) => address.is_primary);
  return primaryIndex >= 0 ? primaryIndex : 0;
}

function regionPathLabel(regionId: number | null | undefined, regions: AdminRegion[], isNe: boolean) {
  if (!regionId) return "";
  const byId = new Map(regions.map((region) => [region.id, region]));
  const names: string[] = [];
  let current = byId.get(regionId);
  while (current) {
    const name = isNe ? current.name_ne : current.name_en;
    if (name && current.level !== "ward") names.unshift(name);
    current = current.parent_id ? byId.get(current.parent_id) : undefined;
  }
  return names.join(", ");
}

function addressOptionLabel(
  address: AdminAddress,
  regions: AdminRegion[],
  isNe: boolean,
) {
  const parts: string[] = [];
  if (address.tole_or_village) parts.push(address.tole_or_village);
  if (address.ward_number) parts.push(isNe ? `वडा ${address.ward_number}` : `Ward ${address.ward_number}`);
  const regionPath = regionPathLabel(address.region?.id, regions, isNe);
  if (regionPath) parts.push(regionPath);
  if (address.address_details) parts.push(address.address_details);
  const label = parts.join(", ") || (isNe ? "ठेगाना" : "Address");
  return address.is_primary
    ? `${label} (${isNe ? "मुख्य" : "Primary"})`
    : label;
}

export function FarmForm({
  mode,
  farm,
  farmers = [],
  regions = [],
  defaultFarmerCode = "",
  shedEnvironments = [],
}: {
  mode: "create" | "edit";
  farm?: AdminFarmDetail;
  farmers?: AdminFarmerRow[];
  regions?: AdminRegion[];
  defaultFarmerCode?: string;
  shedEnvironments?: ShedEnvironmentOption[];
}) {
  const { t, locale } = useTranslation();
  const isNe = locale === "ne";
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

  const initialOwner = farmers.find((f) => f.farmer_code === defaultFarmerCode) ?? null;
  const initialOwnerAddress =
    initialOwner?.addresses?.[primaryAddressIndex(initialOwner)] ?? null;

  const [ownerCode, setOwnerCode] = useState(defaultFarmerCode);
  const [pickedAddressIndex, setPickedAddressIndex] = useState(
    primaryAddressIndex(initialOwner),
  );
  const [regionSyncKey, setRegionSyncKey] = useState(0);
  const [contactPerson, setContactPerson] = useState(
    farm?.contact_person ?? initialOwner?.full_name ?? "",
  );
  const [contactPhone, setContactPhone] = useState(
    farm?.contact_phone ?? initialOwner?.mobile ?? "",
  );
  const [toleOrVillage, setToleOrVillage] = useState(
    farm?.address?.tole_or_village ?? initialOwnerAddress?.tole_or_village ?? "",
  );

  const selectedOwner = farmers.find((f) => f.farmer_code === ownerCode) ?? null;
  const ownerAddresses = selectedOwner?.addresses ?? [];
  const pickedAddress =
    pickedAddressIndex >= 0 ? (ownerAddresses[pickedAddressIndex] ?? null) : null;
  const defaultRegionId = farm?.address?.region?.id ?? pickedAddress?.region?.id ?? null;
  const defaultWardNumber = farm?.address?.ward_number ?? pickedAddress?.ward_number ?? null;

  function selectFarmer(code: string) {
    const farmer = farmers.find((f) => f.farmer_code === code) ?? null;
    const index = primaryAddressIndex(farmer);
    const address = index >= 0 ? farmer?.addresses?.[index] : null;
    setOwnerCode(code);
    setPickedAddressIndex(index);
    setContactPerson(farmer?.full_name ?? "");
    setContactPhone(farmer?.mobile ?? "");
    setToleOrVillage(address?.tole_or_village ?? "");
    setRegionSyncKey((current) => current + 1);
  }

  function selectOwnerAddress(value: string) {
    if (value === "custom") {
      setPickedAddressIndex(-1);
      setToleOrVillage("");
      setRegionSyncKey((current) => current + 1);
      return;
    }
    const index = Number(value);
    const address = ownerAddresses[index] ?? null;
    setPickedAddressIndex(index);
    setToleOrVillage(address?.tole_or_village ?? "");
    setRegionSyncKey((current) => current + 1);
  }

  const backHref =
    mode === "edit" && farm ? `/admin/farms/${farm.farm_code}` : "/admin/farms";

  const sectionTitle =
    "border-b border-line pb-2.5 text-base font-bold tracking-tight text-ink";

  return (
    <div className="space-y-5 font-['Nunito',sans-serif]">
      <div className="flex items-center gap-3">
        <Link
          href={backHref}
          className={cn(
            buttonStyles({ variant: "ghost", size: "icon" }),
            "size-9 border border-line bg-surface text-muted hover:text-ink",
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
        <Card className="border border-line bg-surface">
          <div className="space-y-6">
          <section className="space-y-4">
            <h2 className={sectionTitle}>{isNe ? "फार्म विवरण" : "Farm details"}</h2>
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
                  value={ownerCode}
                  onChange={(event) => selectFarmer(event.target.value)}
                >
                  <option value="" disabled>
                    {isNe ? "किसान छान्नुहोस्..." : "Select farmer..."}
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
              label={isNe ? "शेड वातावरण" : "Shed environment"}
              htmlFor="shed_environment_id"
              error={state?.errors?.shed_environment_id?.[0]}
            >
              <Select
                id="shed_environment_id"
                name="shed_environment_id"
                defaultValue={farm?.shed_environment_id ? String(farm.shed_environment_id) : ""}
              >
                <option value="">{isNe ? "छान्नुहोस् (वैकल्पिक)" : "Select (optional)"}</option>
                {shedEnvironments.map((env) => (
                  <option key={env.id} value={env.id}>
                    {isNe ? env.name_ne : (env.name_en ?? env.name_ne)}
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

            <FormField
              label={isNe ? "फार्म क्षेत्रफल" : "Land area"}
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
              label={isNe ? "क्षेत्रफल एकाइ" : "Area unit"}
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
            </div>
          </section>

          <section className="space-y-4">
            <h2 className={sectionTitle}>{isNe ? "सम्पर्क" : "Contact"}</h2>
            <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label={isNe ? "सम्पर्क व्यक्ति" : "Contact person"}
              htmlFor="contact_person"
              error={state?.errors?.contact_person?.[0]}
            >
              <Input
                id="contact_person"
                name="contact_person"
                value={contactPerson}
                onChange={(event) => setContactPerson(event.target.value)}
              />
            </FormField>

            <FormField
              label={isNe ? "सम्पर्क फोन" : "Contact phone"}
              htmlFor="contact_phone"
              error={state?.errors?.contact_phone?.[0]}
            >
              <Input
                id="contact_phone"
                name="contact_phone"
                dir="ltr"
                value={contactPhone}
                onChange={(event) => setContactPhone(event.target.value)}
              />
            </FormField>
            </div>
          </section>

          {regions.length > 0 && (
            <section className="space-y-4">
              <h2 className={sectionTitle}>{isNe ? "स्थान" : "Location"}</h2>

              {mode === "create" && selectedOwner && ownerAddresses.length > 0 && (
                <FormField
                  label={isNe ? "किसानको ठेगाना" : "Farmer address"}
                  htmlFor="farmer_address_pick"
                  hint={
                    isNe
                      ? "छानिएको ठेगाना तल स्वतः भरिन्छ। फार्म अर्कै स्थानमा भए फरक ठेगाना छान्नुहोस् वा तल सम्पादन गर्नुहोस्।"
                      : "The selected address fills the fields below. Choose another address or edit them if the farm is elsewhere."
                  }
                >
                  <Select
                    id="farmer_address_pick"
                    value={pickedAddressIndex >= 0 ? String(pickedAddressIndex) : "custom"}
                    onChange={(event) => selectOwnerAddress(event.target.value)}
                  >
                    {ownerAddresses.map((address, index) => (
                      <option key={address.id ?? index} value={String(index)}>
                        {addressOptionLabel(address, regions, isNe)}
                      </option>
                    ))}
                    <option value="custom">
                      {isNe ? "फरक ठेगाना (आफैं लेख्नुहोस्)" : "Different address (enter manually)"}
                    </option>
                  </Select>
                </FormField>
              )}

              {mode === "create" && selectedOwner && ownerAddresses.length === 0 && (
                <p className="text-xs text-muted">
                  {isNe
                    ? "यो किसानको प्रोफाइलमा ठेगाना छैन। तल आफैं लेख्नुहोस्।"
                    : "This farmer has no saved address. Enter the location below."}
                </p>
              )}

              <FormField
                label={t("admin.columns.location")}
                htmlFor="farm_tole_or_village"
                error={state?.errors?.["address.tole_or_village"]?.[0]}
              >
                <Input
                  id="farm_tole_or_village"
                  name="tole_or_village"
                  placeholder={isNe ? "टोल / गाउँ" : "Tole / Village"}
                  value={toleOrVillage}
                  onChange={(event) => setToleOrVillage(event.target.value)}
                />
              </FormField>

              <RegionPicker
                key={`${ownerCode}:${pickedAddressIndex}:${regionSyncKey}`}
                regions={regions}
                name="region_id"
                wardName="ward_number"
                defaultRegionId={defaultRegionId}
                defaultWardNumber={defaultWardNumber}
                error={state?.errors?.["address.region_id"]?.[0]}
              />
            </section>
          )}

          <section className="space-y-4">
            <h2 className={sectionTitle}>{isNe ? "नोट" : "Notes"}</h2>
            <FormField
              label={t("admin.columns.notes")}
              htmlFor="notes"
              error={state?.errors?.notes?.[0]}
            >
              <Textarea id="notes" name="notes" rows={3} defaultValue={farm?.notes ?? ""} />
            </FormField>
          </section>
          </div>

          <div className="mt-6 flex items-center justify-end gap-3 border-t border-line pt-4">
            <Link href={backHref} className={buttonStyles({ variant: "ghost", size: "sm" })}>
              {t("common.cancel")}
            </Link>
            <Button type="submit" size="sm" loading={busy}>
              <Check className="size-4" />
              {busy ? t("common.saving") : t("common.save")}
            </Button>
          </div>
        </Card>
      </form>
    </div>
  );
}
