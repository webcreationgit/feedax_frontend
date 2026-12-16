"use client";

import { Pencil, Plus, Syringe, Trash2, X } from "lucide-react";
import Link from "next/link";
import { useActionState, useMemo, useRef, useState, useTransition } from "react";

import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/ui/page-header";
import { Select } from "@/components/ui/select";
import { TabStrip } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toast";
import { AdminPager } from "@/features/admin/admin-ui";
import {
  createHealthFromOverviewAction,
  createVaccinationFromOverviewAction,
  deleteHealthRecordAction,
  deleteVaccinationAction,
  updateHealthRecordAction,
  updateVaccinationAction,
} from "@/features/admin/animals/actions";
import type { AdminVaccinationSchedule } from "@/features/admin/animals/types";
import type { AdminFeedProduct, AdminMeasurementUnit } from "@/features/admin/feed/types";
import type { LivestockPickerOptions } from "@/features/admin/picker-data";
import type { AdminActionResult, AdminListResult } from "@/features/admin/types";
import type {
  FarmerHealthFilters,
  FarmerHealthOverview,
  FarmerHealthRecord,
  FarmerVaccination,
  FarmerOverviewResult,
} from "@/features/farmer/clinical";
import {
  submitFarmerAction,
  useRefreshAfterSave,
} from "@/features/farmer/farmer-action-form";
import {
  farmerEnumLabel,
  farmerStatusTone,
  savePreferredFarmerFarm,
  usePreferredFarmerFarm,
} from "@/features/farmer/labels";
import { useTranslation } from "@/hooks/use-translation";
import { formatBusinessDate, formatNumber } from "@/lib/i18n/format";

type HealthTab = "add-health" | "add-vaccine" | "history" | "vaccines";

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

