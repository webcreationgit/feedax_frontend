"use client";

import { ArrowLeft, Pencil, Plus, X } from "lucide-react";

import { useActionState, useMemo, useRef, useState } from "react";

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

import type { AdminActionResult } from "@/features/admin/types";

import {
  recordDailyMilkAction,
  updateMilkRecordAction,
} from "@/features/admin/milk/actions";

import type {
  AdminAnimalMilkRecord,
  AdminFarmMilkRecord,
  AdminMilkFilters,
} from "@/features/admin/milk/types";

import type { LivestockPickerOptions } from "@/features/admin/picker-data";

import type { DisplayRuntimeSettings } from "@/features/admin/settings/types";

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

import type { Locale } from "@/lib/i18n/config";
import { formatBusinessDate, formatNumber } from "@/lib/i18n/format";

type MilkTab = "add" | "history";

const milkStatuses = ["recorded", "zero", "not_milked", "dry", "sick"] as const;

function recordedMilkLitres(
  record: { quantity_litres?: number | string | null; entry_status?: string | null } | null | undefined,
): number | null {
  if (!record) return null;
  if (record.entry_status === "not_milked" || record.entry_status === "dry") return null;
  if (record.quantity_litres == null || record.quantity_litres === "") return null;
  return Number(record.quantity_litres);
}

function milkQuantityLabel(
  record: { quantity_litres?: number | string | null; entry_status?: string | null } | null | undefined,
  locale: Locale,
): string {
  const litres = recordedMilkLitres(record);
  return litres == null ? "—" : `${formatNumber(litres, locale)} L`;
}

