"use client";

import { Leaf, Pencil, Pill, Plus, StopCircle, Trash2, Wheat, X } from "lucide-react";
import Link from "next/link";
import { useActionState, useState, useTransition } from "react";

import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button, buttonStyles } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/ui/page-header";
import { Select } from "@/components/ui/select";
import { TabLinkStrip } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toast";
import { AdminPager } from "@/features/admin/admin-ui";
import {
  deleteFeedRecordAction,
  endFeedRecordAction,
  updateFeedRecordAction,
} from "@/features/admin/feed/actions";
import type {
  AdminFeedFilters,
  AdminFeedRecord,
  AdminFeedSupplementUsage,
  AdminMeasurementUnit,
} from "@/features/admin/feed/types";
import type { LivestockPickerOptions } from "@/features/admin/picker-data";
import type { AdminActionResult, AdminListResult } from "@/features/admin/types";
import {
  submitFarmerAction,
  useRefreshAfterSave,
} from "@/features/farmer/farmer-action-form";
import { farmerEnumLabel } from "@/features/farmer/labels";
import { useTranslation } from "@/hooks/use-translation";
import { formatBusinessDate, formatNumber } from "@/lib/i18n/format";

function buildFeedListHref(query: Record<string, string>, category: string): string {
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(query)) {
    if (k === "category" || k === "tab" || k === "page" || !v) continue;
    params.set(k, v);
  }
  if (category) {
    params.set("category", category);
  }
  const qs = params.toString();
  return qs ? `/farmer/feed/records?${qs}` : "/farmer/feed/records";
}

function buildFeedCreateHref(filters: AdminFeedFilters): string {
  const params = new URLSearchParams();
  if (filters.farmCode) params.set("farm", filters.farmCode);
  if (filters.animalCode) params.set("animal", filters.animalCode);
  if (
    filters.categoryGroup === "feed" ||
    filters.categoryGroup === "supplement" ||
    filters.categoryGroup === "forage"
  ) {
    params.set("category", filters.categoryGroup);
  }
  const qs = params.toString();
  return qs ? `/farmer/feed/create?${qs}` : "/farmer/feed/create";
}