export function FarmerHealthView({
  pickerOptions,
  schedules,
  result,
  vaccinationsResult,
  filters,
  query,
  initialTab,
  supplementProducts,
  measurementUnits,
}: {
  pickerOptions: LivestockPickerOptions;
  schedules: AdminVaccinationSchedule[];
  result: FarmerOverviewResult<FarmerHealthOverview>;
  vaccinationsResult: AdminListResult<FarmerVaccination>;
  filters: FarmerHealthFilters;
  query: Record<string, string>;
  initialTab: string;
  supplementProducts: AdminFeedProduct[];
  measurementUnits: AdminMeasurementUnit[];
}) {
  const { t, locale } = useTranslation();
  const toast = useToast();
  const refreshView = useRefreshAfterSave();

  const resolvedTab: HealthTab =
    initialTab === "add-health" || initialTab === "add" || initialTab === "add-supplement"
      ? "add-health"
      : initialTab === "add-vaccine"
        ? "add-vaccine"
        : initialTab === "vaccines" || initialTab === "vaccinations"
          ? "vaccines"
          : "history";

  const [tab, setTab] = useState<HealthTab>(resolvedTab);
  const preferredFarm = usePreferredFarmerFarm();
  const [manualFarmCode, setManualFarmCode] = useState<string | null>(null);
  const formFarmCode =
    manualFarmCode ??
    (filters.farmCode || preferredFarm || pickerOptions.farms[0]?.farm_code || "");
  const setFormFarmCode = setManualFarmCode;
  const [formAnimalCode, setFormAnimalCode] = useState<string>(filters.animalCode);
  const [recordKind, setRecordKind] = useState<"health" | "supplement">(
    initialTab === "add-supplement" ? "supplement" : "health",
  );
  const [supplementProductId, setSupplementProductId] = useState<string>("");
  const [supplementUnitId, setSupplementUnitId] = useState<string>(
    measurementUnits[0] ? String(measurementUnits[0].id) : "",
  );
  const selectedAnimalSpecies = useMemo(() => {
    if (!formAnimalCode) return null;
    const matched = pickerOptions.animals.find((a) => a.animal_code === formAnimalCode);
    return matched?.animal_type ? matched.animal_type.toLowerCase() : null;
  }, [formAnimalCode, pickerOptions.animals]);
  const filteredSupplementProducts = useMemo(() => {
    if (!selectedAnimalSpecies) return supplementProducts;
    return supplementProducts.filter((p) => {
      if (!Array.isArray(p.applicable_species) || p.applicable_species.length === 0) {
        return true;
      }
      const norm = p.applicable_species.map((s) => s.toLowerCase());
      if (selectedAnimalSpecies === "cow" || selectedAnimalSpecies === "cattle") {
        return norm.includes("cow") || norm.includes("cattle");
      }
      return norm.includes(selectedAnimalSpecies);
    });
  }, [supplementProducts, selectedAnimalSpecies]);
  const selectedSupplement = useMemo(
    () => supplementProducts.find((p) => String(p.id) === supplementProductId) ?? null,
    [supplementProducts, supplementProductId],
  );

  const todayIso = new Date().toISOString().slice(0, 10);
  const [vaccineName, setVaccineName] = useState<string>("");
  const [vaccinationDate, setVaccinationDate] = useState<string>(todayIso);
  const [nextDueDate, setNextDueDate] = useState<string>("");

  const [editingHealth, setEditingHealth] = useState<FarmerHealthRecord | null>(null);
  const [editingVaccine, setEditingVaccine] = useState<FarmerVaccination | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<
    | { type: "health"; id: number; animalCode: string; label: string }
    | { type: "vaccine"; id: number; animalCode: string; label: string }
    | null
  >(null);
  const [isDeleting, startDeleteTransition] = useTransition();

  const healthFormRef = useRef<HTMLFormElement>(null);
  const vaccineFormRef = useRef<HTMLFormElement>(null);

  const [healthState, healthAction, isSavingHealth] = useActionState(
    async (prev: AdminActionResult | null, fd: FormData) => {
      const res = await createHealthFromOverviewAction(prev, fd);
      if (res.success) {
        toast.success(res.message);
        healthFormRef.current?.reset();
        setManualFarmCode(null);
        setFormAnimalCode("");
        refreshView();
        setTab("history");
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
        vaccineFormRef.current?.reset();
        setVaccineName("");
        setVaccinationDate(todayIso);
        setNextDueDate("");
        setManualFarmCode(null);
        setFormAnimalCode("");
        refreshView("vaccines");
      } else {
        toast.error(res.message);
      }
      return res;
    },
    null,
  );

  const [editHealthState, editHealthAction, isUpdatingHealth] = useActionState(
    async (prev: AdminActionResult | null, fd: FormData) => {
      if (!editingHealth) {
        return { success: false, message: "No health record selected." };
      }
      const code = editingHealth.animal_code ?? "";
      const res = await updateHealthRecordAction(
        code,
        editingHealth.id,
        prev as never,
        fd,
      );
      if (res.success) {
        toast.success(res.message);
        refreshView();
        setEditingHealth(null);
      } else {
        toast.error(res.message);
      }
      return res;
    },
    null,
  );

  const [editVaccineState, editVaccineAction, isUpdatingVaccine] = useActionState(
    async (prev: AdminActionResult | null, fd: FormData) => {
      if (!editingVaccine) {
        return { success: false, message: "No vaccination selected." };
      }
      const code = editingVaccine.animal_code ?? "";
      const res = await updateVaccinationAction(
        code,
        editingVaccine.id,
        prev as never,
        fd,
      );
      if (res.success) {
        toast.success(res.message);
        refreshView();
        setEditingVaccine(null);
      } else {
        toast.error(res.message);
      }
      return res;
    },
    null,
  );

  const farmAnimals = useMemo(() => {
    if (!formFarmCode) return pickerOptions.animals;
    return pickerOptions.animals.filter((a) => a.farm_code === formFarmCode);
  }, [formFarmCode, pickerOptions.animals]);

  const handleFarmChange = (nextFarm: string) => {
    setFormFarmCode(nextFarm);
    savePreferredFarmerFarm(nextFarm);
    setFormAnimalCode("");
  };

  const cancelHealthEntry = () => {
    healthFormRef.current?.reset();
    setManualFarmCode(null);
    setFormAnimalCode("");
    setTab("history");
  };

  const cancelVaccineEntry = () => {
    vaccineFormRef.current?.reset();
    setManualFarmCode(null);
    setFormAnimalCode("");
    setVaccineName("");
    setVaccinationDate(todayIso);
    setNextDueDate("");
    setTab("history");
  };

  const handleScheduleSelect = (scheduleId: string) => {
    const matched = schedules.find((s) => String(s.id) === scheduleId);
    if (!matched) return;
    setVaccineName(matched.vaccine_name);
    if (matched.interval_days > 0) {
      setNextDueDate(addDaysIso(vaccinationDate || todayIso, matched.interval_days));
    }
  };

  const handleConfirmedDelete = () => {
    if (!confirmDelete) return;
    const item = confirmDelete;
    startDeleteTransition(async () => {
      const res =
        item.type === "health"
          ? await deleteHealthRecordAction(item.animalCode, item.id)
          : await deleteVaccinationAction(item.animalCode, item.id);
      if (res.success) {
        toast.success(res.message);
      } else {
        toast.error(res.message);
      }
      setConfirmDelete(null);
      if (res.success) {
        refreshView();
      }
    });
  };

  const overview = result.status === "ok" ? result.data : null;
  const dueVaccinations = overview?.due_vaccinations ?? [];
  const records = overview?.records ?? [];
  const vaccinationsList =
    vaccinationsResult.status === "ok" ? vaccinationsResult.rows : dueVaccinations;

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("farmer.health.title")}
        description={t("farmer.health.description")}
        actions={
          <div className="flex flex-wrap gap-2">
            <Button type="button" onClick={() => setTab("add-health")}>
              <Plus className="size-4" aria-hidden="true" />
              {t("farmer.panel.addHealth")}
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={() => setTab("add-vaccine")}
            >
              <Syringe className="size-4" aria-hidden="true" />
              {t("farmer.panel.addVaccination")}
            </Button>
          </div>
        }
      />

      <TabStrip
        ariaLabel={t("farmer.health.title")}
        items={
          [
            { id: "history", label: t("farmer.panel.history") },
            { id: "add-health", label: t("farmer.panel.addHealth") },
            { id: "vaccines", label: t("admin.animal.tab.vaccinations") },
            { id: "add-vaccine", label: t("farmer.panel.addVaccination") },
          ] as const
        }
        value={tab}
        onChange={setTab}
      />

      {/* TAB 2: ADD HEALTH RECORD */}
      {tab === "add-health" && (
        <Card className="mx-auto max-w-2xl">
          <div className="mb-5">
            <h2 className="text-lg font-bold text-ink">{t("farmer.panel.addHealth")}</h2>
          </div>

          {healthState && !healthState.success && (
            <div className="mb-4">
              <Alert tone="danger" title={healthState.message} />
            </div>
          )}

          <TabStrip
            ariaLabel={locale === "ne" ? "अभिलेख प्रकार" : "Record type"}
            className="mb-4"
            items={
              [
                { id: "health", label: locale === "ne" ? "स्वास्थ्य अभिलेख" : "Health record" },
                {
                  id: "supplement",
                  label: locale === "ne" ? "हाम्रा सप्लिमेन्ट (FEEDAX)" : "Our Supplements (FEEDAX)",
                },
              ] as const
            }
            value={recordKind}
            onChange={setRecordKind}
          />

          <form
            ref={healthFormRef}
            onSubmit={(event) => submitFarmerAction(event, healthAction)}
            className="space-y-4"
          >
            <input type="hidden" name="record_kind" value={recordKind} />
            {recordKind === "supplement" && <input type="hidden" name="health_category" value="other" />}
            <div className={pickerOptions.farms.length > 1 ? "grid gap-4 sm:grid-cols-2" : ""}>
              {pickerOptions.farms.length > 1 && (
                <FormField label={t("farmer.panel.selectFarm")} htmlFor="fh-farm">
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
                    <option key={animal.animal_code} value={animal.animal_code}>
                      {animal.animal_name || animal.animal_code}
                    </option>
                  ))}
                </Select>
              </FormField>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <FormField label={t("farmer.panel.date")} htmlFor="fh-date" required>
                <Input
                  id="fh-date"
                  name="record_date"
                  type="date"
                  defaultValue={todayIso}
                  required
                />
              </FormField>

              {recordKind === "health" && (
                <>
                  <FormField label={t("admin.columns.category")} htmlFor="fh-cat" required>
                    <Select id="fh-cat" name="health_category" defaultValue="checkup">
                      {healthCategories.map((cat) => (
                        <option key={cat} value={cat}>
                          {farmerEnumLabel(t, "healthCategory", cat)}
                        </option>
                      ))}
                    </Select>
                  </FormField>

                  <FormField label={t("admin.columns.status")} htmlFor="fh-status">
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

            {recordKind === "supplement" && (
              <div className="space-y-3 rounded-xl border border-line bg-[#fafcfb] p-3.5">
                <p className="text-xs font-semibold text-muted">
                  {locale === "ne"
                    ? "FEEDAX पोषण सप्लिमेन्ट — यो पशु उपचार वा निदान होइन।"
                    : "FEEDAX nutritional supplement — not a medical treatment or diagnosis."}
                </p>
                {filteredSupplementProducts.length === 0 ? (
                  <Alert tone="info">
                    {locale === "ne" ? "हाल सक्रिय FEEDAX सप्लिमेन्ट उपलब्ध छैन।" : "No active FEEDAX supplements available right now."}
                  </Alert>
                ) : (
                  <FormField label={locale === "ne" ? "सप्लिमेन्ट छान्नुहोस्" : "Select supplement"} htmlFor="fh-supp" required>
                    <Select
                      id="fh-supp"
                      name="feed_product_id"
                      value={supplementProductId}
                      onChange={(e) => {
                        const nextId = e.target.value;
                        setSupplementProductId(nextId);
                        const matched = supplementProducts.find((p) => String(p.id) === nextId);
                        if (matched?.standard_unit?.id) {
                          setSupplementUnitId(String(matched.standard_unit.id));
                        }
                      }}
                      required
                    >
                      <option value="">{locale === "ne" ? "छान्नुहोस्" : "Select"}</option>
                      {filteredSupplementProducts.map((p) => (
                        <option key={p.id} value={p.id}>
                          {locale === "ne" && p.product_name_ne ? p.product_name_ne : p.product_name}
                        </option>
                      ))}
                    </Select>
                  </FormField>
                )}
                {selectedSupplement && (selectedSupplement.image_path || selectedSupplement.approved_usage || selectedSupplement.packaging_info) && (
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
                        {locale === "ne" && selectedSupplement.product_name_ne ? selectedSupplement.product_name_ne : selectedSupplement.product_name}
                      </p>
                      {selectedSupplement.packaging_info && (
                        <p>{locale === "ne" ? "प्याकेजिङ" : "Packaging"}: {selectedSupplement.packaging_info}</p>
                      )}
                      {selectedSupplement.approved_usage && (
                        <p>{locale === "ne" ? "स्वीकृत प्रयोग" : "Approved usage"}: {selectedSupplement.approved_usage}</p>
                      )}
                    </div>
                  </div>
                )}
                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField label={locale === "ne" ? "परिमाण" : "Quantity"} htmlFor="fh-supp-qty" required>
                    <Input id="fh-supp-qty" name="quantity" type="number" inputMode="decimal" min="0.01" step="0.01" required />
                  </FormField>
                  <FormField label={locale === "ne" ? "इकाई" : "Unit"} htmlFor="fh-supp-unit" required>
                    <Select
                      id="fh-supp-unit"
                      name="measurement_unit_id"
                      required
                      value={supplementUnitId}
                      onChange={(e) => setSupplementUnitId(e.target.value)}
                    >
                      {measurementUnits.map((unit) => (
                        <option key={unit.id} value={unit.id}>
                          {locale === "ne" ? unit.unit_name_ne : unit.unit_name_en} ({unit.unit_symbol})
                        </option>
                      ))}
                    </Select>
                  </FormField>
                </div>
              </div>
            )}

            {recordKind === "health" && (
              <>
                <FormField label={t("farmer.health.symptoms")} htmlFor="fh-symp">
                  <Input id="fh-symp" name="symptoms_observed" type="text" />
                </FormField>

                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField label={t("farmer.health.treatment")} htmlFor="fh-treat">
                    <Input id="fh-treat" name="treatment" type="text" />
                  </FormField>

                  <FormField label={t("farmer.health.medicine")} htmlFor="fh-med">
                    <Input id="fh-med" name="medicine_name" type="text" />
                  </FormField>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField label={t("farmer.health.vet")} htmlFor="fh-vet">
                    <Input id="fh-vet" name="veterinarian_name" type="text" />
                  </FormField>

                  <FormField label={t("farmer.panel.health.nextCheckup")} htmlFor="fh-next">
                    <Input id="fh-next" name="next_checkup_date" type="date" />
                  </FormField>
                </div>
              </>
            )}

            <FormField label={t("farmer.panel.notes")} htmlFor="fh-notes">
              <Textarea id="fh-notes" name="notes" rows={2} />
            </FormField>

            <div className="flex flex-col-reverse gap-2 sm:flex-row">
              <Button
                type="button"
                variant="secondary"
                onClick={cancelHealthEntry}
                className="sm:flex-1"
              >
                {t("farmer.panel.cancel")}
              </Button>
              <Button
                type="submit"
                disabled={isSavingHealth}
                className="py-3 text-base sm:flex-1"
              >
                {isSavingHealth ? t("farmer.panel.saving") : t("farmer.panel.save")}
              </Button>
            </div>
          </form>
        </Card>
      )}

      {/* TAB 3: ADD VACCINATION */}
      {tab === "add-vaccine" && (
        <Card className="mx-auto max-w-2xl">
          <div className="mb-5">
            <h2 className="text-lg font-bold text-ink">
              {t("farmer.panel.addVaccination")}
            </h2>
          </div>

          {vaccineState && !vaccineState.success && (
            <div className="mb-4">
              <Alert tone="danger" title={vaccineState.message} />
            </div>
          )}

          <form
            ref={vaccineFormRef}
            onSubmit={(event) => submitFarmerAction(event, vaccineAction)}
            className="space-y-4"
          >
            <div className={pickerOptions.farms.length > 1 ? "grid gap-4 sm:grid-cols-2" : ""}>
              {pickerOptions.farms.length > 1 && (
                <FormField label={t("farmer.panel.selectFarm")} htmlFor="fv-farm">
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
                    <option key={animal.animal_code} value={animal.animal_code}>
                      {animal.animal_name || animal.animal_code}
                    </option>
                  ))}
                </Select>
              </FormField>
            </div>

            {schedules.length > 0 && (
              <FormField label={t("admin.animal.tab.vaccinations")} htmlFor="fv-sched">
                <Select
                  id="fv-sched"
                  defaultValue=""
                  onChange={(e) => handleScheduleSelect(e.target.value)}
                >
                  <option value="">— Select vaccine schedule (optional) —</option>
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

            <div className="grid gap-4 sm:grid-cols-2">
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

              <FormField label={t("farmer.panel.date")} htmlFor="fv-date" required>
                <Input
                  id="fv-date"
                  name="vaccination_date"
                  type="date"
                  value={vaccinationDate}
                  onChange={(e) => setVaccinationDate(e.target.value)}
                  required
                />
              </FormField>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label={t("farmer.panel.health.nextDue")} htmlFor="fv-next">
                <Input
                  id="fv-next"
                  name="next_due_date"
                  type="date"
                  value={nextDueDate}
                  onChange={(e) => setNextDueDate(e.target.value)}
                />
              </FormField>

              <FormField label={t("farmer.health.administeredBy")} htmlFor="fv-admin">
                <Input id="fv-admin" name="administered_by" type="text" />
              </FormField>

              <FormField label={t("farmer.health.batch")} htmlFor="fv-batch">
                <Input id="fv-batch" name="batch_number" type="text" />
              </FormField>
            </div>

            <FormField label={t("farmer.panel.notes")} htmlFor="fv-notes">
              <Textarea id="fv-notes" name="notes" rows={2} />
            </FormField>

            <div className="flex flex-col-reverse gap-2 sm:flex-row">
              <Button
                type="button"
                variant="secondary"
                onClick={cancelVaccineEntry}
                className="sm:flex-1"
              >
                {t("farmer.panel.cancel")}
              </Button>
              <Button
                type="submit"
                disabled={isSavingVaccine}
                className="py-3 text-base sm:flex-1"
              >
                {isSavingVaccine ? t("farmer.panel.saving") : t("farmer.panel.save")}
              </Button>
            </div>
          </form>
        </Card>
      )}

      {/* TAB 4: VACCINATIONS LIST */}
      {tab === "vaccines" && (
        <div className="space-y-4">
          {vaccinationsList.length === 0 ? (
            <Card padded={false}>
              <EmptyState title={t("farmer.health.dueEmpty")} />
            </Card>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {vaccinationsList.map((vac) => {
                const animalCode = vac.animal_code ?? "";
                return (
                  <Card key={vac.id} className="flex flex-col justify-between gap-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-base font-bold text-ink">
                          {vac.vaccine_name}
                        </h3>
                        <p className="text-xs text-muted">
                          {vac.animal_name || vac.animal_code || "—"}
                        </p>
                      </div>
                      <Badge
                        tone={
                          vac.vaccination_status === "overdue" || vac.is_due
                            ? "warning"
                            : "success"
                        }
                      >
                        {vac.is_due || vac.vaccination_status === "overdue"
                          ? t("admin.columns.overdue")
                          : vac.vaccination_status === "upcoming"
                            ? t("farmer.health.upcoming")
                            : vac.next_due_date
                              ? `${t("farmer.health.dueOn")}: ${formatBusinessDate(
                                  vac.next_due_date,
                                  locale,
                                )}`
                              : vac.vaccination_date
                                ? formatBusinessDate(vac.vaccination_date, locale)
                                : "—"}
                      </Badge>
                    </div>

                    <div className="flex items-center justify-between border-t border-line pt-3 text-xs">
                      <span className="text-muted">
                        {vac.vaccination_date
                          ? formatBusinessDate(vac.vaccination_date, locale)
                          : "—"}
                      </span>
                      {animalCode && (
                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => setEditingVaccine(vac)}
                            className="inline-flex items-center gap-1 rounded-lg border border-line bg-surface px-2.5 py-1 font-semibold text-ink hover:bg-canvas"
                          >
                            <Pencil className="size-3" aria-hidden="true" />
                            {t("farmer.panel.edit")}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmDelete({
                                type: "vaccine",
                                id: vac.id,
                                animalCode,
                                label: vac.vaccine_name,
                              })
                            }
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 font-semibold text-rose-700 hover:bg-rose-100"
                          >
                            <Trash2 className="size-3" aria-hidden="true" />
                            {t("farmer.panel.delete")}
                          </button>
                        </div>
                      )}
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 5: HEALTH HISTORY */}
      {tab === "history" && (
        <div className="space-y-4">
          <Card>
            <form
              method="GET"
              action="/farmer/health"
              className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
            >
              <input type="hidden" name="tab" value="history" />
              {pickerOptions.farms.length > 1 && (
                <FormField label={t("farmer.panel.selectFarm")} htmlFor="hh-farm">
                  <Select id="hh-farm" name="farm" defaultValue={filters.farmCode ?? ""}>
                    <option value="">{t("farmer.panel.allFarms")}</option>
                    {pickerOptions.farms.map((f) => (
                      <option key={f.farm_code} value={f.farm_code}>
                        {f.farm_name}
                      </option>
                    ))}
                  </Select>
                </FormField>
              )}

              <FormField label={t("farmer.panel.selectAnimal")} htmlFor="hh-animal">
                <Select
                  id="hh-animal"
                  name="animal_code"
                  defaultValue={filters.animalCode}
                >
                  <option value="">{t("admin.filters.all")}</option>
                  {pickerOptions.animals.map((a) => (
                    <option key={a.animal_code} value={a.animal_code}>
                      {a.animal_name || a.animal_code}
                    </option>
                  ))}
                </Select>
              </FormField>

              <FormField label={t("admin.columns.category")} htmlFor="hh-cat">
                <Select
                  id="hh-cat"
                  name="health_category"
                  defaultValue={filters.category}
                >
                  <option value="">{t("admin.filters.all")}</option>
                  {healthCategories.map((c) => (
                    <option key={c} value={c}>
                      {farmerEnumLabel(t, "healthCategory", c)}
                    </option>
                  ))}
                </Select>
              </FormField>

              <div className="flex items-end gap-2">
                <Button type="submit">{t("admin.filters.apply")}</Button>
                <a
                  href="/farmer/health?tab=history"
                  className="rounded-xl border border-line bg-surface px-4 py-2 text-sm font-semibold text-muted hover:text-ink"
                >
                  {t("admin.filters.reset")}
                </a>
              </div>
            </form>
          </Card>

          {records.length === 0 ? (
            <Card padded={false}>
              <EmptyState title={t("farmer.health.empty")} />
            </Card>
          ) : (
            <>
              <div className="grid gap-4 md:hidden">
                {records.map((rec) => {
                  const code = rec.animal_code ?? "";
                  return (
                    <Card key={rec.id} className="flex flex-col justify-between gap-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          {code ? (
                            <Link
                              href={`/farmer/animals/${encodeURIComponent(code)}`}
                              className="font-bold text-ink hover:text-brand-600"
                            >
                              {rec.animal_name || code}
                            </Link>
                          ) : (
                            <p className="font-bold text-ink">—</p>
                          )}
                          <p className="text-xs text-muted">
                            {rec.record_date
                              ? formatBusinessDate(rec.record_date, locale)
                              : "—"}
                            {" · "}
                            {rec.record_kind === "supplement"
                              ? `${locale === "ne" ? "सप्लिमेन्ट" : "Supplement"}: ${rec.feed_product?.product_name ?? rec.medicine_name ?? ""}${
                                  rec.quantity != null
                                    ? ` (${formatNumber(rec.quantity, locale)} ${rec.measurement_unit?.unit_symbol ?? ""})`
                                    : ""
                                }`
                              : farmerEnumLabel(t, "healthCategory", rec.health_category)}
                          </p>
                        </div>
                        {rec.health_status && (
                          <Badge tone={farmerStatusTone(rec.health_status)}>
                            {farmerEnumLabel(t, "healthStatus", rec.health_status)}
                          </Badge>
                        )}
                      </div>

                      <div className="space-y-1 text-xs text-ink">
                        {rec.diagnosis && (
                          <p>
                            <span className="text-muted">
                              {t("farmer.health.diagnosis")}:{" "}
                            </span>
                            <strong>{rec.diagnosis}</strong>
                          </p>
                        )}
                        {rec.treatment && (
                          <p>
                            <span className="text-muted">
                              {t("farmer.health.treatment")}:{" "}
                            </span>
                            {rec.treatment}
                          </p>
                        )}
                      </div>

                      {code && (
                        <div className="flex justify-end gap-1.5 border-t border-line pt-3 text-xs">
                          <button
                            type="button"
                            onClick={() => setEditingHealth(rec)}
                            className="inline-flex items-center gap-1 rounded-lg border border-line bg-surface px-2.5 py-1 font-semibold text-ink hover:bg-canvas"
                          >
                            <Pencil className="size-3" aria-hidden="true" />
                            {t("farmer.panel.edit")}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmDelete({
                                type: "health",
                                id: rec.id,
                                animalCode: code,
                                label:
                                  rec.diagnosis ||
                                  rec.animal_name ||
                                  code ||
                                  "Health record",
                              })
                            }
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 font-semibold text-rose-700 hover:bg-rose-100"
                          >
                            <Trash2 className="size-3" aria-hidden="true" />
                            {t("farmer.panel.delete")}
                          </button>
                        </div>
                      )}
                    </Card>
                  );
                })}
              </div>

              <Card padded={false} className="hidden overflow-x-auto md:block">
                <table className="w-full text-sm">
                  <thead className="border-b border-line bg-[#f8faf9] text-left text-xs uppercase tracking-wide text-muted">
                    <tr>
                      <th scope="col" className="px-4 py-3 font-semibold">
                        {t("farmer.panel.selectAnimal")}
                      </th>
                      <th scope="col" className="px-4 py-3 font-semibold">
                        {t("farmer.health.issue")}
                      </th>
                      <th scope="col" className="px-4 py-3 font-semibold">
                        {t("farmer.panel.date")}
                      </th>
                      <th scope="col" className="px-4 py-3 font-semibold">
                        {t("farmer.health.treatment")}
                      </th>
                      <th scope="col" className="px-4 py-3 font-semibold">
                        {t("farmer.panel.health.nextCheckup")}
                      </th>
                      <th scope="col" className="px-4 py-3 font-semibold">
                        {t("farmer.farms.status")}
                      </th>
                      <th scope="col" className="px-4 py-3 text-right font-semibold">
                        {t("farmer.farms.actions")}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {records.map((rec) => {
                      const code = rec.animal_code ?? "";
                      return (
                        <tr key={rec.id} className="hover:bg-[#fafcfb]">
                          <td className="px-4 py-3 font-semibold text-ink">
                            {code ? (
                              <Link
                                href={`/farmer/animals/${encodeURIComponent(code)}`}
                                className="hover:text-brand-600"
                              >
                                {rec.animal_name || code}
                              </Link>
                            ) : (
                              "—"
                            )}
                          </td>
                          <td className="px-4 py-3">
                            {rec.record_kind === "supplement" ? (
                              <span>
                                <Badge tone="info">{locale === "ne" ? "सप्लिमेन्ट" : "Supplement"}</Badge>{" "}
                                {rec.feed_product?.product_name ?? rec.medicine_name ?? "Supplement"}
                                {rec.quantity != null
                                  ? ` · ${formatNumber(rec.quantity, locale)} ${rec.measurement_unit?.unit_symbol ?? ""}`
                                  : ""}
                              </span>
                            ) : (
                              rec.diagnosis ||
                              farmerEnumLabel(t, "healthCategory", rec.health_category)
                            )}
                          </td>
                          <td className="px-4 py-3 text-muted">
                            {rec.record_date
                              ? formatBusinessDate(rec.record_date, locale)
                              : "—"}
                          </td>
                          <td className="px-4 py-3">{rec.treatment || "—"}</td>
                          <td className="px-4 py-3 text-muted">
                            {rec.next_checkup_date
                              ? formatBusinessDate(rec.next_checkup_date, locale)
                              : "—"}
                          </td>
                          <td className="px-4 py-3">
                            {rec.health_status ? (
                              <Badge tone={farmerStatusTone(rec.health_status)}>
                                {farmerEnumLabel(t, "healthStatus", rec.health_status)}
                              </Badge>
                            ) : (
                              "—"
                            )}
                          </td>
                          <td className="px-4 py-3">
                            {code && (
                              <div className="flex justify-end gap-1">
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => setEditingHealth(rec)}
                                >
                                  <Pencil aria-hidden="true" />
                                  {t("farmer.panel.edit")}
                                </Button>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  onClick={() =>
                                    setConfirmDelete({
                                      type: "health",
                                      id: rec.id,
                                      animalCode: code,
                                      label: rec.diagnosis || rec.animal_name || code,
                                    })
                                  }
                                >
                                  <Trash2 aria-hidden="true" />
                                  {t("farmer.panel.delete")}
                                </Button>
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </Card>

              {result.status === "ok" && (
                <AdminPager
                  basePath="/farmer/health"
                  query={query}
                  page={result.page}
                  lastPage={result.lastPage}
                  total={result.total}
                />
              )}
            </>
          )}
        </div>
      )}

      {/* EDIT HEALTH MODAL */}
      {editingHealth && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-surface p-5 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-bold text-ink">{t("farmer.panel.edit")}</h3>
              <button
                type="button"
                onClick={() => setEditingHealth(null)}
                aria-label={t("common.close")}
                className="rounded-lg p-1 text-muted hover:bg-gray-100"
              >
                <X className="size-4" />
              </button>
            </div>
            {editHealthState && !editHealthState.success && (
              <div className="mb-3">
                <Alert tone="danger" title={editHealthState.message} />
              </div>
            )}
            <form
              onSubmit={(event) => submitFarmerAction(event, editHealthAction)}
              className="space-y-3"
            >
              <input
                type="hidden"
                name="record_date"
                value={editingHealth.record_date ?? todayIso}
              />
              <input
                type="hidden"
                name="health_category"
                value={editingHealth.health_category ?? "checkup"}
              />
              <FormField label={t("admin.columns.status")} htmlFor="eh-status">
                <Select
                  id="eh-status"
                  name="health_status"
                  defaultValue={editingHealth.health_status ?? "under_treatment"}
                >
                  {healthStatuses.map((s) => (
                    <option key={s} value={s}>
                      {farmerEnumLabel(t, "healthStatus", s)}
                    </option>
                  ))}
                </Select>
              </FormField>
              <FormField label={t("farmer.health.treatment")} htmlFor="eh-treat">
                <Input
                  id="eh-treat"
                  name="treatment"
                  defaultValue={editingHealth.treatment ?? ""}
                />
              </FormField>
              <FormField label={t("farmer.panel.health.nextCheckup")} htmlFor="eh-next">
                <Input
                  id="eh-next"
                  name="next_checkup_date"
                  type="date"
                  defaultValue={editingHealth.next_checkup_date ?? ""}
                />
              </FormField>
              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setEditingHealth(null)}
                >
                  {t("farmer.panel.cancel")}
                </Button>
                <Button type="submit" disabled={isUpdatingHealth}>
                  {isUpdatingHealth ? t("farmer.panel.saving") : t("farmer.panel.save")}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT VACCINATION MODAL */}
      {editingVaccine && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-surface p-5 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-bold text-ink">{t("farmer.panel.edit")}</h3>
              <button
                type="button"
                onClick={() => setEditingVaccine(null)}
                aria-label={t("common.close")}
                className="rounded-lg p-1 text-muted hover:bg-gray-100"
              >
                <X className="size-4" />
              </button>
            </div>
            {editVaccineState && !editVaccineState.success && (
              <div className="mb-3">
                <Alert tone="danger" title={editVaccineState.message} />
              </div>
            )}
            <form
              onSubmit={(event) => submitFarmerAction(event, editVaccineAction)}
              className="space-y-3"
            >
              <FormField label={t("farmer.panel.health.vaccineName")} htmlFor="ev-name">
                <Input
                  id="ev-name"
                  name="vaccine_name"
                  defaultValue={editingVaccine.vaccine_name}
                  required
                />
              </FormField>
              <FormField label={t("farmer.panel.date")} htmlFor="ev-date">
                <Input
                  id="ev-date"
                  name="vaccination_date"
                  type="date"
                  defaultValue={editingVaccine.vaccination_date ?? todayIso}
                  required
                />
              </FormField>
              <FormField label={t("farmer.panel.health.nextDue")} htmlFor="ev-next">
                <Input
                  id="ev-next"
                  name="next_due_date"
                  type="date"
                  defaultValue={editingVaccine.next_due_date ?? ""}
                />
              </FormField>
              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setEditingVaccine(null)}
                >
                  {t("farmer.panel.cancel")}
                </Button>
                <Button type="submit" disabled={isUpdatingVaccine}>
                  {isUpdatingVaccine ? t("farmer.panel.saving") : t("farmer.panel.save")}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CONFIRM DELETE MODAL */}
      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-surface p-5 shadow-xl">
            <h3 className="text-base font-bold text-ink">{confirmDelete.label}</h3>
            <p className="mt-2 text-sm text-muted">{t("farmer.panel.confirmDelete")}</p>
            <div className="mt-5 flex justify-end gap-2">
              <Button
                type="button"
                variant="secondary"
                disabled={isDeleting}
                onClick={() => setConfirmDelete(null)}
              >
                {t("farmer.panel.cancel")}
              </Button>
              <Button
                type="button"
                variant="danger"
                disabled={isDeleting}
                onClick={handleConfirmedDelete}
              >
                {isDeleting ? t("farmer.panel.saving") : t("farmer.panel.delete")}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