export function FarmerMilkView({
  pickerOptions,

  selectedFarmCode,

  initialAnimalCode,

  initialTab,

  filters,

  farmRecords,

  animalRecords,

  displaySettings,
}: {
  pickerOptions: LivestockPickerOptions;

  selectedFarmCode: string;

  initialAnimalCode: string;

  initialTab: string;

  filters: AdminMilkFilters;

  farmRecords: AdminFarmMilkRecord[];

  animalRecords: AdminAnimalMilkRecord[];

  displaySettings: DisplayRuntimeSettings | null;
}) {
  const { t, locale } = useTranslation();

  const toast = useToast();
  const refreshView = useRefreshAfterSave();

  const resolvedTab: MilkTab = initialTab === "add" ? "add" : "history";

  const [tab, setTab] = useState<MilkTab>(resolvedTab);

  const preferredFarm = usePreferredFarmerFarm();

  const [manualFarmCode, setManualFarmCode] = useState<string | null>(null);

  const formFarmCode =
    manualFarmCode ??
    (selectedFarmCode || preferredFarm || pickerOptions.farms[0]?.farm_code || "");

  const setFormFarmCode = setManualFarmCode;

  const [scope, setScope] = useState<"animal" | "farm">("animal");

  const [formAnimalCode, setFormAnimalCode] = useState<string>(initialAnimalCode);

  const [entryStatus, setEntryStatus] = useState<string>("recorded");

  const [morningInput, setMorningInput] = useState<string>("");

  const [eveningInput, setEveningInput] = useState<string>("");

  const [editingRecord, setEditingRecord] = useState<
    | { scope: "farm"; record: AdminFarmMilkRecord }
    | { scope: "animal"; record: AdminAnimalMilkRecord }
    | null
  >(null);

  const [editStatus, setEditStatus] = useState<string>("recorded");

  const formRef = useRef<HTMLFormElement>(null);

  const [createState, createAction, isCreating] = useActionState(
    async (prev: AdminActionResult | null, fd: FormData) => {
      const res = await recordDailyMilkAction(prev, fd);

      if (res.success) {
        toast.success(res.message);

        formRef.current?.reset();

        setMorningInput("");

        setEveningInput("");

        setEntryStatus("recorded");

        refreshView();

        setTab("history");
      } else {
        toast.error(res.message);
      }

      return res;
    },

    null,
  );

  const [editState, editAction, isEditing] = useActionState(
    async (prev: AdminActionResult | null, fd: FormData) => {
      if (!editingRecord) {
        return { success: false, message: "No record selected." };
      }

      const res = await updateMilkRecordAction(
        editingRecord.scope,

        editingRecord.record.farm_code ?? formFarmCode,

        editingRecord.record.id,

        prev,

        fd,
      );

      if (res.success) {
        toast.success(res.message);

        refreshView();

        setEditingRecord(null);
      } else {
        toast.error(res.message);
      }

      return res;
    },

    null,
  );

  const farmAnimals = useMemo(() => {
    if (!formFarmCode) return pickerOptions.animals;

    return pickerOptions.animals.filter(
      (a) =>
        a.farm_code === formFarmCode &&
        a.gender === "female" &&
        (a.animal_status === "active" || !a.animal_status),
    );
  }, [formFarmCode, pickerOptions.animals]);

  type MilkRowRecord = AdminAnimalMilkRecord | AdminFarmMilkRecord;

  const milkRows = useMemo(() => {
    const rows = new Map<
      string,
      {
        key: string;

        date: string;

        label: string;

        morning: MilkRowRecord | null;

        evening: MilkRowRecord | null;

        other: MilkRowRecord | null;
      }
    >();

    const add = (record: MilkRowRecord, scope: "animal" | "farm") => {
      const date = record.production_date ?? "";

      const owner =
        scope === "animal"
          ? ((record as AdminAnimalMilkRecord).animal?.animal_code ?? "")
          : (record.farm_code ?? "");

      const key = `${scope}-${owner}-${date}`;

      const label =
        scope === "animal"
          ? (record as AdminAnimalMilkRecord).animal?.animal_name ||
            (record as AdminAnimalMilkRecord).animal?.animal_code ||
            record.farm_name ||
            ""
          : `${record.farm_name || record.farm_code || ""} (${t("farmer.panel.scope.wholeFarm")})`;

      const row = rows.get(key) ?? {
        key,
        date,
        label,
        morning: null,
        evening: null,
        other: null,
      };

      if (record.session === "morning") row.morning = record;
      else if (record.session === "evening") row.evening = record;
      else row.other = record;

      rows.set(key, row);
    };

    animalRecords.forEach((record) => add(record, "animal"));

    farmRecords.forEach((record) => add(record, "farm"));

    return [...rows.values()].sort((a, b) => (a.date < b.date ? 1 : -1));
  }, [animalRecords, farmRecords, t]);

  const openEdit = (record: MilkRowRecord) => {
    setEditingRecord(
      "animal" in record
        ? { scope: "animal", record: record as AdminAnimalMilkRecord }
        : { scope: "farm", record: record as AdminFarmMilkRecord },
    );

    setEditStatus(record.entry_status || "recorded");
  };

  const autoTotalLitres = useMemo(() => {
    if (entryStatus !== "recorded") return 0;

    const m = Number.parseFloat(morningInput) || 0;

    const e = Number.parseFloat(eveningInput) || 0;

    return Math.max(0, m + e);
  }, [entryStatus, morningInput, eveningInput]);

  const fatSnfMode = displaySettings?.milk_fat_snf_mode ?? "optional";

  const todayIso = new Date().toISOString().slice(0, 10);

  const cancelEntry = () => {
    formRef.current?.reset();
    setMorningInput("");
    setEveningInput("");
    setEntryStatus("recorded");
    setTab("history");
  };

  const handleFarmChange = (nextFarm: string) => {
    setFormFarmCode(nextFarm);

    savePreferredFarmerFarm(nextFarm);

    setFormAnimalCode("");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={tab === "add" ? t("farmer.panel.recordMilk") : t("farmer.nav.milk")}
        description={t("farmer.panel.milk.subtitle")}
        actions={
          tab === "add" ? (
            <Button
              type="button"
              variant="secondary"
              onClick={() => setTab("history")}
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
              {t("common.back")}
            </Button>
          ) : (
            <Button type="button" onClick={() => setTab("add")}>
              <Plus className="size-4" aria-hidden="true" />
              {t("farmer.panel.recordMilk")}
            </Button>
          )
        }
      />

      {/* RECORD MILK STANDALONE VIEW */}

      {tab === "add" && (
        <Card className="w-full">
          <div className="mb-5 space-y-1">
            <h2 className="text-lg font-bold text-ink">{t("farmer.panel.recordMilk")}</h2>

            <p className="text-xs text-muted">{t("farmer.panel.milk.subtitle")}</p>
          </div>

          {createState && !createState.success && (
            <div className="mb-4">
              <Alert tone="danger" title={createState.message} />
            </div>
          )}

          <form
            ref={formRef}
            onSubmit={(event) => submitFarmerAction(event, createAction)}
            className="space-y-4"
          >
            <input type="hidden" name="recording_scope" value={scope} />

            {pickerOptions.farms.length === 1 ? (
              <input type="hidden" name="farm_code" value={pickerOptions.farms[0].farm_code} />
            ) : (
              <FormField label={t("farmer.panel.selectFarm")} htmlFor="fm-farm" required>
                <Select
                  id="fm-farm"

                  name="farm_code"

                  value={formFarmCode}

                  onChange={(e) => handleFarmChange(e.target.value)}

                  required
                >
                  <option value="">{t("farmer.panel.selectFarm")}</option>

                  {pickerOptions.farms.map((farm) => (
                    <option key={farm.farm_code} value={farm.farm_code}>
                      {farm.farm_name} ({farm.farm_code})
                    </option>
                  ))}
                </Select>
              </FormField>
            )}

            {/* Recording Scope Switch */}

            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-ink">{t("admin.columns.type")}</p>
              <TabStrip
                ariaLabel={t("admin.columns.type")}
                items={
                  [
                    { id: "animal", label: t("farmer.panel.scope.singleAnimal") },
                    { id: "farm", label: t("farmer.panel.scope.wholeFarm") },
                  ] as const
                }
                value={scope}
                onChange={setScope}
              />
            </div>

            {scope === "animal" && (
              <FormField
                label={t("farmer.panel.selectAnimal")}
                htmlFor="fm-animal"
                required
              >
                <Select
                  id="fm-animal"

                  name="animal_code"

                  value={formAnimalCode}

                  onChange={(e) => setFormAnimalCode(e.target.value)}

                  required
                >
                  <option value="">{t("farmer.panel.selectAnimal")}</option>

                  {farmAnimals.map((animal) => (
                    <option key={animal.animal_code} value={animal.animal_code}>
                      {animal.animal_name || animal.animal_code}

                      {animal.ear_tag_number ? ` · ${animal.ear_tag_number}` : ""}
                    </option>
                  ))}
                </Select>
              </FormField>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label={t("farmer.panel.date")} htmlFor="fm-date" required>
                <Input
                  id="fm-date"

                  name="production_date"

                  type="date"

                  defaultValue={todayIso}

                  required
                />
              </FormField>

              <FormField
                label={t("farmer.panel.milk.status")}
                htmlFor="fm-status"
                required
              >
                <Select
                  id="fm-status"

                  name="entry_status"

                  value={entryStatus}

                  onChange={(e) => setEntryStatus(e.target.value)}
                >
                  {milkStatuses.map((status) => (
                    <option key={status} value={status}>
                      {farmerEnumLabel(t, "milkStatus", status)}
                    </option>
                  ))}
                </Select>
              </FormField>
            </div>

            {entryStatus === "recorded" && (
              <>
                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField label={t("farmer.panel.milk.morning")} htmlFor="fm-morning">
                    <Input
                      id="fm-morning"

                      name="morning_litres"

                      type="number"

                      min="0"

                      step="0.01"

                      placeholder="0.0"

                      value={morningInput}

                      onChange={(e) => setMorningInput(e.target.value)}
                    />
                  </FormField>

                  <FormField label={t("farmer.panel.milk.evening")} htmlFor="fm-evening">
                    <Input
                      id="fm-evening"

                      name="evening_litres"

                      type="number"

                      min="0"

                      step="0.01"

                      placeholder="0.0"

                      value={eveningInput}

                      onChange={(e) => setEveningInput(e.target.value)}
                    />
                  </FormField>
                </div>

                <div className="flex items-center justify-between rounded-xl border border-[#cce9d8] bg-[#f4fbf7] px-4 py-3">
                  <span className="text-sm font-semibold text-[#008755]">
                    {t("farmer.panel.milk.dailyTotal")}
                  </span>

                  <span className="text-xl font-extrabold text-[#008755]">
                    {formatNumber(autoTotalLitres, locale, { maximumFractionDigits: 2 })}{" "}
                    L
                  </span>
                </div>

                {fatSnfMode !== "hidden" && (
                  <div className="grid gap-4 sm:grid-cols-2">
                    <FormField
                      label={t("farmer.panel.milk.fat")}

                      htmlFor="fm-fat"

                      required={fatSnfMode === "required"}
                    >
                      <Input
                        id="fm-fat"

                        name="fat_percentage"

                        type="number"

                        min="0"

                        max="15"

                        step="0.1"

                        placeholder="4.2"

                        required={fatSnfMode === "required"}
                      />
                    </FormField>

                    <FormField
                      label={t("farmer.panel.milk.snf")}

                      htmlFor="fm-snf"

                      required={fatSnfMode === "required"}
                    >
                      <Input
                        id="fm-snf"

                        name="snf_percentage"

                        type="number"

                        min="0"

                        max="15"

                        step="0.1"

                        placeholder="8.5"

                        required={fatSnfMode === "required"}
                      />
                    </FormField>
                  </div>
                )}
              </>
            )}

            <FormField label={t("farmer.panel.notes")} htmlFor="fm-notes">
              <Textarea id="fm-notes" name="notes" rows={2} />
            </FormField>

            <div className="flex flex-col-reverse gap-2 sm:flex-row">
              <Button
                type="button"
                variant="secondary"
                onClick={cancelEntry}
                className="sm:flex-1"
              >
                {t("farmer.panel.cancel")}
              </Button>
              <Button
                type="submit"
                disabled={isCreating}
                className="py-3 text-base sm:flex-1"
              >
                {isCreating ? t("farmer.panel.saving") : t("farmer.panel.save")}
              </Button>
            </div>
          </form>
        </Card>
      )}

      {/* TAB 3: MILK HISTORY & FILTERS */}

      {tab === "history" && (
        <div className="space-y-5">
          {/* Simple GET Filter Form */}

          <Card>
            <form
              method="GET"
              action="/farmer/milk"
              className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5"
            >
              <input type="hidden" name="tab" value="history" />

              {pickerOptions.farms.length > 1 && (
                <FormField label={t("farmer.panel.selectFarm")} htmlFor="mh-farm">
                  <Select id="mh-farm" name="farm" defaultValue={filters.farmCode ?? ""}>
                    <option value="">{t("farmer.panel.allFarms")}</option>

                    {pickerOptions.farms.map((f) => (
                      <option key={f.farm_code} value={f.farm_code}>
                        {f.farm_name}
                      </option>
                    ))}
                  </Select>
                </FormField>
              )}

              <FormField label={t("farmer.panel.selectAnimal")} htmlFor="mh-animal">
                <Select id="mh-animal" name="animal" defaultValue={filters.animalCode}>
                  <option value="">{t("admin.filters.all")}</option>

                  {pickerOptions.animals.map((a) => (
                    <option key={a.animal_code} value={a.animal_code}>
                      {a.animal_name || a.animal_code}
                    </option>
                  ))}
                </Select>
              </FormField>

              <FormField label={t("admin.columns.from")} htmlFor="mh-from">
                <Input id="mh-from" name="from" type="date" defaultValue={filters.from} />
              </FormField>

              <FormField label={t("admin.columns.to")} htmlFor="mh-to">
                <Input id="mh-to" name="to" type="date" defaultValue={filters.to} />
              </FormField>

              <div className="flex items-end gap-2 sm:col-span-2 lg:col-span-5">
                <Button type="submit">{t("admin.filters.apply")}</Button>

                <a
                  href="/farmer/milk?tab=history"

                  className="rounded-xl border border-line bg-surface px-4 py-2 text-sm font-semibold text-muted hover:text-ink"
                >
                  {t("admin.filters.reset")}
                </a>
              </div>
            </form>
          </Card>

          {/* Mobile records */}

          <Card className="space-y-4">
            <h2 className="text-base font-bold text-ink">{t("farmer.panel.history")}</h2>

            {animalRecords.length === 0 && farmRecords.length === 0 ? (
              <EmptyState compact title={t("farmer.panel.milk.noRecords")} />
            ) : (
              <div className="grid gap-3 md:hidden">
                {milkRows.map((row) => {
                  const morningQty = recordedMilkLitres(row.morning);

                  const eveningQty = recordedMilkLitres(row.evening);

                  const otherQty = recordedMilkLitres(row.other);

                  const status =
                    row.morning?.entry_status ??
                    row.evening?.entry_status ??
                    row.other?.entry_status;

                  return (
                    <div
                      key={row.key}

                      className="rounded-xl border border-line bg-[#fafcfb] p-3.5 text-sm"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate font-bold text-ink">{row.label}</p>

                          <p className="text-xs text-muted">
                            {row.date ? formatBusinessDate(row.date, locale) : "—"}
                          </p>
                        </div>

                        {status && (
                          <Badge tone={farmerStatusTone(status)}>
                            {farmerEnumLabel(t, "milkStatus", status)}
                          </Badge>
                        )}
                      </div>

                      <div className="mt-3 grid grid-cols-3 gap-2 rounded-lg bg-surface p-2.5 text-center text-xs">
                        <div>
                          <p className="text-muted">
                            {t("farmer.panel.milk.morningShort")}
                          </p>

                          <p className="mt-0.5 font-bold text-ink">
                            {milkQuantityLabel(row.morning, locale)}
                          </p>
                        </div>

                        <div>
                          <p className="text-muted">
                            {t("farmer.panel.milk.eveningShort")}
                          </p>

                          <p className="mt-0.5 font-bold text-ink">
                            {milkQuantityLabel(row.evening, locale)}
                          </p>
                        </div>

                        <div>
                          <p className="text-muted">{t("dash.milk.total")}</p>

                          <p className="mt-0.5 font-bold text-[#008755]">
                            {morningQty == null && eveningQty == null && otherQty == null
                              ? "—"
                              : `${formatNumber((morningQty ?? 0) + (eveningQty ?? 0) + (otherQty ?? 0), locale, {
                                  maximumFractionDigits: 2,
                                })} L`}
                          </p>
                        </div>
                      </div>

                      <div className="mt-3 flex justify-end gap-1 border-t border-line pt-2">
                        {row.morning && (
                          <Button
                            type="button"

                            variant="ghost"

                            size="sm"

                            onClick={() => openEdit(row.morning!)}
                          >
                            <Pencil aria-hidden="true" />

                            {t("farmer.panel.milk.morningShort")}
                          </Button>
                        )}

                        {row.evening && (
                          <Button
                            type="button"

                            variant="ghost"

                            size="sm"

                            onClick={() => openEdit(row.evening!)}
                          >
                            <Pencil aria-hidden="true" />

                            {t("farmer.panel.milk.eveningShort")}
                          </Button>
                        )}

                        {row.other && (
                          <Button
                            type="button"

                            variant="ghost"

                            size="sm"

                            onClick={() => openEdit(row.other!)}
                          >
                            <Pencil aria-hidden="true" />

                            {t("farmer.panel.edit")}
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {milkRows.length > 0 && (
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full text-sm">
                  <thead className="border-b border-line text-left text-xs uppercase tracking-wide text-muted">
                    <tr>
                      <th scope="col" className="px-3 py-2 font-semibold">
                        {t("farmer.panel.date")}
                      </th>

                      <th scope="col" className="px-3 py-2 font-semibold">
                        {t("admin.columns.animal")}
                      </th>

                      <th scope="col" className="px-3 py-2 text-right font-semibold">
                        {t("farmer.panel.milk.morningShort")}
                      </th>

                      <th scope="col" className="px-3 py-2 text-right font-semibold">
                        {t("farmer.panel.milk.eveningShort")}
                      </th>

                      <th scope="col" className="px-3 py-2 text-right font-semibold">
                        {t("dash.milk.total")}
                      </th>

                      <th scope="col" className="px-3 py-2 text-right font-semibold">
                        {t("farmer.farms.actions")}
                      </th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-line">
                    {milkRows.map((row) => {
                      const morningQty = recordedMilkLitres(row.morning);

                      const eveningQty = recordedMilkLitres(row.evening);

                      const otherQty = recordedMilkLitres(row.other);

                      return (
                        <tr key={row.key} className="hover:bg-[#fafcfb]">
                          <td className="px-3 py-3 text-muted">
                            {row.date ? formatBusinessDate(row.date, locale) : "—"}
                          </td>

                          <td className="px-3 py-3 font-semibold text-ink">
                            {row.label}
                          </td>

                          <td className="px-3 py-3 text-right">
                            {milkQuantityLabel(row.morning, locale)}
                          </td>

                          <td className="px-3 py-3 text-right">
                            {milkQuantityLabel(row.evening, locale)}
                          </td>

                          <td className="px-3 py-3 text-right font-bold text-[#008755]">
                            {morningQty == null && eveningQty == null && otherQty == null
                              ? "—"
                              : `${formatNumber((morningQty ?? 0) + (eveningQty ?? 0) + (otherQty ?? 0), locale, {
                                  maximumFractionDigits: 2,
                                })} L`}
                          </td>

                          <td className="px-3 py-3">
                            <div className="flex justify-end gap-1">
                              {row.morning && (
                                <Button
                                  type="button"

                                  variant="ghost"

                                  size="sm"

                                  onClick={() => openEdit(row.morning!)}
                                >
                                  <Pencil aria-hidden="true" />

                                  {t("farmer.panel.milk.morningShort")}
                                </Button>
                              )}

                              {row.evening && (
                                <Button
                                  type="button"

                                  variant="ghost"

                                  size="sm"

                                  onClick={() => openEdit(row.evening!)}
                                >
                                  <Pencil aria-hidden="true" />

                                  {t("farmer.panel.milk.eveningShort")}
                                </Button>
                              )}

                              {row.other && (
                                <Button
                                  type="button"

                                  variant="ghost"

                                  size="sm"

                                  onClick={() => openEdit(row.other!)}
                                >
                                  <Pencil aria-hidden="true" />

                                  {t("farmer.panel.edit")}
                                </Button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>
      )}

      {/* EDIT MILK RECORD MODAL */}

      {editingRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-surface p-5 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-bold text-ink">{t("farmer.panel.edit")}</h3>

              <button
                type="button"

                onClick={() => setEditingRecord(null)}

                aria-label={t("common.close")}

                className="rounded-lg p-1 text-muted hover:bg-gray-100"
              >
                <X className="size-4" />
              </button>
            </div>

            {editState && !editState.success && (
              <div className="mb-3">
                <Alert tone="danger" title={editState.message} />
              </div>
            )}

            <form
              onSubmit={(event) => submitFarmerAction(event, editAction)}
              className="space-y-3"
            >
              <input
                type="hidden"

                name="production_date"

                value={editingRecord.record.production_date ?? todayIso}
              />

              <input
                type="hidden"

                name="session"

                value={editingRecord.record.session ?? "morning"}
              />

              <FormField label={t("farmer.panel.milk.status")} htmlFor="em-status">
                <Select
                  id="em-status"

                  name="entry_status"

                  value={editStatus}

                  onChange={(e) => setEditStatus(e.target.value)}
                >
                  {milkStatuses.map((status) => (
                    <option key={status} value={status}>
                      {farmerEnumLabel(t, "milkStatus", status)}
                    </option>
                  ))}
                </Select>
              </FormField>

              {editStatus === "recorded" && (
                <FormField label={t("admin.columns.quantity")} htmlFor="em-qty">
                  <Input
                    id="em-qty"

                    name="quantity_litres"

                    type="number"

                    min="0"

                    step="0.01"

                    defaultValue={editingRecord.record.quantity_litres ?? ""}

                    required
                  />
                </FormField>
              )}

              <FormField label={t("farmer.panel.notes")} htmlFor="em-notes">
                <Textarea
                  id="em-notes"

                  name="notes"

                  rows={2}

                  defaultValue={editingRecord.record.notes ?? ""}
                />
              </FormField>

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"

                  variant="secondary"

                  onClick={() => setEditingRecord(null)}
                >
                  {t("farmer.panel.cancel")}
                </Button>

                <Button type="submit" disabled={isEditing}>
                  {isEditing ? t("farmer.panel.saving") : t("farmer.panel.save")}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
