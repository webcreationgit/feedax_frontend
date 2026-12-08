"use client";

import { Pencil, Plus, StopCircle, Trash2, X } from "lucide-react";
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
import type { AdminAnimalGroup } from "@/features/admin/animals/types";
import {
  createFeedRecordAction,
  deleteFeedRecordAction,
  endFeedRecordAction,
  updateFeedRecordAction,
} from "@/features/admin/feed/actions";
import type {
  AdminFeedCategory,
  AdminFeedFilters,
  AdminFeedProduct,
  AdminFeedRecord,
  AdminMeasurementUnit,
} from "@/features/admin/feed/types";
import type { LivestockPickerOptions } from "@/features/admin/picker-data";
import type { DisplayRuntimeSettings } from "@/features/admin/settings/types";
import type { AdminActionResult, AdminListResult } from "@/features/admin/types";
import {
  submitFarmerAction,
  useRefreshAfterSave,
} from "@/features/farmer/farmer-action-form";
import {
  farmerEnumLabel,
  savePreferredFarmerFarm,
  usePreferredFarmerFarm,
} from "@/features/farmer/labels";
import { useTranslation } from "@/hooks/use-translation";
import { formatBusinessDate, formatNumber } from "@/lib/i18n/format";

type FeedTab = "add" | "history";
type FeedScope = "farm" | "animal" | "group";

