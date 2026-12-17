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
  createHealthFromOverviewAction,
  createVaccinationFromOverviewAction,
} from "@/features/admin/animals/actions";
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

export type HealthCreateMode = "health" | "supplement" | "vaccination";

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
  measurementUnits,
  initialMode = "health",
  initialFarmCode = "",
  initialAnimalCode = "",
}: {
  pickerOptions: LivestockPickerOptions;
  schedules: AdminVaccinationSchedule[];
  supplementProducts: AdminFeedProduct[];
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
    return pickerOptions.animals.filter((a) => a.farm_code === formFarmCode);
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
    mode === "vaccination" ? "/farmer/health?tab=vaccines" : "/farmer/health";

  const [healthState, healthAction, isSavingHealth] = useActionState(
    async (prev: AdminActionResult | null, fd: FormData) => {
      const res = await createHealthFromOverviewAction(prev, fd);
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
      const res = await createVaccinationFromOverviewAction(prev, fd);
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
          <div className="grid gap-3 sm:grid-cols-3">
            {(
              [
                {
                  id: "health",
                  label: isNe ? "स्वास्थ्य अभिलेख" : "Health Record",
                  Icon: HeartPulse,
                },
                {
                  id: "supplement",
                  label: isNe
                    ? "हाम्रा सप्लिमेन्ट (FEEDAX)"
                    : "Our Supplements (FEEDAX)",
                  Icon: Pill,
                },
                {
                  id: "vaccination",
                  label: t("farmer.panel.addVaccination"),
                  Icon: Syringe,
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

        {mode !== "vaccination" ? (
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
                        ? "हाल सक्रिय FEEDAX सप्लिमेन्ट उपलब्ध छैन।"
                        : "No active FEEDAX supplements available right now."}
                    </Alert>
                  ) : (
                    <FormField
                      label={
                        isNe ? "सप्लिमेन्ट छान्नुहोस्" : "Select supplement"
                      }
                      htmlFor="fh-supp"
                      required
                    >
                      <Select
                        id="fh-supp"
                        name="feed_product_id"
                        value={supplementProductId}
                        onChange={(e) => {
                          const nextId = e.target.value;
                          setSupplementProductId(nextId);
                          const matched = supplementProducts.find(
                            (p) => String(p.id) === nextId,
                          );
                          if (matched?.standard_unit?.id) {
                            setSupplementUnitId(
                              String(matched.standard_unit.id),
                            );
                          }
                        }}
                        required
                      >
                        <option value="">
                          {isNe ? "छान्नुहोस्" : "Select"}
                        </option>
                        {filteredSupplementProducts.map((p) => (
                          <option key={p.id} value={p.id}>
                            {isNe && p.product_name_ne
                              ? p.product_name_ne
                              : p.product_name}
                          </option>
                        ))}
                      </Select>
                    </FormField>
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
        ) : (
          <>
            {vaccineState && !vaccineState.success && (
              <Alert tone="danger" title={vaccineState.message} />
            )}

            <form
              onSubmit={(event) => submitFarmerAction(event, vaccineAction)}
              className="space-y-4"
            >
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
