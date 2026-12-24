"use client";

import { ArrowLeft, HeartPulse, Pill, Syringe } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useMemo, useState } from "react";

import { Alert } from "@/components/ui/alert";
import { Button, buttonStyles } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/ui/page-header";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toast";
import {
  createBulkClinicalAction,
  createDewormingAction,
  createHealthFromOverviewAction,
  createVaccinationFromOverviewAction,
} from "@/features/admin/animals/actions";
import { InlineFeedProductPicker, type SelectedFeedProduct } from "@/features/finance/feed-product-selector";
import type { AdminFeedCategory } from "@/features/admin/feed/types";
import type { AdminVaccinationSchedule } from "@/features/admin/animals/types";
import type {
  AdminFeedProduct,
  AdminMeasurementUnit,
} from "@/features/admin/feed/types";
import type { LivestockPickerOptions } from "@/features/admin/picker-data";
import type { AdminActionResult } from "@/features/admin/types";
import { submitFarmerAction } from "@/features/farmer/farmer-action-form";
import {
  farmerEnumLabel,
  savePreferredFarmerFarm,
  usePreferredFarmerFarm,
} from "@/features/farmer/labels";
import { useTranslation } from "@/hooks/use-translation";

export type HealthCreateMode = "health" | "supplement" | "vaccination" | "deworming";

const healthCategories = [
  "illness",
  "injury",
  "checkup",
  "treatment",
  "deworming",
  "other",
] as const;

const healthStatuses = [
  "under_treatment",
  "recovering",
  "recovered",
  "follow_up_required",
  "chronic",
] as const;

function addDaysIso(dateStr: string, days: number): string {
  if (!dateStr) return "";
  const date = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(date.getTime())) return "";
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}

