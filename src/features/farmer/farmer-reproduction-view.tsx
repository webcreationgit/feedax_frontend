"use client";

import { ArrowLeft, Baby, Plus, Trash2 } from "lucide-react";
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
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toast";
import { AdminPager } from "@/features/admin/admin-ui";
import {
  createFarmerCalvingAction,
  createReproductionFromOverviewAction,
  deleteCalvingRecordAction,
  deleteReproductiveRecordAction,
} from "@/features/admin/animals/actions";
import type { AdminCalvingRecord } from "@/features/admin/animals/types";
import type { LivestockPickerOptions } from "@/features/admin/picker-data";
import type { AdminActionResult, AdminListResult } from "@/features/admin/types";
import type {
  FarmerOverviewResult,
  FarmerReproductionFilters,
  FarmerReproductionOverview,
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
import { formatBusinessDate } from "@/lib/i18n/format";

type ReproTab = "add" | "calving" | "history";

const eventTypes = [
  "heat",
  "insemination",
  "natural_service",
  "pregnancy_confirmed",
  "pregnancy_loss",
  "dry_off",
] as const;

const pregnancyStatuses = ["open", "pregnant", "calved", "lost", "unknown"] as const;
const calvingOutcomes = ["live_birth", "stillbirth", "other"] as const;
const calfGenders = ["female", "male", "unknown"] as const;
const calfConditions = ["healthy", "weak", "needs_care", "deceased"] as const;

export function FarmerReproductionView({
  pickerOptions,
  result,
  calvingsResult,
  filters,
  query,
  initialTab,
}: {
  pickerOptions: LivestockPickerOptions;
  result: FarmerOverviewResult<FarmerReproductionOverview>;
  calvingsResult: AdminListResult<AdminCalvingRecord>;
  filters: FarmerReproductionFilters;
  query: Record<string, string>;
  initialTab: string;
}) {
  const { t, locale } = useTranslation();
  const toast = useToast();
  const refreshView = useRefreshAfterSave();

  const resolvedTab: ReproTab =
    initialTab === "add"
      ? "add"
      : initialTab === "calving" || initialTab === "calvings"
        ? "calving"
        : "history";

  const [tab, setTab] = useState<ReproTab>(resolvedTab);
  const preferredFarm = usePreferredFarmerFarm();
  const [manualFarmCode, setManualFarmCode] = useState<string | null>(null);
  const formFarmCode =
    manualFarmCode ??
    (filters.farmCode || preferredFarm || pickerOptions.farms[0]?.farm_code || "");
  const setFormFarmCode = setManualFarmCode;
  const [formAnimalCode, setFormAnimalCode] = useState<string>(filters.animalCode);
  const [eventType, setEventType] = useState<string>("insemination");
  const [calvingOutcome, setCalvingOutcome] = useState<string>("live_birth");
  const [registerCalf, setRegisterCalf] = useState<boolean>(true);
  const [confirmDelete, setConfirmDelete] = useState<
    | { type: "repro"; id: number; animalCode: string; label: string }
    | { type: "calving"; id: number; animalCode: string; label: string }
    | null
  >(null);
  const [isDeleting, startDeleteTransition] = useTransition();

  const reproFormRef = useRef<HTMLFormElement>(null);
  const calvingFormRef = useRef<HTMLFormElement>(null);
  const todayIso = new Date().toISOString().slice(0, 10);

  const [reproState, reproAction, isSavingRepro] = useActionState(
    async (prev: AdminActionResult | null, fd: FormData) => {
      const res = await createReproductionFromOverviewAction(prev, fd);
      if (res.success) {
        toast.success(res.message);
        reproFormRef.current?.reset();
        refreshView();
        setTab("history");
      } else {
        toast.error(res.message);
      }
      return res;
    },
    null,
  );

  const [calvingState, calvingAction, isSavingCalving] = useActionState(
    async (prev: AdminActionResult | null, fd: FormData) => {
      const res = await createFarmerCalvingAction(prev, fd);
      if (res.success) {
        toast.success(res.message);
        calvingFormRef.current?.reset();
        refreshView();
        setTab("history");
      } else {
        toast.error(res.message);
      }
      return res;
    },
    null,
  );

  const farmAnimals = useMemo(() => {
    const eligible = pickerOptions.animals.filter(
      (a) =>
        a.gender === "female" &&
        (a.animal_status === "active" || !a.animal_status),
    );
    if (!formFarmCode) return eligible;
    return eligible.filter((a) => a.farm_code === formFarmCode);
  }, [formFarmCode, pickerOptions.animals]);

  const selectedMotherAnimal = useMemo(() => {
    return pickerOptions.animals.find((a) => a.animal_code === formAnimalCode) ?? null;
  }, [formAnimalCode, pickerOptions.animals]);

  const handleFarmChange = (nextFarm: string) => {
    setFormFarmCode(nextFarm);
    savePreferredFarmerFarm(nextFarm);
    setFormAnimalCode("");
  };

  const cancelReproEntry = () => {
    reproFormRef.current?.reset();
    setEventType("insemination");
    setTab("history");
  };

  const cancelCalvingEntry = () => {
    calvingFormRef.current?.reset();
    setCalvingOutcome("live_birth");
    setRegisterCalf(true);
    setTab("history");
  };

  const handleConfirmedDelete = () => {
    if (!confirmDelete) return;
    const item = confirmDelete;
    startDeleteTransition(async () => {
      const res =
        item.type === "repro"
          ? await deleteReproductiveRecordAction(item.animalCode, item.id)
          : await deleteCalvingRecordAction(item.animalCode, item.id);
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
  const records = overview?.records ?? [];
  const calvings =
    calvingsResult.status === "ok"
      ? calvingsResult.rows
      : (overview?.recent_calvings ?? []);

  const showBreedingDetails =
    eventType === "insemination" || eventType === "natural_service";
  const showPregnancyDetails =
    eventType === "pregnancy_confirmed" || eventType === "insemination";

  return (
    <div className="space-y-6">
      <PageHeader
        title={
          tab === "add"
            ? t("farmer.panel.addReproduction")
            : tab === "calving"
              ? t("farmer.panel.recordCalving")
              : t("farmer.reproduction.title")
        }
        description={t("farmer.reproduction.description")}
        actions={
          tab !== "history" ? (
            <Button
              type="button"
              variant="secondary"
              onClick={() => setTab("history")}
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
              {t("common.back")}
            </Button>
          ) : (
            <div className="flex flex-wrap gap-2">
              <Button type="button" onClick={() => setTab("add")}>
                <Plus className="size-4" aria-hidden="true" />
                {t("farmer.panel.addReproduction")}
              </Button>
              <Button
                type="button"
                variant="secondary"
                onClick={() => setTab("calving")}
              >
                <Baby className="size-4" aria-hidden="true" />
                {t("farmer.panel.recordCalving")}
              </Button>
            </div>
          )
        }
      />

      {/* ADD REPRODUCTION EVENT STANDALONE VIEW */}
      {tab === "add" && (
        <Card className="w-full">
          <div className="mb-5">
            <h2 className="text-lg font-bold text-ink">
              {t("farmer.panel.addReproduction")}
            </h2>
          </div>

          {reproState && !reproState.success && (
            <div className="mb-4">
              <Alert tone="danger" title={reproState.message} />
            </div>
          )}

          <form
            ref={reproFormRef}
            onSubmit={(event) => submitFarmerAction(event, reproAction)}
            className="space-y-4"
          >
            <div className={pickerOptions.farms.length > 1 ? "grid gap-4 sm:grid-cols-2" : ""}>
              {pickerOptions.farms.length > 1 && (
                <FormField label={t("farmer.panel.selectFarm")} htmlFor="fr-farm">
                  <Select
                    id="fr-farm"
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
                htmlFor="fr-animal"
                required
              >
                <Select
                  id="fr-animal"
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

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                label={t("farmer.reproduction.eventType")}
                htmlFor="fr-type"
                required
              >
                <Select
                  id="fr-type"
                  name="event_type"
                  value={eventType}
                  onChange={(e) => setEventType(e.target.value)}
                >
                  {eventTypes.map((ev) => (
                    <option key={ev} value={ev}>
                      {farmerEnumLabel(t, "reproductionEvent", ev)}
                    </option>
                  ))}
                </Select>
              </FormField>

              <FormField
                label={t("farmer.panel.repro.eventDate")}
                htmlFor="fr-date"
                required
              >
                <Input
                  id="fr-date"
                  name="event_date"
                  type="date"
                  defaultValue={todayIso}
                  required
                />
              </FormField>
            </div>

            {showBreedingDetails && (
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField label={t("farmer.reproduction.semen")} htmlFor="fr-semen">
                  <Input id="fr-semen" name="semen_or_bull_details" type="text" />
                </FormField>
                <FormField label={t("farmer.reproduction.technician")} htmlFor="fr-tech">
                  <Input id="fr-tech" name="technician_name" type="text" />
                </FormField>
              </div>
            )}

            {showPregnancyDetails && (
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  label={t("farmer.reproduction.expectedCalving")}
                  htmlFor="fr-exp"
                >
                  <Input id="fr-exp" name="expected_calving_date" type="date" />
                </FormField>
                <FormField label={t("admin.columns.status")} htmlFor="fr-pstat">
                  <Select
                    id="fr-pstat"
                    name="pregnancy_status"
                    defaultValue={
                      eventType === "pregnancy_confirmed" ? "pregnant" : "unknown"
                    }
                  >
                    {pregnancyStatuses.map((s) => (
                      <option key={s} value={s}>
                        {farmerEnumLabel(t, "pregnancyStatus", s)}
                      </option>
                    ))}
                  </Select>
                </FormField>
              </div>
            )}

            <FormField label={t("farmer.reproduction.outcome")} htmlFor="fr-out">
              <Input id="fr-out" name="outcome" type="text" />
            </FormField>

            <FormField label={t("farmer.panel.notes")} htmlFor="fr-notes">
              <Textarea id="fr-notes" name="notes" rows={2} />
            </FormField>

            <div className="flex flex-col-reverse gap-2 sm:flex-row">
              <Button
                type="button"
                variant="secondary"
                onClick={cancelReproEntry}
                className="sm:flex-1"
              >
                {t("farmer.panel.cancel")}
              </Button>
              <Button
                type="submit"
                disabled={isSavingRepro}
                className="py-3 text-base sm:flex-1"
              >
                {isSavingRepro ? t("farmer.panel.saving") : t("farmer.panel.save")}
              </Button>
            </div>
          </form>
        </Card>
      )}

      {/* RECORD CALVING STANDALONE VIEW */}
      {tab === "calving" && (
        <Card className="w-full">
          <div className="mb-5">
            <h2 className="text-lg font-bold text-ink">
              {t("farmer.panel.recordCalving")}
            </h2>
          </div>

          {calvingState && !calvingState.success && (
            <div className="mb-4">
              <Alert tone="danger" title={calvingState.message} />
            </div>
          )}

          <form
            ref={calvingFormRef}
            onSubmit={(event) => submitFarmerAction(event, calvingAction)}
            className="space-y-4"
          >
            <input
              type="hidden"
              name="farm_code"
              value={selectedMotherAnimal?.farm_code ?? formFarmCode}
            />
            <input
              type="hidden"
              name="animal_type"
              value={selectedMotherAnimal?.animal_type ?? "cow"}
            />

            <div className={pickerOptions.farms.length > 1 ? "grid gap-4 sm:grid-cols-2" : ""}>
              {pickerOptions.farms.length > 1 && (
                <FormField label={t("farmer.panel.selectFarm")} htmlFor="fc-farm">
                  <Select
                    id="fc-farm"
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
                htmlFor="fc-animal"
                required
              >
                <Select
                  id="fc-animal"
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

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                label={t("farmer.panel.repro.calvingDate")}
                htmlFor="fc-date"
                required
              >
                <Input
                  id="fc-date"
                  name="calving_date"
                  type="date"
                  defaultValue={todayIso}
                  required
                />
              </FormField>

              <FormField
                label={t("farmer.reproduction.outcome")}
                htmlFor="fc-out"
                required
              >
                <Select
                  id="fc-out"
                  name="outcome"
                  value={calvingOutcome}
                  onChange={(e) => setCalvingOutcome(e.target.value)}
                >
                  {calvingOutcomes.map((o) => (
                    <option key={o} value={o}>
                      {t(`farmer.repro.outcome.${o}`)}
                    </option>
                  ))}
                </Select>
              </FormField>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label={t("farmer.panel.repro.calfGender")} htmlFor="fc-gender">
                <Select id="fc-gender" name="calf_gender" defaultValue="female">
                  {calfGenders.map((g) => (
                    <option key={g} value={g}>
                      {t(
                        g === "female"
                          ? "farmer.animals.female"
                          : g === "male"
                            ? "farmer.animals.male"
                            : "farmer.animals.unknown",
                      )}
                    </option>
                  ))}
                </Select>
              </FormField>

              <FormField label={t("farmer.panel.repro.calfHealth")} htmlFor="fc-cond">
                <Select id="fc-cond" name="calf_health_condition" defaultValue="healthy">
                  {calfConditions.map((c) => (
                    <option key={c} value={c}>
                      {t(`farmer.repro.condition.${c}`)}
                    </option>
                  ))}
                </Select>
              </FormField>
            </div>

            {calvingOutcome === "live_birth" && (
              <div className="space-y-3 rounded-xl border border-[#cce9d8] bg-[#f4fbf7] p-4">
                <label className="flex cursor-pointer items-center gap-2 text-sm font-bold text-[#008755]">
                  <input
                    type="checkbox"
                    name="register_calf"
                    value="1"
                    checked={registerCalf}
                    onChange={(e) => setRegisterCalf(e.target.checked)}
                    className="size-4 accent-brand-600"
                  />
                  {t("farmer.panel.repro.registerCalf")}
                </label>

                {registerCalf && (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <FormField
                      label={t("farmer.panel.repro.calfName")}
                      htmlFor="fc-cname"
                    >
                      <Input
                        id="fc-cname"
                        name="calf_name"
                        type="text"
                        placeholder={t("farmer.panel.repro.calfNamePlaceholder")}
                      />
                    </FormField>
                    <FormField label={t("farmer.panel.repro.calfTag")} htmlFor="fc-ctag">
                      <Input id="fc-ctag" name="calf_ear_tag" type="text" />
                    </FormField>
                  </div>
                )}
              </div>
            )}

            <FormField label={t("farmer.panel.notes")} htmlFor="fc-comp">
              <Textarea id="fc-comp" name="complications" rows={2} />
            </FormField>

            <div className="flex flex-col-reverse gap-2 sm:flex-row">
              <Button
                type="button"
                variant="secondary"
                onClick={cancelCalvingEntry}
                className="sm:flex-1"
              >
                {t("farmer.panel.cancel")}
              </Button>
              <Button
                type="submit"
                disabled={isSavingCalving}
                className="py-3 text-base sm:flex-1"
              >
                {isSavingCalving ? t("farmer.panel.saving") : t("farmer.panel.save")}
              </Button>
            </div>
          </form>
        </Card>
      )}

      {/* TAB 5: REPRODUCTION & CALVING TIMELINE / HISTORY */}
      {tab === "history" && (
        <div className="space-y-5">
          <Card>
            <form
              method="GET"
              action="/farmer/reproduction"
              className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
            >
              <input type="hidden" name="tab" value="history" />
              {pickerOptions.farms.length > 1 && (
                <FormField label={t("farmer.panel.selectFarm")} htmlFor="rh-farm">
                  <Select id="rh-farm" name="farm" defaultValue={filters.farmCode ?? ""}>
                    <option value="">{t("farmer.panel.allFarms")}</option>
                    {pickerOptions.farms.map((f) => (
                      <option key={f.farm_code} value={f.farm_code}>
                        {f.farm_name}
                      </option>
                    ))}
                  </Select>
                </FormField>
              )}

              <FormField label={t("farmer.panel.selectAnimal")} htmlFor="rh-animal">
                <Select
                  id="rh-animal"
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

              <FormField label={t("farmer.reproduction.eventType")} htmlFor="rh-type">
                <Select id="rh-type" name="event_type" defaultValue={filters.eventType}>
                  <option value="">{t("admin.filters.all")}</option>
                  {eventTypes.map((ev) => (
                    <option key={ev} value={ev}>
                      {farmerEnumLabel(t, "reproductionEvent", ev)}
                    </option>
                  ))}
                </Select>
              </FormField>

              <div className="flex items-end gap-2">
                <Button type="submit">{t("admin.filters.apply")}</Button>
                <a
                  href="/farmer/reproduction?tab=history"
                  className="rounded-xl border border-line bg-surface px-4 py-2 text-sm font-semibold text-muted hover:text-ink"
                >
                  {t("admin.filters.reset")}
                </a>
              </div>
            </form>
          </Card>

          <Card className="space-y-4">
            <h2 className="text-base font-bold text-ink">
              {t("farmer.reproduction.recordsTitle")}
            </h2>
            {records.length === 0 ? (
              <EmptyState compact title={t("farmer.reproduction.empty")} />
            ) : (
              <div className="space-y-3 border-l-2 border-[#bfe8d3] pl-4 md:hidden">
                {records.map((rep) => {
                  const code = rep.animal_code ?? "";
                  return (
                    <div
                      key={rep.id}
                      className="rounded-xl border border-line bg-[#fafcfb] p-3.5 text-sm"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <p className="font-bold text-ink">
                            {rep.animal_name || code || "—"} ·{" "}
                            {farmerEnumLabel(t, "reproductionEvent", rep.event_type)}
                          </p>
                          <p className="text-xs text-muted">
                            {rep.event_date
                              ? formatBusinessDate(rep.event_date, locale)
                              : "—"}
                            {rep.semen_or_bull_details
                              ? ` · ${rep.semen_or_bull_details}`
                              : ""}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          {rep.pregnancy_status && (
                            <Badge tone={farmerStatusTone(rep.pregnancy_status)}>
                              {farmerEnumLabel(
                                t,
                                "pregnancyStatus",
                                rep.pregnancy_status,
                              )}
                            </Badge>
                          )}
                          {code && (
                            <button
                              type="button"
                              onClick={() =>
                                setConfirmDelete({
                                  type: "repro",
                                  id: rep.id,
                                  animalCode: code,
                                  label: `${rep.animal_name || code} - ${farmerEnumLabel(
                                    t,
                                    "reproductionEvent",
                                    rep.event_type,
                                  )}`,
                                })
                              }
                              aria-label={t("farmer.panel.delete")}
                              className="rounded-lg border border-rose-200 bg-rose-50 p-1.5 text-rose-700 hover:bg-rose-100"
                            >
                              <Trash2 className="size-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-sm">
                <thead className="border-b border-line text-left text-xs uppercase tracking-wide text-muted">
                  <tr>
                    <th scope="col" className="px-3 py-2 font-semibold">
                      {t("farmer.panel.selectAnimal")}
                    </th>
                    <th scope="col" className="px-3 py-2 font-semibold">
                      {t("farmer.reproduction.eventType")}
                    </th>
                    <th scope="col" className="px-3 py-2 font-semibold">
                      {t("farmer.panel.repro.eventDate")}
                    </th>
                    <th scope="col" className="px-3 py-2 font-semibold">
                      {t("farmer.reproduction.expectedCalving")}
                    </th>
                    <th scope="col" className="px-3 py-2 font-semibold">
                      {t("farmer.farms.status")}
                    </th>
                    <th scope="col" className="px-3 py-2 text-right font-semibold">
                      {t("farmer.farms.actions")}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {records.map((rep) => {
                    const code = rep.animal_code ?? "";
                    return (
                      <tr key={rep.id} className="hover:bg-[#fafcfb]">
                        <td className="px-3 py-3 font-semibold text-ink">
                          {code ? (
                            <Link
                              href={`/farmer/animals/${encodeURIComponent(code)}`}
                              className="hover:text-brand-600"
                            >
                              {rep.animal_name || code}
                            </Link>
                          ) : (
                            "—"
                          )}
                        </td>
                        <td className="px-3 py-3">
                          {farmerEnumLabel(t, "reproductionEvent", rep.event_type)}
                        </td>
                        <td className="px-3 py-3 text-muted">
                          {rep.event_date
                            ? formatBusinessDate(rep.event_date, locale)
                            : "—"}
                        </td>
                        <td className="px-3 py-3 text-muted">
                          {rep.expected_calving_date
                            ? formatBusinessDate(rep.expected_calving_date, locale)
                            : "—"}
                        </td>
                        <td className="px-3 py-3">
                          {rep.pregnancy_status ? (
                            <Badge tone={farmerStatusTone(rep.pregnancy_status)}>
                              {farmerEnumLabel(
                                t,
                                "pregnancyStatus",
                                rep.pregnancy_status,
                              )}
                            </Badge>
                          ) : (
                            "—"
                          )}
                        </td>
                        <td className="px-3 py-3">
                          {code && (
                            <div className="flex justify-end">
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() =>
                                  setConfirmDelete({
                                    type: "repro",
                                    id: rep.id,
                                    animalCode: code,
                                    label: `${rep.animal_name || code} - ${farmerEnumLabel(
                                      t,
                                      "reproductionEvent",
                                      rep.event_type,
                                    )}`,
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
            </div>
            {result.status === "ok" && (
              <AdminPager
                basePath="/farmer/reproduction"
                query={query}
                page={result.page}
                lastPage={result.lastPage}
                total={result.total}
              />
            )}
          </Card>

          <Card className="space-y-4">
            <h2 className="text-base font-bold text-ink">
              {t("farmer.panel.repro.calvingRecords")}
            </h2>
            {calvings.length === 0 ? (
              <EmptyState compact title={t("farmer.reproduction.calvingsEmpty")} />
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {calvings.map((calv) => {
                  const motherCode =
                    calv.mother_animal?.animal_code || calv.animal_code || "";
                  const motherName =
                    calv.mother_animal?.animal_name || calv.animal_name || motherCode;
                  return (
                    <div
                      key={calv.id}
                      className="flex flex-col justify-between rounded-xl border border-line bg-[#fafcfb] p-3.5 text-sm"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-bold text-ink">
                            {motherName || "—"}
                          </p>
                          <p className="text-xs text-muted">
                            {calv.calving_date
                              ? formatBusinessDate(calv.calving_date, locale)
                              : "—"}
                            {calv.calf_gender ? ` · ${calv.calf_gender}` : ""}
                          </p>
                        </div>
                        {calv.outcome && (
                          <Badge tone="success">
                            {t(
                              calv.outcome === "live_birth"
                                ? "farmer.repro.outcome.live_birth"
                                : calv.outcome === "stillbirth"
                                  ? "farmer.repro.outcome.stillbirth"
                                  : "farmer.repro.outcome.other",
                            )}
                          </Badge>
                        )}
                      </div>
                      <div className="mt-3 flex items-center justify-between border-t border-line pt-2 text-xs">
                        {calv.calf ? (
                          <Link
                            href={`/farmer/animals/${encodeURIComponent(
                              calv.calf.animal_code,
                            )}`}
                            className="font-bold text-brand-600 hover:underline"
                          >
                            {calv.calf.animal_name || calv.calf.animal_code}
                          </Link>
                        ) : (
                          <span className="text-muted">
                            {calv.calf_health_condition ?? ""}
                          </span>
                        )}
                        {motherCode && (
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmDelete({
                                type: "calving",
                                id: calv.id,
                                animalCode: motherCode,
                                label: motherName || "Calving",
                              })
                            }
                            aria-label={t("farmer.panel.delete")}
                            className="rounded-lg border border-rose-200 bg-rose-50 p-1 text-rose-700 hover:bg-rose-100"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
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