export function FarmerFeedView({
  pickerOptions,
  recordsResult,
  healthSupplements = [],
  measurementUnits,
  filters,
  query,
}: {
  pickerOptions: LivestockPickerOptions;
  recordsResult: AdminListResult<AdminFeedRecord>;
  healthSupplements?: AdminFeedSupplementUsage[];
  measurementUnits: AdminMeasurementUnit[];
  filters: AdminFeedFilters;
  query: Record<string, string>;
}) {
  const { t, locale } = useTranslation();
  const isNe = locale === "ne";
  const toast = useToast();
  const refreshView = useRefreshAfterSave();

  const [editingRecord, setEditingRecord] = useState<AdminFeedRecord | null>(null);
  const [confirmAction, setConfirmAction] = useState<
    | { type: "end"; record: AdminFeedRecord }
    | { type: "delete"; record: AdminFeedRecord }
    | null
  >(null);
  const [isMutating, startTransition] = useTransition();
  const [todayIso] = useState(() => new Date().toISOString().slice(0, 10));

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

  const records = recordsResult.status === "ok" ? recordsResult.rows : [];
  const activeCategory = filters.categoryGroup || "all";

  const categoryTabs = [
    {
      id: "all",
      label: isNe ? "सबै अभिलेख" : "All Records",
      href: buildFeedListHref(query, ""),
    },
    {
      id: "feed",
      label: isNe ? "दाना" : "Feed",
      href: buildFeedListHref(query, "feed"),
      icon: <Wheat className="size-4" aria-hidden="true" />,
    },
    {
      id: "supplement",
      label: isNe ? "पूरक आहार" : "Supplements",
      href: buildFeedListHref(query, "supplement"),
      icon: <Pill className="size-4" aria-hidden="true" />,
    },
    {
      id: "forage",
      label: isNe ? "घाँस तथा चारा" : "Forage",
      href: buildFeedListHref(query, "forage"),
      icon: <Leaf className="size-4" aria-hidden="true" />,
    },
  ] as const;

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
    <div className="space-y-5">
      <PageHeader
        eyebrow={isNe ? "दाना व्यवस्थापन" : "Feed Management"}
        title={isNe ? "दाना अभिलेख" : "Feeding Records"}
        description={
          isNe
            ? "मैन्युअल र तालिकाबाट पुष्टि भएका वास्तविक दाना उपभोग अभिलेखहरू।"
            : "Centralized history of confirmed feeding records across Feed, Supplements, and Forage."
        }
        actions={
          <Link href={buildFeedCreateHref(filters)} className={buttonStyles({ size: "sm" })}>
            <Plus className="size-4" aria-hidden="true" />
            {isNe ? "दाना अभिलेख थप्नुहोस्" : "Add Feeding Record"}
          </Link>
        }
      />

      <div className="space-y-5">
        <Card className="space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {categoryTabs.map((ct) => (
              <Link
                key={ct.id}
                href={ct.href}
                className={buttonStyles({
                  size: "sm",
                  variant: activeCategory === ct.id ? "primary" : "secondary",
                })}
              >
                {ct.label}
              </Link>
            ))}
          </div>
          <form
            method="GET"
            action="/farmer/feed/records"
            className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
          >
            {filters.categoryGroup && (
              <input type="hidden" name="category" value={filters.categoryGroup} />
            )}
            <FormField label={t("admin.filters.search")} htmlFor="fh-q">
              <Input
                id="fh-q"
                name="q"
                defaultValue={filters.q}
                placeholder={t("farmer.panel.feed.product")}
              />
            </FormField>

            {pickerOptions.farms.length > 1 && (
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
            )}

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
              <Link
                href="/farmer/feed/records"
                className={buttonStyles({ variant: "secondary" })}
              >
                {t("admin.filters.reset")}
              </Link>
            </div>
          </form>
        </Card>

        {healthSupplements.length > 0 &&
          filters.categoryGroup !== "feed" &&
          filters.categoryGroup !== "forage" && (
            <Card className="space-y-3">
              <div>
                <h2 className="text-sm font-bold text-ink">
                  {isNe
                    ? "पशु स्वास्थ्यबाट दर्ता भएका सप्लिमेन्ट"
                    : "Supplements recorded in Animal Health"}
                </h2>
                <p className="text-xs text-muted">
                  {isNe
                    ? "यी एकै सप्लिमेन्ट प्रयोग अभिलेख हुन्। परिमाण दोहोरिएको छैन।"
                    : "These are the single supplement usage records. Quantities are not duplicated."}
                </p>
              </div>
              <div className="divide-y divide-line">
                {healthSupplements.map((supp) => (
                  <div
                    key={`health-supp-${supp.id}`}
                    className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-ink">
                        {isNe && supp.product?.product_name_ne
                          ? supp.product.product_name_ne
                          : supp.product_name ?? "Supplement"}
                      </p>
                      <p className="text-xs text-muted">
                        {supp.record_date ? formatBusinessDate(supp.record_date, locale) : "—"}
                        {" · "}
                        {supp.animal?.animal_name ||
                          supp.animal?.animal_code ||
                          t("farmer.panel.scope.wholeFarm")}
                        {supp.notes ? ` · ${supp.notes}` : ""}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge tone="info">{isNe ? "पशु स्वास्थ्य" : "Animal Health"}</Badge>
                      <span className="font-mono text-sm font-semibold text-ink">
                        {supp.quantity !== null
                          ? `${formatNumber(supp.quantity, locale)} ${supp.measurement_unit?.unit_symbol ?? ""}`
                          : "—"}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}

        {records.length === 0 && healthSupplements.length === 0 ? (
          <Card padded={false}>
            <EmptyState
              title={t("farmer.panel.feed.noRecords")}
              action={
                <Link href={buildFeedCreateHref(filters)} className={buttonStyles()}>
                  <Plus className="size-4" aria-hidden="true" />
                  {t("farmer.panel.addFeed")}
                </Link>
              }
            />
          </Card>
        ) : records.length > 0 ? (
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

                    <div className="grid grid-cols-2 gap-2 rounded-xl bg-canvas p-3 text-xs">
                      <div>
                        <p className="text-muted">{t("farmer.panel.feed.quantity")}</p>
                        <p className="mt-0.5 text-sm font-bold text-ink">
                          {formatNumber(rec.quantity, locale)}{" "}
                          {rec.measurement_unit?.unit_symbol ?? ""}
                        </p>
                      </div>
                      <div>
                        <p className="text-muted">{t("farmer.panel.feed.dailyPreview")}</p>
                        <p className="mt-0.5 text-sm font-bold text-brand-800">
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
                <thead className="border-b border-line bg-canvas text-left text-xs uppercase tracking-wide text-muted">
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
                      <tr key={rec.id} className="hover:bg-canvas/60">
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
        ) : null}
      </div>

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