export function FarmerHealthCreateView({
  pickerOptions,
  schedules,
  supplementProducts,
  supplementCategories = [],
  measurementUnits,
  initialMode = "health",
  initialFarmCode = "",
  initialAnimalCode = "",
}: {
  pickerOptions: LivestockPickerOptions;
  schedules: AdminVaccinationSchedule[];
  supplementProducts: AdminFeedProduct[];
  supplementCategories?: AdminFeedCategory[];
  measurementUnits: AdminMeasurementUnit[];
  initialMode?: HealthCreateMode;
  initialFarmCode?: string;
  initialAnimalCode?: string;
}) {
  const { t, locale } = useTranslation();
  const isNe = locale === "ne";
  const toast = useToast();
  const router = useRouter();

  const [mode, setMode] = useState<HealthCreateMode>(initialMode);
  const preferredFarm = usePreferredFarmerFarm();
  const [manualFarmCode, setManualFarmCode] = useState<string | null>(null);
  const formFarmCode =
    manualFarmCode ??
    (initialFarmCode ||
      preferredFarm ||
      pickerOptions.farms[0]?.farm_code ||
      "");
  const [formAnimalCode, setFormAnimalCode] =
    useState<string>(initialAnimalCode);
  const [bulkCodes, setBulkCodes] = useState<string[]>(
    initialAnimalCode ? [initialAnimalCode] : [],
  );
  const [selectedSupplements, setSelectedSupplements] = useState<SelectedFeedProduct[]>([]);

  const [supplementProductId, setSupplementProductId] = useState<string>("");
  const [supplementUnitId, setSupplementUnitId] = useState<string>(
    measurementUnits[0] ? String(measurementUnits[0].id) : "",
  );

  const todayIso = new Date().toISOString().slice(0, 10);
  const [vaccineName, setVaccineName] = useState<string>("");
  const [vaccinationDate, setVaccinationDate] = useState<string>(todayIso);
  const [nextDueDate, setNextDueDate] = useState<string>("");

  const farmAnimals = useMemo(() => {
    if (!formFarmCode) return pickerOptions.animals;
    return pickerOptions.animals.filter(
      (a) =>
        a.farm_code === formFarmCode &&
        (a.animal_status === "active" || !a.animal_status),
    );
  }, [formFarmCode, pickerOptions.animals]);

  const selectedAnimalSpecies = useMemo(() => {
    if (!formAnimalCode) return null;
    const matched = pickerOptions.animals.find(
      (a) => a.animal_code === formAnimalCode,
    );
    return matched?.animal_type ? matched.animal_type.toLowerCase() : null;
  }, [formAnimalCode, pickerOptions.animals]);

  const filteredSupplementProducts = useMemo(() => {
    if (!selectedAnimalSpecies) return supplementProducts;
    return supplementProducts.filter((p) => {
      if (
        !Array.isArray(p.applicable_species) ||
        p.applicable_species.length === 0
      ) {
        return true;
      }
      const norm = p.applicable_species.map((s) => s.toLowerCase());
      if (
        selectedAnimalSpecies === "cow" ||
        selectedAnimalSpecies === "cattle"
      ) {
        return norm.includes("cow") || norm.includes("cattle");
      }
      return norm.includes(selectedAnimalSpecies);
    });
  }, [supplementProducts, selectedAnimalSpecies]);

  const selectedSupplement = useMemo(
    () =>
      supplementProducts.find((p) => String(p.id) === supplementProductId) ??
      null,
    [supplementProducts, supplementProductId],
  );

  const backHref =
    mode === "vaccination"
      ? "/farmer/health?tab=vaccines"
      : mode === "deworming"
        ? "/farmer/health?tab=deworming"
        : "/farmer/health";

  const [healthState, healthAction, isSavingHealth] = useActionState(
    async (prev: AdminActionResult | null, fd: FormData) => {
      if (mode === "deworming") {
        const codes = fd.getAll("animal_codes").map(String).filter(Boolean);
        const res =
          codes.length > 1
            ? await createBulkClinicalAction(prev, fd)
            : await createDewormingAction(String(fd.get("animal_code") ?? ""), fd);
        if (res.success) {
          toast.success(res.message);
          router.push("/farmer/health?tab=deworming");
          router.refresh();
        } else {
          toast.error(res.message);
        }
        return res;
      }
      if (mode === "supplement" && selectedSupplements.length > 0) {
        const first = selectedSupplements[0];
        if (first.feed_product_id) fd.set("feed_product_id", String(first.feed_product_id));
      }
      const res = await createHealthFromOverviewAction(prev, fd);
      if (res.success && mode === "supplement" && selectedSupplements.length > 1) {
        for (const extra of selectedSupplements.slice(1)) {
          if (!extra.feed_product_id) continue;
          const extraFd = new FormData();
          extraFd.set("animal_code", String(fd.get("animal_code") ?? ""));
          extraFd.set("record_date", String(fd.get("record_date") ?? ""));
          extraFd.set("record_kind", "supplement");
          extraFd.set("health_category", "other");
          extraFd.set("feed_product_id", String(extra.feed_product_id));
          extraFd.set("quantity", String(fd.get("quantity") ?? ""));
          extraFd.set("measurement_unit_id", String(fd.get("measurement_unit_id") ?? extra.default_unit_id ?? ""));
          extraFd.set("notes", String(fd.get("notes") ?? ""));
          const extraRes = await createHealthFromOverviewAction(null, extraFd);
          if (!extraRes.success) {
            toast.error(extraRes.message);
            return extraRes;
          }
        }
      }
      if (res.success) {
        toast.success(res.message);
        router.push("/farmer/health");
        router.refresh();
      } else {
        toast.error(res.message);
      }
      return res;
    },
    null,
  );

  const [vaccineState, vaccineAction, isSavingVaccine] = useActionState(
    async (prev: AdminActionResult | null, fd: FormData) => {
      const codes = fd.getAll("animal_codes").map(String).filter(Boolean);
      const res =
        codes.length > 1
          ? await createBulkClinicalAction(prev, fd)
          : await createVaccinationFromOverviewAction(prev, fd);
      if (res.success) {
        toast.success(res.message);
        router.push("/farmer/health?tab=vaccines");
        router.refresh();
      } else {
        toast.error(res.message);
      }
      return res;
    },
    null,
  );

  const handleFarmChange = (nextFarm: string) => {
    setManualFarmCode(nextFarm);
    savePreferredFarmerFarm(nextFarm);
    setFormAnimalCode("");
  };

  const handleScheduleSelect = (scheduleId: string) => {
    const matched = schedules.find((s) => String(s.id) === scheduleId);
    if (!matched) return;
    setVaccineName(matched.vaccine_name);
    if (matched.interval_days > 0) {
      setNextDueDate(
        addDaysIso(vaccinationDate || todayIso, matched.interval_days),
      );
    }
  };

  const pageTitle =
    mode === "vaccination"
      ? t("farmer.panel.addVaccination")
        : mode === "supplement"
        ? isNe
          ? "सप्लिमेन्ट रेकर्ड थप्नुहोस्"
          : "Add Supplement Record"
        : mode === "deworming"
          ? isNe
            ? "जुकाको औषधि रेकर्ड"
            : "Add Deworming Record"
          : t("farmer.panel.addHealth");

  return (
    <div className="w-full space-y-5">
      <PageHeader
        title={pageTitle}
        description={t("farmer.health.description")}
        actions={
          <Link
            href={backHref}
            className={buttonStyles({ variant: "secondary" })}
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            {t("common.back")}
          </Link>
        }
      />

      <Card className="w-full space-y-6 p-5 sm:p-6">
        {/* Clean Category Cards (Health Record | FEEDAX Supplements | Vaccination) */}
        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-wide text-muted">
            {isNe ? "अभिलेख प्रकार छान्नुहोस्" : "Record Category"}
          </p>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {(
              [
                {
                  id: "health",
                  label: isNe ? "स्वास्थ्य अभिलेख" : "Health Record",
                  Icon: HeartPulse,
                },
                {
                  id: "supplement",
                  label: isNe ? "सप्लिमेन्ट" : "Supplements",
                  Icon: Pill,
                },
                {
                  id: "vaccination",
                  label: t("farmer.panel.addVaccination"),
                  Icon: Syringe,
                },
                {
                  id: "deworming",
                  label: isNe ? "जुकाको औषधि" : "Deworming",
                  Icon: Pill,
                },
              ] as const
            ).map(({ id, label, Icon }) => {
              const active = mode === id;
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setMode(id)}
                  className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border px-4 py-4 text-center text-sm font-bold transition-colors ${
                    active
                      ? "border-brand-800 bg-brand-800 text-white"
                      : "border-line bg-canvas/40 text-ink hover:border-brand-700 hover:bg-brand-50/40"
                  }`}
                >
                  <Icon className="size-5" aria-hidden="true" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {mode !== "vaccination" && mode !== "deworming" ? (
          <>
            {healthState && !healthState.success && (
              <Alert tone="danger" title={healthState.message} />
            )}

            <form
              onSubmit={(event) => submitFarmerAction(event, healthAction)}
              className="space-y-4"
            >
              <input type="hidden" name="record_kind" value={mode} />
              {mode === "supplement" && (
                <input type="hidden" name="health_category" value="other" />
              )}

              <div
                className={
                  pickerOptions.farms.length > 1
                    ? "grid gap-4 sm:grid-cols-2"
                    : ""
                }
              >
                {pickerOptions.farms.length > 1 && (
                  <FormField
                    label={t("farmer.panel.selectFarm")}
                    htmlFor="fh-farm"
                  >
                    <Select
                      id="fh-farm"
                      value={formFarmCode}
                      onChange={(e) => handleFarmChange(e.target.value)}
                    >
                      <option value="">{t("farmer.panel.allFarms")}</option>
                      {pickerOptions.farms.map((farm) => (
                        <option key={farm.farm_code} value={farm.farm_code}>
                          {farm.farm_name}
                        </option>
                      ))}
                    </Select>
                  </FormField>
                )}

                <FormField
                  label={t("farmer.panel.selectAnimal")}
                  htmlFor="fh-animal"
                  required
                >
                  <Select
                    id="fh-animal"
                    name="animal_code"
                    value={formAnimalCode}
                    onChange={(e) => setFormAnimalCode(e.target.value)}
                    required
                  >
                    <option value="">{t("farmer.panel.selectAnimal")}</option>
                    {farmAnimals.map((animal) => (
                      <option
                        key={animal.animal_code}
                        value={animal.animal_code}
                      >
                        {animal.animal_name || animal.animal_code}
                      </option>
                    ))}
                  </Select>
                </FormField>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <FormField
                  label={t("farmer.panel.date")}
                  htmlFor="fh-date"
                  required
                >
                  <Input
                    id="fh-date"
                    name="record_date"
                    type="date"
                    defaultValue={todayIso}
                    required
                  />
                </FormField>

                {mode === "health" && (
                  <>
                    <FormField
                      label={t("admin.columns.category")}
                      htmlFor="fh-cat"
                      required
                    >
                      <Select
                        id="fh-cat"
                        name="health_category"
                        defaultValue="checkup"
                      >
                        {healthCategories.map((cat) => (
                          <option key={cat} value={cat}>
                            {farmerEnumLabel(t, "healthCategory", cat)}
                          </option>
                        ))}
                      </Select>
                    </FormField>

                    <FormField
                      label={t("admin.columns.status")}
                      htmlFor="fh-status"
                    >
                      <Select
                        id="fh-status"
                        name="health_status"
                        defaultValue="under_treatment"
                      >
                        {healthStatuses.map((status) => (
                          <option key={status} value={status}>
                            {farmerEnumLabel(t, "healthStatus", status)}
                          </option>
                        ))}
                      </Select>
                    </FormField>
                  </>
                )}
              </div>

              {mode === "supplement" && (
                <div className="space-y-3 rounded-xl border border-line bg-canvas/40 p-4">
                  <p className="text-xs font-semibold text-muted">
                    {isNe
                      ? "FEEDAX पोषण सप्लिमेन्ट — यो पशु उपचार वा निदान होइन।"
                      : "FEEDAX nutritional supplement — not a medical treatment or diagnosis."}
                  </p>
                  {filteredSupplementProducts.length === 0 ? (
                    <Alert tone="info">
                      {isNe
                        ? "हाल सक्रिय सप्लिमेन्ट उपलब्ध छैन।"
                        : "No active supplements available right now."}
                    </Alert>
                  ) : (
                    <>
                      <input
                        type="hidden"
                        name="feed_product_id"
                        value={selectedSupplements[0]?.feed_product_id ?? supplementProductId}
                      />
                      <InlineFeedProductPicker
                        products={filteredSupplementProducts}
                        categories={supplementCategories}
                        selected={selectedSupplements}
                        initialType="supplement"
                        allowCustom={false}
                        onChange={(next) => {
                          setSelectedSupplements(next);
                          const first = next[0];
                          if (first?.feed_product_id) {
                            setSupplementProductId(String(first.feed_product_id));
                            if (first.default_unit_id) {
                              setSupplementUnitId(String(first.default_unit_id));
                            }
                          }
                        }}
                      />
                    </>
                  )}

                  {selectedSupplement &&
                    (selectedSupplement.image_path ||
                      selectedSupplement.approved_usage ||
                      selectedSupplement.packaging_info) && (
                      <div className="flex items-start gap-3 rounded-lg border border-line bg-surface p-2.5 text-xs text-muted">
                        {selectedSupplement.image_path && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={`/api/feed-products/${selectedSupplement.id}/image`}
                            alt={selectedSupplement.product_name}
                            className="size-12 shrink-0 rounded-lg border border-line object-cover"
                          />
                        )}
                        <div className="min-w-0">
                          <p className="font-semibold text-ink">
                            {isNe && selectedSupplement.product_name_ne
                              ? selectedSupplement.product_name_ne
                              : selectedSupplement.product_name}
                          </p>
                          {selectedSupplement.packaging_info && (
                            <p>
                              {isNe ? "प्याकेजिङ" : "Packaging"}:{" "}
                              {selectedSupplement.packaging_info}
                            </p>
                          )}
                          {selectedSupplement.approved_usage && (
                            <p>
                              {isNe ? "स्वीकृत प्रयोग" : "Approved usage"}:{" "}
                              {selectedSupplement.approved_usage}
                            </p>
                          )}
                        </div>
                      </div>
                    )}

                  <div className="grid gap-4 sm:grid-cols-2">
                    <FormField
                      label={isNe ? "परिमाण" : "Quantity"}
                      htmlFor="fh-supp-qty"
                      required
                    >
                      <Input
                        id="fh-supp-qty"
                        name="quantity"
                        type="number"
                        inputMode="decimal"
                        min="0.01"
                        step="0.01"
                        required
                      />
                    </FormField>
                    <FormField
                      label={isNe ? "इकाई" : "Unit"}
                      htmlFor="fh-supp-unit"
                      required
                    >
                      <Select
                        id="fh-supp-unit"
                        name="measurement_unit_id"
                        required
                        value={supplementUnitId}
                        onChange={(e) => setSupplementUnitId(e.target.value)}
                      >
                        {measurementUnits.map((unit) => (
                          <option key={unit.id} value={unit.id}>
                            {isNe ? unit.unit_name_ne : unit.unit_name_en} (
                            {unit.unit_symbol})
                          </option>
                        ))}
                      </Select>
                    </FormField>
                  </div>
                </div>
              )}

              {mode === "health" && (
                <>
                  <div className="grid gap-4 sm:grid-cols-3">
                    <FormField
                      label={t("farmer.health.symptoms")}
                      htmlFor="fh-symp"
                    >
                      <Input
                        id="fh-symp"
                        name="symptoms_observed"
                        type="text"
                      />
                    </FormField>

                    <FormField
                      label={t("farmer.health.treatment")}
                      htmlFor="fh-treat"
                    >
                      <Input id="fh-treat" name="treatment" type="text" />
                    </FormField>

                    <FormField
                      label={t("farmer.health.medicine")}
                      htmlFor="fh-med"
                    >
                      <Input id="fh-med" name="medicine_name" type="text" />
                    </FormField>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <FormField label={t("farmer.health.vet")} htmlFor="fh-vet">
                      <Input id="fh-vet" name="veterinarian_name" type="text" />
                    </FormField>

                    <FormField
                      label={t("farmer.panel.health.nextCheckup")}
                      htmlFor="fh-next"
                    >
                      <Input
                        id="fh-next"
                        name="next_checkup_date"
                        type="date"
                      />
                    </FormField>
                  </div>
                </>
              )}

              {mode === "health" && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField label={isNe ? "खर्च (ऐच्छिक)" : "Cost (Optional)"} htmlFor="fh-cost">
                    <Input id="fh-cost" name="cost_amount" type="number" min="0" step="0.01" />
                  </FormField>
                  <FormField label={isNe ? "तिरेको रकम (ऐच्छिक)" : "Paid Amount (Optional)"} htmlFor="fh-paid">
                    <Input id="fh-paid" name="paid_amount" type="number" min="0" step="0.01" />
                  </FormField>
                </div>
              )}

              <FormField label={t("farmer.panel.notes")} htmlFor="fh-notes">
                <Textarea id="fh-notes" name="notes" rows={2} />
              </FormField>

              <div className="flex flex-col-reverse justify-end gap-2.5 pt-2 sm:flex-row">
                <Link
                  href="/farmer/health"
                  className={buttonStyles({ variant: "secondary" })}
                >
                  {t("farmer.panel.cancel")}
                </Link>
                <Button type="submit" disabled={isSavingHealth}>
                  {isSavingHealth
                    ? t("farmer.panel.saving")
                    : t("farmer.panel.save")}
                </Button>
              </div>
            </form>
          </>
        ) : mode === "deworming" ? (
          <>
            {healthState && !healthState.success && (
              <Alert tone="danger" title={healthState.message} />
            )}
            <form
              onSubmit={(event) => submitFarmerAction(event, healthAction)}
              className="space-y-4"
            >
              <input type="hidden" name="bulk_kind" value="deworming" />
              {pickerOptions.farms.length > 1 && (
                <FormField label={t("farmer.panel.selectFarm")} htmlFor="fd-farm">
                  <Select
                    id="fd-farm"
                    value={formFarmCode}
                    onChange={(e) => handleFarmChange(e.target.value)}
                  >
                    {pickerOptions.farms.map((farm) => (
                      <option key={farm.farm_code} value={farm.farm_code}>
                        {farm.farm_name}
                      </option>
                    ))}
                  </Select>
                </FormField>
              )}
              <FormField label={t("farmer.panel.selectAnimal")} htmlFor="fd-animal" required>
                <Select
                  id="fd-animal"
                  name="animal_code"
                  value={formAnimalCode}
                  onChange={(e) => {
                    setFormAnimalCode(e.target.value);
                    setBulkCodes(e.target.value ? [e.target.value] : []);
                  }}
                  required
                >
                  <option value="">{t("farmer.panel.selectAnimal")}</option>
                  {farmAnimals.map((animal) => (
                    <option key={animal.animal_code} value={animal.animal_code}>
                      {animal.animal_name || animal.animal_code}
                    </option>
                  ))}
                </Select>
              </FormField>
              {farmAnimals.length > 1 && (
                <div className="max-h-32 space-y-1 overflow-y-auto rounded-lg border border-line p-2">
                  <p className="text-xs font-semibold text-muted">
                    {isNe ? "एकै पटक धेरै पशु (ऐच्छिक)" : "Multiple animals (optional)"}
                  </p>
                  {farmAnimals.map((animal) => (
                    <label key={animal.animal_code} className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        name="animal_codes"
                        value={animal.animal_code}
                        checked={bulkCodes.includes(animal.animal_code)}
                        onChange={(e) =>
                          setBulkCodes((prev) =>
                            e.target.checked
                              ? [...prev, animal.animal_code]
                              : prev.filter((code) => code !== animal.animal_code),
                          )
                        }
                      />
                      {animal.animal_name || animal.animal_code}
                    </label>
                  ))}
                </div>
              )}
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField label={isNe ? "औषधि / उत्पादन" : "Product or medicine"} htmlFor="fd-product" required>
                  <Input id="fd-product" name="product_name" required />
                </FormField>
                <FormField label={t("farmer.panel.date")} htmlFor="fd-date" required>
                  <Input id="fd-date" name="administered_on" type="date" defaultValue={todayIso} required />
                </FormField>
                <FormField label={isNe ? "मात्रा (ऐच्छिक)" : "Dose (Optional)"} htmlFor="fd-dose">
                  <Input id="fd-dose" name="dose_quantity" type="number" min="0.001" step="0.001" />
                </FormField>
                <FormField label={isNe ? "इकाई (ऐच्छिक)" : "Dose unit (Optional)"} htmlFor="fd-unit">
                  <Input id="fd-unit" name="dose_unit" />
                </FormField>
                <FormField label={t("farmer.health.administeredBy")} htmlFor="fd-by">
                  <Input id="fd-by" name="administered_by" />
                </FormField>
                <FormField label={t("farmer.panel.health.nextDue")} htmlFor="fd-next">
                  <Input id="fd-next" name="next_due_date" type="date" />
                </FormField>
                <FormField label={isNe ? "खर्च (ऐच्छिक)" : "Cost (Optional)"} htmlFor="fd-cost">
                  <Input id="fd-cost" name="cost_amount" type="number" min="0" step="0.01" />
                </FormField>
                <FormField label={isNe ? "तिरेको रकम (ऐच्छिक)" : "Paid amount (Optional)"} htmlFor="fd-paid">
                  <Input id="fd-paid" name="paid_amount" type="number" min="0" step="0.01" />
                </FormField>
              </div>
              <FormField label={t("farmer.panel.notes")} htmlFor="fd-notes">
                <Textarea id="fd-notes" name="notes" rows={2} />
              </FormField>
              <div className="flex justify-end gap-2">
                <Button type="submit" disabled={isSavingHealth}>
                  {isSavingHealth ? t("farmer.panel.saving") : t("farmer.panel.save")}
                </Button>
              </div>
            </form>
          </>
        ) : (
          <>
            {vaccineState && !vaccineState.success && (
              <Alert tone="danger" title={vaccineState.message} />
            )}

            <form
              onSubmit={(event) => submitFarmerAction(event, vaccineAction)}
              className="space-y-4"
            >
              <input type="hidden" name="bulk_kind" value="vaccination" />
              <div
                className={
                  pickerOptions.farms.length > 1
                    ? "grid gap-4 sm:grid-cols-2"
                    : ""
                }
              >
                {pickerOptions.farms.length > 1 && (
                  <FormField
                    label={t("farmer.panel.selectFarm")}
                    htmlFor="fv-farm"
                  >
                    <Select
                      id="fv-farm"
                      value={formFarmCode}
                      onChange={(e) => handleFarmChange(e.target.value)}
                    >
                      <option value="">{t("farmer.panel.allFarms")}</option>
                      {pickerOptions.farms.map((farm) => (
                        <option key={farm.farm_code} value={farm.farm_code}>
                          {farm.farm_name}
                        </option>
                      ))}
                    </Select>
                  </FormField>
                )}

                <FormField
                  label={t("farmer.panel.selectAnimal")}
                  htmlFor="fv-animal"
                  required
                >
                  <Select
                    id="fv-animal"
                    name="animal_code"
                    value={formAnimalCode}
                    onChange={(e) => setFormAnimalCode(e.target.value)}
                    required
                  >
                    <option value="">{t("farmer.panel.selectAnimal")}</option>
                    {farmAnimals.map((animal) => (
                      <option
                        key={animal.animal_code}
                        value={animal.animal_code}
                      >
                        {animal.animal_name || animal.animal_code}
                      </option>
                    ))}
                  </Select>
                </FormField>
              </div>
              {farmAnimals.length > 1 && (
                <div className="max-h-32 space-y-1 overflow-y-auto rounded-lg border border-line p-2">
                  <p className="text-xs font-semibold text-muted">
                    {isNe ? "एकै पटक धेरै पशु (ऐच्छिक)" : "Multiple animals (optional)"}
                  </p>
                  {farmAnimals.map((animal) => (
                    <label key={`vax-${animal.animal_code}`} className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        name="animal_codes"
                        value={animal.animal_code}
                        checked={bulkCodes.includes(animal.animal_code)}
                        onChange={(e) =>
                          setBulkCodes((prev) =>
                            e.target.checked
                              ? [...prev, animal.animal_code]
                              : prev.filter((code) => code !== animal.animal_code),
                          )
                        }
                      />
                      {animal.animal_name || animal.animal_code}
                    </label>
                  ))}
                </div>
              )}

              {schedules.length > 0 && (
                <FormField
                  label={t("admin.animal.tab.vaccinations")}
                  htmlFor="fv-sched"
                >
                  <Select
                    id="fv-sched"
                    defaultValue=""
                    onChange={(e) => handleScheduleSelect(e.target.value)}
                  >
                    <option value="">
                      {isNe
                        ? "— खोप तालिका छान्नुहोस् (ऐच्छिक) —"
                        : "— Select vaccine schedule (optional) —"}
                    </option>
                    {schedules
                      .filter((s) => s.is_active)
                      .map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.vaccine_name} ({s.interval_days}d)
                        </option>
                      ))}
                  </Select>
                </FormField>
              )}

              <div className="grid gap-4 sm:grid-cols-3">
                <FormField
                  label={t("farmer.panel.health.vaccineName")}
                  htmlFor="fv-name"
                  required
                >
                  <Input
                    id="fv-name"
                    name="vaccine_name"
                    value={vaccineName}
                    onChange={(e) => setVaccineName(e.target.value)}
                    placeholder={t("farmer.panel.health.vaccinePlaceholder")}
                    required
                  />
                </FormField>

                <FormField
                  label={t("farmer.panel.date")}
                  htmlFor="fv-date"
                  required
                >
                  <Input
                    id="fv-date"
                    name="vaccination_date"
                    type="date"
                    value={vaccinationDate}
                    onChange={(e) => setVaccinationDate(e.target.value)}
                    required
                  />
                </FormField>

                <FormField
                  label={t("farmer.panel.health.nextDue")}
                  htmlFor="fv-next"
                >
                  <Input
                    id="fv-next"
                    name="next_due_date"
                    type="date"
                    value={nextDueDate}
                    onChange={(e) => setNextDueDate(e.target.value)}
                  />
                </FormField>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  label={t("farmer.health.administeredBy")}
                  htmlFor="fv-admin"
                >
                  <Input id="fv-admin" name="administered_by" type="text" />
                </FormField>

                <FormField label={t("farmer.health.batch")} htmlFor="fv-batch">
                  <Input id="fv-batch" name="batch_number" type="text" />
                </FormField>
                <FormField label={isNe ? "मात्रा (ऐच्छिक)" : "Dose (Optional)"} htmlFor="fv-dose">
                  <Input id="fv-dose" name="dose_quantity" type="number" min="0.001" step="0.001" />
                </FormField>
                <FormField label={isNe ? "इकाई (ऐच्छिक)" : "Dose unit (Optional)"} htmlFor="fv-unit">
                  <Input id="fv-unit" name="dose_unit" />
                </FormField>
                <FormField label={isNe ? "खर्च (ऐच्छिक)" : "Cost (Optional)"} htmlFor="fv-cost">
                  <Input id="fv-cost" name="cost_amount" type="number" min="0" step="0.01" />
                </FormField>
                <FormField label={isNe ? "तिरेको रकम (ऐच्छिक)" : "Paid amount (Optional)"} htmlFor="fv-paid">
                  <Input id="fv-paid" name="paid_amount" type="number" min="0" step="0.01" />
                </FormField>
              </div>

              <FormField label={t("farmer.panel.notes")} htmlFor="fv-notes">
                <Textarea id="fv-notes" name="notes" rows={2} />
              </FormField>

              <div className="flex flex-col-reverse justify-end gap-2.5 pt-2 sm:flex-row">
                <Link
                  href="/farmer/health?tab=vaccines"
                  className={buttonStyles({ variant: "secondary" })}
                >
                  {t("farmer.panel.cancel")}
                </Link>
                <Button type="submit" disabled={isSavingVaccine}>
                  {isSavingVaccine
                    ? t("farmer.panel.saving")
                    : t("farmer.panel.save")}
                </Button>
              </div>
            </form>
          </>
        )}
      </Card>
    </div>
  );
}