export function FarmerFeedView({
  pickerOptions,
  farmGroupsMap,
  recordsResult,
  feedProducts,
  feedCategories,
  measurementUnits,
  filters,
  query,
  initialFarmCode,
  initialAnimalCode,
  initialTab,
  displaySettings,
}: {
  pickerOptions: LivestockPickerOptions;
  farmGroupsMap: Record<string, AdminAnimalGroup[]>;
  recordsResult: AdminListResult<AdminFeedRecord>;
  feedProducts: AdminFeedProduct[];
  feedCategories: AdminFeedCategory[];
  measurementUnits: AdminMeasurementUnit[];
  filters: AdminFeedFilters;
  query: Record<string, string>;
  initialFarmCode: string;
  initialAnimalCode: string;
  initialTab: string;
  displaySettings: DisplayRuntimeSettings | null;
}) {
  const { t, locale } = useTranslation();
  const toast = useToast();
  const refreshView = useRefreshAfterSave();

  const resolvedTab: FeedTab = initialTab === "add" ? "add" : "history";

  const [tab, setTab] = useState<FeedTab>(resolvedTab);
  const preferredFarm = usePreferredFarmerFarm();
  const [manualFarmCode, setManualFarmCode] = useState<string | null>(null);
  const formFarmCode =
    manualFarmCode ??
    (initialFarmCode || preferredFarm || pickerOptions.farms[0]?.farm_code || "");
  const setFormFarmCode = setManualFarmCode;
  const [scope, setScope] = useState<FeedScope>(initialAnimalCode ? "animal" : "farm");
  const [formAnimalCode, setFormAnimalCode] = useState<string>(initialAnimalCode);
  const [useCustomFeed, setUseCustomFeed] = useState<boolean>(feedProducts.length === 0);
  const [selectedProductId, setSelectedProductId] = useState<string>("");
  const [quantityInput, setQuantityInput] = useState<string>("");
  const [selectedUnitId, setSelectedUnitId] = useState<string>(() => {
    if (displaySettings?.feed_default_unit_id) {
      return String(displaySettings.feed_default_unit_id);
    }
    return measurementUnits[0] ? String(measurementUnits[0].id) : "";
  });
  const [quantityPeriod, setQuantityPeriod] = useState<"per_day" | "per_feeding">(
    displaySettings?.feed_default_period ?? "per_day",
  );
  const [feedsPerDay, setFeedsPerDay] = useState<string>(
    String(displaySettings?.feed_default_meals_per_day ?? 2),
  );

  const [editingRecord, setEditingRecord] = useState<AdminFeedRecord | null>(null);
  const [confirmAction, setConfirmAction] = useState<
    | { type: "end"; record: AdminFeedRecord }
    | { type: "delete"; record: AdminFeedRecord }
    | null
  >(null);
  const [isMutating, startTransition] = useTransition();

  const formRef = useRef<HTMLFormElement>(null);

  const [createState, createAction, isCreating] = useActionState(
    async (prev: AdminActionResult | null, fd: FormData) => {
      const res = await createFeedRecordAction(prev, fd);
      if (res.success) {
        toast.success(res.message);
        formRef.current?.reset();
        setQuantityInput("");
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
      if (!editingRecord || !editingRecord.farm_code) {
        return { success: false, message: "Feed record missing farm code." };
      }
      const res = await updateFeedRecordAction(
        editingRecord.farm_code,
        editingRecord.id,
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

  const allowCustomFeed = displaySettings?.feed_allow_custom_local ?? true;

  const farmAnimals = useMemo(() => {
    if (!formFarmCode) return pickerOptions.animals;
    return pickerOptions.animals.filter((a) => a.farm_code === formFarmCode);
  }, [formFarmCode, pickerOptions.animals]);

  const farmGroups = useMemo(() => {
    return formFarmCode ? (farmGroupsMap[formFarmCode] ?? []) : [];
  }, [formFarmCode, farmGroupsMap]);

  const selectedUnit = useMemo(() => {
    return measurementUnits.find((u) => String(u.id) === selectedUnitId) ?? null;
  }, [measurementUnits, selectedUnitId]);

  const dailyPreview = useMemo(() => {
    const q = Number.parseFloat(quantityInput);
    if (!Number.isFinite(q) || q <= 0) return null;
    const mult =
      quantityPeriod === "per_feeding"
        ? Math.max(1, Number.parseInt(feedsPerDay || "1", 10) || 1)
        : 1;
    return q * mult;
  }, [quantityInput, quantityPeriod, feedsPerDay]);

  const records = recordsResult.status === "ok" ? recordsResult.rows : [];
  const todayIso = new Date().toISOString().slice(0, 10);

  const handleFarmChange = (nextFarm: string) => {
    setFormFarmCode(nextFarm);
    savePreferredFarmerFarm(nextFarm);
    setFormAnimalCode("");
  };

  const handleProductChange = (productId: string) => {
    setSelectedProductId(productId);
    const matched = feedProducts.find((p) => String(p.id) === productId);
    if (matched?.standard_unit?.id) {
      setSelectedUnitId(String(matched.standard_unit.id));
    }
  };

  const cancelEntry = () => {
    formRef.current?.reset();
    setQuantityInput("");
    setTab("history");
  };

  const handleConfirmedAction = () => {
    const farmCode = confirmAction?.record.farm_code;
    if (!confirmAction || !farmCode) return;
    const { type, record } = confirmAction;

    startTransition(async () => {
      const res =
        type === "end"
          ? await endFeedRecordAction(farmCode, record.id)
          : await deleteFeedRecordAction(farmCode, record.id);
      if (res.success) {
        toast.success(res.message);
      } else {
        toast.error(res.message);
      }
      setConfirmAction(null);
      if (res.success) {
        refreshView();
      }
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("farmer.nav.feed")}
        description={t("farmer.panel.feed.subtitle")}
        actions={
          <Button type="button" onClick={() => setTab("add")}>
            <Plus className="size-4" aria-hidden="true" />
            {t("farmer.panel.addFeed")}
          </Button>
        }
      />

      <TabStrip
        ariaLabel={t("farmer.nav.feed")}
        items={
          [
            { id: "history", label: t("farmer.panel.history") },
            { id: "add", label: t("farmer.panel.addFeed") },
          ] as const
        }
        value={tab}
        onChange={setTab}
      />

      {/* TAB 2: ADD FEED RECORD */}
      {tab === "add" && (
        <Card className="mx-auto max-w-2xl">
          <div className="mb-5 space-y-1">
            <h2 className="text-lg font-bold text-ink">{t("farmer.panel.addFeed")}</h2>
            <p className="text-xs text-muted">{t("farmer.panel.feed.subtitle")}</p>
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
            <input type="hidden" name="feeding_scope" value={scope} />

            {/* Farm */}
            <FormField label={t("farmer.panel.selectFarm")} htmlFor="ff-farm" required>
              <Select
                id="ff-farm"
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

            {/* Feeding Scope */}
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-ink">
                {t("farmer.panel.feed.scope")}
              </p>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: "farm", label: t("farmer.panel.scope.wholeFarm") },
                    { id: "animal", label: t("farmer.panel.scope.singleAnimal") },
                    { id: "group", label: t("farmer.panel.scope.animalGroup") },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setScope(item.id)}
                    className={`rounded-xl border px-2.5 py-2.5 text-xs font-bold transition-colors sm:text-sm ${
                      scope === item.id
                        ? "border-brand-600 bg-[#f3fbf7] text-[#008755]"
                        : "border-line bg-surface text-muted hover:text-ink"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {scope === "animal" && (
              <FormField
                label={t("farmer.panel.selectAnimal")}
                htmlFor="ff-animal"
                required
              >
                <Select
                  id="ff-animal"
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

            {scope === "group" && (
              <FormField
                label={t("farmer.panel.scope.animalGroup")}
                htmlFor="ff-group"
                required
              >
                <Select id="ff-group" name="animal_group_id" required>
                  <option value="">{t("farmer.panel.scope.animalGroup")}</option>
                  {farmGroups.map((grp) => (
                    <option key={grp.id} value={grp.id}>
                      {grp.group_name} ({grp.members.filter((m) => m.is_active).length})
                    </option>
                  ))}
                </Select>
              </FormField>
            )}

            {/* Feed Product or Custom Feed Name */}
            <div className="space-y-3 rounded-xl border border-line bg-[#fafcfb] p-3.5">
              {!useCustomFeed && feedProducts.length > 0 ? (
                <FormField
                  label={t("farmer.panel.feed.product")}
                  htmlFor="ff-prod"
                  required
                >
                  <Select
                    id="ff-prod"
                    name="feed_product_id"
                    value={selectedProductId}
                    onChange={(e) => handleProductChange(e.target.value)}
                    required
                  >
                    <option value="">{t("farmer.panel.feed.product")}</option>
                    {feedProducts.map((p) => (
                      <option key={p.id} value={p.id}>
                        {locale === "ne" && p.product_name_ne
                          ? p.product_name_ne
                          : p.product_name}
                        {p.brand?.brand_name ? ` (${p.brand.brand_name})` : ""}
                      </option>
                    ))}
                  </Select>
                </FormField>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  <FormField
                    label={t("farmer.panel.feed.customName")}
                    htmlFor="ff-custom"
                    required
                  >
                    <Input
                      id="ff-custom"
                      name="feed_name"
                      type="text"
                      placeholder={t("farmer.panel.feed.customPlaceholder")}
                      required
                    />
                  </FormField>
                  {feedCategories.length > 0 && (
                    <FormField label={t("admin.columns.category")} htmlFor="ff-cat">
                      <Select id="ff-cat" name="category_id">
                        <option value="">{t("admin.filters.all")}</option>
                        {feedCategories.map((cat) => (
                          <option key={cat.id} value={cat.id}>
                            {locale === "ne" ? cat.name_ne : cat.name_en}
                          </option>
                        ))}
                      </Select>
                    </FormField>
                  )}
                </div>
              )}

              {allowCustomFeed && feedProducts.length > 0 && (
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#008755]">
                  <input
                    type="checkbox"
                    checked={useCustomFeed}
                    onChange={(e) => {
                      setUseCustomFeed(e.target.checked);
                      if (e.target.checked) setSelectedProductId("");
                    }}
                    className="size-4 accent-brand-600"
                  />
                  {t("farmer.panel.feed.useCustom")}
                </label>
              )}
            </div>

            {/* Quantity, Unit & Period */}
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                label={t("farmer.panel.feed.quantity")}
                htmlFor="ff-qty"
                required
              >
                <Input
                  id="ff-qty"
                  name="quantity"
                  type="number"
                  min="0.01"
                  step="0.01"
                  placeholder="2.5"
                  value={quantityInput}
                  onChange={(e) => setQuantityInput(e.target.value)}
                  required
                />
              </FormField>

              <FormField label={t("farmer.panel.feed.unit")} htmlFor="ff-unit" required>
                <Select
                  id="ff-unit"
                  name="measurement_unit_id"
                  value={selectedUnitId}
                  onChange={(e) => setSelectedUnitId(e.target.value)}
                  required
                >
                  <option value="">{t("farmer.panel.feed.unit")}</option>
                  {measurementUnits.map((unit) => (
                    <option key={unit.id} value={unit.id}>
                      {locale === "ne" ? unit.unit_name_ne : unit.unit_name_en} (
                      {unit.unit_symbol})
                    </option>
                  ))}
                </Select>
              </FormField>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                label={t("farmer.panel.feed.period")}
                htmlFor="ff-period"
                required
              >
                <Select
                  id="ff-period"
                  name="quantity_period"
                  value={quantityPeriod}
                  onChange={(e) =>
                    setQuantityPeriod(e.target.value as "per_day" | "per_feeding")
                  }
                >
                  <option value="per_day">{t("farmer.panel.feed.period.per_day")}</option>
                  <option value="per_feeding">
                    {t("farmer.panel.feed.period.per_feeding")}
                  </option>
                </Select>
              </FormField>

              {quantityPeriod === "per_feeding" && (
                <FormField
                  label={t("farmer.panel.feed.feedsPerDay")}
                  htmlFor="ff-fpd"
                  required
                >
                  <Input
                    id="ff-fpd"
                    name="feeds_per_day"
                    type="number"
                    min="1"
                    max="10"
                    value={feedsPerDay}
                    onChange={(e) => setFeedsPerDay(e.target.value)}
                    required
                  />
                </FormField>
              )}
            </div>

            {dailyPreview !== null && (
              <div className="flex items-center justify-between rounded-xl border border-[#cce9d8] bg-[#f4fbf7] px-4 py-3">
                <span className="text-sm font-semibold text-[#008755]">
                  {t("farmer.panel.feed.dailyPreview")}
                </span>
                <span className="text-lg font-extrabold text-[#008755]">
                  {formatNumber(dailyPreview, locale, { maximumFractionDigits: 2 })}{" "}
                  {selectedUnit?.unit_symbol ?? ""} / {t("dash.farm.perDay")}
                </span>
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                label={t("farmer.panel.feed.startDate")}
                htmlFor="ff-start"
                required
              >
                <Input
                  id="ff-start"
                  name="start_date"
                  type="date"
                  defaultValue={todayIso}
                  required
                />
              </FormField>

              <FormField label={t("farmer.panel.feed.endDate")} htmlFor="ff-end">
                <Input id="ff-end" name="end_date" type="date" />
              </FormField>
            </div>

            <FormField label={t("farmer.panel.notes")} htmlFor="ff-notes">
              <Textarea id="ff-notes" name="notes" rows={2} />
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

      {/* TAB 3: FEED HISTORY */}
      {tab === "history" && (
        <div className="space-y-5">
          <Card>
            <form
              method="GET"
              action="/farmer/feed"
              className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
            >
              <input type="hidden" name="tab" value="history" />
              <FormField label={t("admin.filters.search")} htmlFor="fh-q">
                <Input
                  id="fh-q"
                  name="q"
                  defaultValue={filters.q}
                  placeholder={t("farmer.panel.feed.product")}
                />
              </FormField>

              <FormField label={t("farmer.panel.selectFarm")} htmlFor="fh-farm">
                <Select id="fh-farm" name="farm" defaultValue={filters.farmCode ?? ""}>
                  <option value="">{t("farmer.panel.allFarms")}</option>
                  {pickerOptions.farms.map((f) => (
                    <option key={f.farm_code} value={f.farm_code}>
                      {f.farm_name}
                    </option>
                  ))}
                </Select>
              </FormField>

              <FormField label={t("farmer.panel.selectAnimal")} htmlFor="fh-animal">
                <Select
                  id="fh-animal"
                  name="animal"
                  defaultValue={filters.animalCode ?? ""}
                >
                  <option value="">{t("admin.filters.all")}</option>
                  {pickerOptions.animals.map((a) => (
                    <option key={a.animal_code} value={a.animal_code}>
                      {a.animal_name || a.animal_code}
                    </option>
                  ))}
                </Select>
              </FormField>

              <div className="flex items-end gap-2">
                <Button type="submit">{t("admin.filters.apply")}</Button>
                <a
                  href="/farmer/feed?tab=history"
                  className="rounded-xl border border-line bg-surface px-4 py-2 text-sm font-semibold text-muted hover:text-ink"
                >
                  {t("admin.filters.reset")}
                </a>
              </div>
            </form>
          </Card>

          {records.length === 0 ? (
            <Card padded={false}>
              <EmptyState title={t("farmer.panel.feed.noRecords")} />
            </Card>
          ) : (
            <div className="space-y-4">
              <div className="grid gap-4 md:hidden">
                {records.map((rec) => {
                  const targetLabel =
                    rec.animal?.animal_name ||
                    rec.animal?.animal_code ||
                    rec.animal_group?.group_name ||
                    t("farmer.panel.scope.wholeFarm");

                  return (
                    <Card key={rec.id} className="flex flex-col justify-between gap-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="truncate text-base font-bold text-ink">
                            {rec.feed_name_snapshot}
                          </h3>
                          <p className="mt-0.5 text-xs text-muted">
                            {rec.farm_name || rec.farm_code} · {targetLabel}
                          </p>
                        </div>
                        <Badge tone={rec.end_date ? "neutral" : "success"}>
                          {farmerEnumLabel(t, "feedingScope", rec.feeding_scope)}
                        </Badge>
                      </div>

                      <div className="grid grid-cols-2 gap-2 rounded-xl bg-[#f8faf9] p-3 text-xs">
                        <div>
                          <p className="text-muted">{t("farmer.panel.feed.quantity")}</p>
                          <p className="mt-0.5 text-sm font-bold text-ink">
                            {formatNumber(rec.quantity, locale)}{" "}
                            {rec.measurement_unit?.unit_symbol ?? ""}
                          </p>
                        </div>
                        <div>
                          <p className="text-muted">
                            {t("farmer.panel.feed.dailyPreview")}
                          </p>
                          <p className="mt-0.5 text-sm font-bold text-[#008755]">
                            {rec.quantity_per_day_base !== null
                              ? `${formatNumber(rec.quantity_per_day_base, locale, {
                                  maximumFractionDigits: 2,
                                })} ${rec.base_unit ?? ""}`
                              : "—"}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3 text-xs">
                        <span className="text-muted">
                          {rec.start_date
                            ? formatBusinessDate(rec.start_date, locale)
                            : "—"}
                          {rec.end_date
                            ? ` → ${formatBusinessDate(rec.end_date, locale)}`
                            : ""}
                        </span>

                        <div className="flex flex-wrap gap-1.5">
                          <button
                            type="button"
                            onClick={() => setEditingRecord(rec)}
                            className="inline-flex items-center gap-1 rounded-lg border border-line bg-surface px-2.5 py-1 font-semibold text-ink hover:bg-canvas"
                          >
                            <Pencil className="size-3" aria-hidden="true" />
                            {t("farmer.panel.edit")}
                          </button>
                          {!rec.end_date && (
                            <button
                              type="button"
                              onClick={() =>
                                setConfirmAction({ type: "end", record: rec })
                              }
                              className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 font-semibold text-amber-800 hover:bg-amber-100"
                            >
                              <StopCircle className="size-3" aria-hidden="true" />
                              {t("farmer.panel.endSchedule")}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmAction({ type: "delete", record: rec })
                            }
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 font-semibold text-rose-700 hover:bg-rose-100"
                          >
                            <Trash2 className="size-3" aria-hidden="true" />
                            {t("farmer.panel.delete")}
                          </button>
                        </div>
                      </div>
                    </Card>
                  );
                })}
              </div>

              <Card padded={false} className="hidden overflow-x-auto md:block">
                <table className="w-full text-sm">
                  <thead className="border-b border-line bg-[#f8faf9] text-left text-xs uppercase tracking-wide text-muted">
                    <tr>
                      <th scope="col" className="px-4 py-3 font-semibold">
                        {t("farmer.panel.feed.startDate")}
                      </th>
                      <th scope="col" className="px-4 py-3 font-semibold">
                        {t("farmer.panel.feed.product")}
                      </th>
                      <th scope="col" className="px-4 py-3 font-semibold">
                        {t("farmer.panel.selectAnimal")}
                      </th>
                      <th scope="col" className="px-4 py-3 font-semibold">
                        {t("admin.columns.farm")}
                      </th>
                      <th scope="col" className="px-4 py-3 text-right font-semibold">
                        {t("farmer.panel.feed.quantity")}
                      </th>
                      <th scope="col" className="px-4 py-3 text-right font-semibold">
                        {t("farmer.farms.actions")}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {records.map((rec) => {
                      const target =
                        rec.animal?.animal_name ||
                        rec.animal?.animal_code ||
                        rec.animal_group?.group_name ||
                        t("farmer.panel.scope.wholeFarm");
                      return (
                        <tr key={rec.id} className="hover:bg-[#fafcfb]">
                          <td className="px-4 py-3 text-muted">
                            {rec.start_date
                              ? formatBusinessDate(rec.start_date, locale)
                              : "—"}
                          </td>
                          <td className="px-4 py-3 font-semibold text-ink">
                            {rec.feed_name_snapshot}
                          </td>
                          <td className="px-4 py-3">{target}</td>
                          <td className="px-4 py-3">
                            {rec.farm_name || rec.farm_code || "—"}
                          </td>
                          <td className="px-4 py-3 text-right">
                            {formatNumber(rec.quantity, locale)}{" "}
                            {rec.measurement_unit?.unit_symbol ?? ""}
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex justify-end gap-1">
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => setEditingRecord(rec)}
                              >
                                <Pencil aria-hidden="true" />
                                {t("farmer.panel.edit")}
                              </Button>
                              {!rec.end_date && (
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  onClick={() =>
                                    setConfirmAction({ type: "end", record: rec })
                                  }
                                >
                                  <StopCircle aria-hidden="true" />
                                  {t("farmer.panel.endSchedule")}
                                </Button>
                              )}
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() =>
                                  setConfirmAction({ type: "delete", record: rec })
                                }
                              >
                                <Trash2 aria-hidden="true" />
                                {t("farmer.panel.delete")}
                              </Button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </Card>

              {recordsResult.status === "ok" && (
                <AdminPager
                  basePath="/farmer/feed"
                  query={query}
                  page={recordsResult.page}
                  lastPage={recordsResult.lastPage}
                  total={recordsResult.total}
                />
              )}
            </div>
          )}
        </div>
      )}

      {/* EDIT FEED MODAL */}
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
              {editingRecord.product?.id ? (
                <input
                  type="hidden"
                  name="feed_product_id"
                  value={editingRecord.product.id}
                />
              ) : (
                <FormField label={t("farmer.panel.feed.customName")} htmlFor="ef-name">
                  <Input
                    id="ef-name"
                    name="feed_name"
                    defaultValue={editingRecord.feed_name_snapshot}
                    required
                  />
                </FormField>
              )}

              <div className="grid grid-cols-2 gap-3">
                <FormField label={t("farmer.panel.feed.quantity")} htmlFor="ef-qty">
                  <Input
                    id="ef-qty"
                    name="quantity"
                    type="number"
                    step="0.01"
                    min="0.01"
                    defaultValue={editingRecord.quantity}
                    required
                  />
                </FormField>

                <FormField label={t("farmer.panel.feed.unit")} htmlFor="ef-unit">
                  <Select
                    id="ef-unit"
                    name="measurement_unit_id"
                    defaultValue={editingRecord.measurement_unit?.id ?? ""}
                    required
                  >
                    {measurementUnits.map((unit) => (
                      <option key={unit.id} value={unit.id}>
                        {unit.unit_symbol}
                      </option>
                    ))}
                  </Select>
                </FormField>
              </div>

              <input
                type="hidden"
                name="quantity_period"
                value={editingRecord.quantity_period ?? "per_day"}
              />
              {editingRecord.feeds_per_day && (
                <input
                  type="hidden"
                  name="feeds_per_day"
                  value={editingRecord.feeds_per_day}
                />
              )}

              <div className="grid grid-cols-2 gap-3">
                <FormField label={t("farmer.panel.feed.startDate")} htmlFor="ef-start">
                  <Input
                    id="ef-start"
                    name="start_date"
                    type="date"
                    defaultValue={editingRecord.start_date ?? todayIso}
                    required
                  />
                </FormField>
                <FormField label={t("farmer.panel.feed.endDate")} htmlFor="ef-end">
                  <Input
                    id="ef-end"
                    name="end_date"
                    type="date"
                    defaultValue={editingRecord.end_date ?? ""}
                  />
                </FormField>
              </div>

              <FormField label={t("farmer.panel.notes")} htmlFor="ef-notes">
                <Textarea
                  id="ef-notes"
                  name="notes"
                  rows={2}
                  defaultValue={editingRecord.notes ?? ""}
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

      {/* CONFIRMATION DIALOG FOR END / DELETE */}
      {confirmAction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-surface p-5 shadow-xl">
            <h3 className="text-base font-bold text-ink">
              {confirmAction.record.feed_name_snapshot}
            </h3>
            <p className="mt-2 text-sm text-muted">
              {confirmAction.type === "end"
                ? t("farmer.panel.confirmEnd")
                : t("farmer.panel.confirmDelete")}
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <Button
                type="button"
                variant="secondary"
                disabled={isMutating}
                onClick={() => setConfirmAction(null)}
              >
                {t("farmer.panel.cancel")}
              </Button>
              <Button
                type="button"
                variant={confirmAction.type === "delete" ? "danger" : "primary"}
                disabled={isMutating}
                onClick={handleConfirmedAction}
              >
                {isMutating
                  ? t("farmer.panel.saving")
                  : confirmAction.type === "end"
                    ? t("farmer.panel.endSchedule")
                    : t("farmer.panel.delete")}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
