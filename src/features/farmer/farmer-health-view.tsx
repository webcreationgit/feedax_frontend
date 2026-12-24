"use client";

import { Pencil, Plus, Syringe, Trash2, X } from "lucide-react";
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
import { TabStrip } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/toast";
import { AdminPager } from "@/features/admin/admin-ui";
import {
  deleteHealthRecordAction,
  deleteVaccinationAction,
  updateHealthRecordAction,
  updateVaccinationAction,
} from "@/features/admin/animals/actions";
import type { LivestockPickerOptions } from "@/features/admin/picker-data";
import type { AdminActionResult, AdminListResult } from "@/features/admin/types";
import type {
  FarmerHealthFilters,
  FarmerHealthOverview,
  FarmerHealthRecord,
  FarmerOverviewResult,
  FarmerDeworming,
  FarmerVaccination,
} from "@/features/farmer/clinical";
import {
  submitFarmerAction,
  useRefreshAfterSave,
} from "@/features/farmer/farmer-action-form";
import { farmerEnumLabel, farmerStatusTone } from "@/features/farmer/labels";
import { useTranslation } from "@/hooks/use-translation";
import { formatBusinessDate, formatNumber } from "@/lib/i18n/format";

type HealthTab = "history" | "vaccines" | "deworming";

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

function buildHealthCreateHref(
  filters: FarmerHealthFilters,
  type?: "vaccination" | "supplement",
): string {
  const params = new URLSearchParams();
  if (type) params.set("type", type);
  if (filters.farmCode) params.set("farm", filters.farmCode);
  if (filters.animalCode) params.set("animal", filters.animalCode);
  const qs = params.toString();
  return qs ? `/farmer/health/create?${qs}` : "/farmer/health/create";
}

export function FarmerHealthView({
  pickerOptions,
  result,
  vaccinationsResult,
  dewormingsResult,
  filters,
  query,
  initialTab,
  hideTabs = false,
}: {
  pickerOptions: LivestockPickerOptions;
  result: FarmerOverviewResult<FarmerHealthOverview>;
  vaccinationsResult: AdminListResult<FarmerVaccination>;
  dewormingsResult: AdminListResult<FarmerDeworming>;
  filters: FarmerHealthFilters;
  query: Record<string, string>;
  initialTab: string;
  hideTabs?: boolean;
}) {
  const { t, locale } = useTranslation();
  const toast = useToast();
  const refreshView = useRefreshAfterSave();

  const resolvedTab: HealthTab =
    initialTab === "vaccines" || initialTab === "vaccinations"
      ? "vaccines"
      : initialTab === "deworming"
        ? "deworming"
        : "history";

  const [tab, setTab] = useState<HealthTab>(resolvedTab);
  const todayIso = new Date().toISOString().slice(0, 10);

  const [editingHealth, setEditingHealth] = useState<FarmerHealthRecord | null>(
    null,
  );
  const [editingVaccine, setEditingVaccine] =
    useState<FarmerVaccination | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<
    | { type: "health"; id: number; animalCode: string; label: string }
    | { type: "vaccine"; id: number; animalCode: string; label: string }
    | null
  >(null);
  const [isDeleting, startDeleteTransition] = useTransition();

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

  const [editVaccineState, editVaccineAction, isUpdatingVaccine] =
    useActionState(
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

  const selectTab = (next: HealthTab) => {
    setTab(next);
    window.history.replaceState(
      null,
      "",
      next === "vaccines"
        ? "/farmer/health?tab=vaccines"
        : next === "deworming"
          ? "/farmer/health?tab=deworming"
          : "/farmer/health",
    );
  };

  const overview = result.status === "ok" ? result.data : null;
  const dueVaccinations = overview?.due_vaccinations ?? [];
  const records = overview?.records ?? [];
  const vaccinationsList =
    vaccinationsResult.status === "ok"
      ? vaccinationsResult.rows
      : dueVaccinations;

  return (
    <div className="space-y-6">
      <PageHeader
        title={
          tab === "vaccines"
            ? locale === "ne"
              ? "खोप"
              : "Vaccination"
            : tab === "deworming"
              ? locale === "ne"
                ? "जुकाको औषधि"
                : "Deworming"
              : t("farmer.health.title")
        }
        description={t("farmer.health.description")}
        actions={
          <div className="flex flex-wrap gap-2">
            <Link
              href={buildHealthCreateHref(filters)}
              className={buttonStyles()}
            >
              <Plus className="size-4" aria-hidden="true" />
              {t("farmer.panel.addHealth")}
            </Link>
            <Link
              href={buildHealthCreateHref(filters, "vaccination")}
              className={buttonStyles({ variant: "secondary" })}
            >
              <Syringe className="size-4" aria-hidden="true" />
              {t("farmer.panel.addVaccination")}
            </Link>
          </div>
        }
      />

      {!hideTabs && (
      <TabStrip
        ariaLabel={t("farmer.health.title")}
        items={
          [
            { id: "history", label: t("farmer.panel.history") },
            { id: "vaccines", label: t("admin.animal.tab.vaccinations") },
            { id: "deworming", label: locale === "ne" ? "जुकाको औषधि" : "Deworming" },
          ] as const
        }
        value={tab}
        onChange={selectTab}
      />
      )}

      {/* TAB 2: VACCINATIONS LIST */}
      {tab === "vaccines" && (
        <div className="space-y-4">
          {vaccinationsList.length === 0 ? (
            <Card padded={false}>
              <EmptyState
                title={t("farmer.health.dueEmpty")}
                action={
                  <Link
                    href={buildHealthCreateHref(filters, "vaccination")}
                    className={buttonStyles()}
                  >
                    <Syringe className="size-4" aria-hidden="true" />
                    {t("farmer.panel.addVaccination")}
                  </Link>
                }
              />
            </Card>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {vaccinationsList.map((vac) => {
                const animalCode = vac.animal_code ?? "";
                return (
                  <Card
                    key={vac.id}
                    className="flex flex-col justify-between gap-3"
                  >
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
                                ? formatBusinessDate(
                                    vac.vaccination_date,
                                    locale,
                                  )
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

      {tab === "deworming" && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <Link
              href={(() => {
                const href = buildHealthCreateHref(filters);
                return href.includes("?") ? `${href}&type=deworming` : `${href}?type=deworming`;
              })()}
              className={buttonStyles()}
            >
              <Plus className="size-4" />
              {locale === "ne" ? "जुकाको औषधि थप्नुहोस्" : "Add Deworming"}
            </Link>
          </div>
          {(dewormingsResult.status === "ok" ? dewormingsResult.rows : []).length === 0 ? (
            <Card padded={false}>
              <EmptyState
                title={locale === "ne" ? "जुकाको औषधि अभिलेख छैन।" : "No deworming records yet."}
              />
            </Card>
          ) : (
            <div className="grid gap-3">
              {(dewormingsResult.status === "ok" ? dewormingsResult.rows : []).map((row) => (
                <Card key={row.id} className="space-y-1 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-bold text-ink">{row.product_name}</p>
                      <p className="text-xs text-muted">
                        {row.animal_name || row.animal_code || "—"}
                        {row.administered_on
                          ? ` · ${formatBusinessDate(row.administered_on, locale)}`
                          : ""}
                      </p>
                    </div>
                    {row.deworming_status && (
                      <Badge tone={farmerStatusTone(row.deworming_status)}>
                        {row.deworming_status}
                      </Badge>
                    )}
                  </div>
                  {row.next_due_date && (
                    <p className="text-xs text-muted">
                      {locale === "ne" ? "अर्को मिति" : "Next due"}:{" "}
                      {formatBusinessDate(row.next_due_date, locale)}
                    </p>
                  )}
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 1: HEALTH HISTORY */}
      {tab === "history" && (
        <div className="space-y-4">
          <Card>
            <form
              method="GET"
              action="/farmer/health"
              className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
            >
              {pickerOptions.farms.length > 1 && (
                <FormField label={t("farmer.panel.selectFarm")} htmlFor="hh-farm">
                  <Select
                    id="hh-farm"
                    name="farm"
                    defaultValue={filters.farmCode ?? ""}
                  >
                    <option value="">{t("farmer.panel.allFarms")}</option>
                    {pickerOptions.farms.map((f) => (
                      <option key={f.farm_code} value={f.farm_code}>
                        {f.farm_name}
                      </option>
                    ))}
                  </Select>
                </FormField>
              )}

              <FormField
                label={t("farmer.panel.selectAnimal")}
                htmlFor="hh-animal"
              >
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
                <Link
                  href="/farmer/health"
                  className={buttonStyles({ variant: "secondary" })}
                >
                  {t("admin.filters.reset")}
                </Link>
              </div>
            </form>
          </Card>

          {records.length === 0 ? (
            <Card padded={false}>
              <EmptyState
                title={t("farmer.health.empty")}
                action={
                  <Link
                    href={buildHealthCreateHref(filters)}
                    className={buttonStyles()}
                  >
                    <Plus className="size-4" aria-hidden="true" />
                    {t("farmer.panel.addHealth")}
                  </Link>
                }
              />
            </Card>
          ) : (
            <>
              <div className="grid gap-4 md:hidden">
                {records.map((rec) => {
                  const code = rec.animal_code ?? "";
                  return (
                    <Card
                      key={rec.id}
                      className="flex flex-col justify-between gap-3"
                    >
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
                              : farmerEnumLabel(
                                  t,
                                  "healthCategory",
                                  rec.health_category,
                                )}
                          </p>
                        </div>
                        {rec.health_status && (
                          <Badge tone={farmerStatusTone(rec.health_status)}>
                            {farmerEnumLabel(
                              t,
                              "healthStatus",
                              rec.health_status,
                            )}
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
                      <th
                        scope="col"
                        className="px-4 py-3 text-right font-semibold"
                      >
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
                                <Badge tone="info">
                                  {locale === "ne"
                                    ? "सप्लिमेन्ट"
                                    : "Supplement"}
                                </Badge>{" "}
                                {rec.feed_product?.product_name ??
                                  rec.medicine_name ??
                                  "Supplement"}
                                {rec.quantity != null
                                  ? ` · ${formatNumber(rec.quantity, locale)} ${rec.measurement_unit?.unit_symbol ?? ""}`
                                  : ""}
                              </span>
                            ) : (
                              rec.diagnosis ||
                              farmerEnumLabel(
                                t,
                                "healthCategory",
                                rec.health_category,
                              )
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
                              ? formatBusinessDate(
                                  rec.next_checkup_date,
                                  locale,
                                )
                              : "—"}
                          </td>
                          <td className="px-4 py-3">
                            {rec.health_status ? (
                              <Badge tone={farmerStatusTone(rec.health_status)}>
                                {farmerEnumLabel(
                                  t,
                                  "healthStatus",
                                  rec.health_status,
                                )}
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
                                      label:
                                        rec.diagnosis ||
                                        rec.animal_name ||
                                        code,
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
              <h3 className="text-base font-bold text-ink">
                {t("farmer.panel.edit")}
              </h3>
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
                  defaultValue={
                    editingHealth.health_status ?? "under_treatment"
                  }
                >
                  {healthStatuses.map((s) => (
                    <option key={s} value={s}>
                      {farmerEnumLabel(t, "healthStatus", s)}
                    </option>
                  ))}
                </Select>
              </FormField>
              <FormField
                label={t("farmer.health.treatment")}
                htmlFor="eh-treat"
              >
                <Input
                  id="eh-treat"
                  name="treatment"
                  defaultValue={editingHealth.treatment ?? ""}
                />
              </FormField>
              <FormField
                label={t("farmer.panel.health.nextCheckup")}
                htmlFor="eh-next"
              >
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
                  {isUpdatingHealth
                    ? t("farmer.panel.saving")
                    : t("farmer.panel.save")}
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
              <h3 className="text-base font-bold text-ink">
                {t("farmer.panel.edit")}
              </h3>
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
              <FormField
                label={t("farmer.panel.health.vaccineName")}
                htmlFor="ev-name"
              >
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
              <FormField
                label={t("farmer.panel.health.nextDue")}
                htmlFor="ev-next"
              >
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
                  {isUpdatingVaccine
                    ? t("farmer.panel.saving")
                    : t("farmer.panel.save")}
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
            <h3 className="text-base font-bold text-ink">
              {confirmDelete.label}
            </h3>
            <p className="mt-2 text-sm text-muted">
              {t("farmer.panel.confirmDelete")}
            </p>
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
                {isDeleting
                  ? t("farmer.panel.saving")
                  : t("farmer.panel.delete")}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
