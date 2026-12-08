"use client";

import { Download, Pencil, Plus } from "lucide-react";
import Link from "next/link";
import { useActionState, useState } from "react";

import { FarmerFarmAnimalPicker } from "@/components/common/farmer-farm-animal-picker";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { DataTableColumn } from "@/components/ui/data-table";
import { DataTable } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { useToast } from "@/components/ui/toast";
import { InfoHint, ShortTerm, Tooltip } from "@/components/ui/tooltip";
import {
  AdminFilterField,
  AdminPager,
  adminSelectClassName,
  useSoftFilterNavigation,
} from "@/features/admin/admin-ui";
import type { LivestockPickerOptions } from "@/features/admin/picker-data";
import {
  RestronpSnCell,
  RestronpStatusPill,
  statusToneForValue,
} from "@/features/admin/restronp-ui";
import type { DisplayRuntimeSettings } from "@/features/admin/settings/types";
import type { AdminActionResult, AdminListResult } from "@/features/admin/types";
import { useTranslation } from "@/hooks/use-translation";
import { formatBusinessDate, formatNumber } from "@/lib/i18n/format";
import { cn } from "@/utils/cn";

import { recordDailyMilkAction, updateMilkRecordAction } from "./actions";
import type {
  AdminAnimalMilkRecord,
  AdminFarmMilkRecord,
  AdminMilkFilters,
  DailyConsolidatedMilkRow,
  MilkAnimalComparisonRow,
  MilkBucketRow,
  MilkOverviewData,
  MilkSessionRow,
} from "./types";

const granularities = ["daily", "weekly", "15_day", "monthly"] as const;
const recordingStatuses = [
  "recorded",
  "zero",
  "not_milked",
  "dry",
  "sick",
] as const;

type MilkTab = "dashboard" | "records" | "add" | "history" | "reports";

export function MilkManagementView({
  pickerOptions,
  milkOverview = null,
  selectedFarmerCode = "",
  selectedFarmCode = "",
  initialTab = "",
  granularity = "daily",
  filters = { from: "", to: "", session: "", status: "", animalCode: "" },
  recordsResult = null,
  animalRecordsResult = null,
  summary = null,
  sessionRows = [],
  animalComparison = [],
  basePath = "/admin/milk",
  displaySettings = null,
  canWrite = true,
}: {
  pickerOptions: LivestockPickerOptions;
  milkOverview?: MilkOverviewData | null;
  selectedFarmerCode?: string;
  selectedFarmCode?: string;
  initialTab?: string;
  granularity?: string;
  filters?: AdminMilkFilters;
  recordsResult?: AdminListResult<AdminFarmMilkRecord> | null;
  animalRecordsResult?: AdminListResult<AdminAnimalMilkRecord> | null;
  summary?: Record<string, unknown> | null;
  sessionRows?: MilkSessionRow[];
  animalComparison?: MilkAnimalComparisonRow[];
  basePath?: string;
  displaySettings?: DisplayRuntimeSettings | null;
  /** Recording and correcting milk is a write; false keeps the view read-only. */
  canWrite?: boolean;
}) {
  const { t, locale } = useTranslation();
  const toast = useToast();
  const { isPending, handleSubmit } = useSoftFilterNavigation(basePath);

  const milkUnitLabel = displaySettings?.milk_default_unit_label ?? "Litre";
  const enableOtherSession = displaySettings?.milk_enable_other_session ?? true;
  const fatSnfMode = displaySettings?.milk_fat_snf_mode ?? "optional";

  const hasFilter = Boolean(
    selectedFarmerCode ||
      selectedFarmCode ||
      filters.from ||
      filters.to ||
      filters.status ||
      filters.animalCode,
  );
  const resolvedTab: MilkTab =
    initialTab === "reports"
      ? "reports"
      : initialTab === "history" || granularity !== "daily"
        ? "history"
        : initialTab === "add" && canWrite
          ? "add"
          : initialTab === "records" || hasFilter
            ? "records"
            : "dashboard";

  const [tab, setTab] = useState<MilkTab>(resolvedTab);
  const [recordsScopeTab, setRecordsScopeTab] = useState<
    "daily_animal" | "farm_sessions" | "animal_sessions"
  >("daily_animal");
  const [recordingScope, setRecordingScope] = useState<"animal" | "farm">("animal");
  const [entryStatus, setEntryStatus] = useState("recorded");
  const [morningInput, setMorningInput] = useState("");
  const [eveningInput, setEveningInput] = useState("");
  const [editStatus, setEditStatus] = useState("recorded");
  const [editingRecord, setEditingRecord] = useState<
    | { scope: "farm"; record: AdminFarmMilkRecord }
    | { scope: "animal"; record: AdminAnimalMilkRecord }
    | null
  >(null);

  const [recordState, recordAction, recordPending] = useActionState(
    async (prev: AdminActionResult | null, fd: FormData) => {
      const res = await recordDailyMilkAction(prev, fd);
      if (res.success) {
        setMorningInput("");
        setEveningInput("");
        setTab("records");
        toast.success(res.message);
      } else {
        toast.error(res.message);
      }
      return res;
    },
    null,
  );

  const [editState, editAction, editPending] = useActionState(
    async (prev: AdminActionResult | null, fd: FormData) => {
      if (!editingRecord) {
        return { success: false, message: "Select a milk record to edit." };
      }

      const farmForEdit =
        editingRecord.record.farm_code ?? selectedFarmCode;
      const res = await updateMilkRecordAction(
        editingRecord.scope,
        farmForEdit,
        editingRecord.record.id,
        prev,
        fd,
      );
      if (res.success) {
        setEditingRecord(null);
        toast.success(res.message);
      } else {
        toast.error(res.message);
      }
      return res;
    },
    null,
  );

  const startEditingFarm = (record: AdminFarmMilkRecord) => {
    setEditStatus(record.entry_status ?? "recorded");
    setEditingRecord({ scope: "farm", record });
  };

  const startEditingAnimal = (record: AdminAnimalMilkRecord) => {
    setEditStatus(record.entry_status ?? "recorded");
    setEditingRecord({ scope: "animal", record });
  };

  const todayStr = new Date().toISOString().slice(0, 10);
  const dailyPreview = (Number(morningInput) || 0) + (Number(eveningInput) || 0);
  const todaySummary = milkOverview?.today_summary;
  const dailyRows = milkOverview?.daily_animal_rows ?? [];
  const overviewComparisonAnimals = milkOverview?.animal_comparison ?? [];
  const farmComparison = milkOverview?.farm_comparison ?? [];
  const lowProductionAnimals = milkOverview?.low_production_animals ?? [];
  const moduleBase = basePath.replace(/\/milk$/, "");

  const consolidatedColumns: DataTableColumn<DailyConsolidatedMilkRow>[] = [
    {
      key: "date",
      header: "Date",
      cell: (r) =>
        r.production_date ? formatBusinessDate(r.production_date, locale) : "—",
    },
    {
      key: "farmer_farm",
      header: "Farmer & Farm",
      cell: (r) => (
        <div>
          <p className="font-medium text-ink">{r.farm_name ?? r.farm_code ?? "—"}</p>
          <p className="text-[11px] text-muted">{r.farmer_name ?? "—"}</p>
        </div>
      ),
    },
    {
      key: "animal",
      header: "Animal",
      cell: (r) =>
        r.animal_code ? (
          <Link
            href={`${moduleBase}/animals/${encodeURIComponent(r.animal_code)}`}
            className="font-medium text-brand-600 hover:underline"
          >
            {r.animal_name || r.animal_code} ({r.animal_code})
          </Link>
        ) : (
          "—"
        ),
    },
    {
      key: "morning",
      header: (
        <span>
          Morning (<ShortTerm text="L" meaning="Litres" position="bottom" />)
        </span>
      ),
      align: "right",
      cell: (r) =>
        r.morning_litres !== null ? formatNumber(r.morning_litres, locale) : "—",
    },
    {
      key: "evening",
      header: (
        <span>
          Evening (<ShortTerm text="L" meaning="Litres" position="bottom" />)
        </span>
      ),
      align: "right",
      cell: (r) =>
        r.evening_litres !== null ? formatNumber(r.evening_litres, locale) : "—",
    },
    {
      key: "total",
      header: (
        <span>
          Daily Total (<ShortTerm text="L" meaning="Litres" position="bottom" />)
        </span>
      ),
      align: "right",
      cell: (r) => (
        <span className="font-bold text-brand-600">
          {formatNumber(r.total_litres, locale)} L
        </span>
      ),
    },
    {
      key: "quality",
      header: (
        <span>
          Fat /{" "}
          <ShortTerm
            text="SNF %"
            meaning="Solids-Not-Fat % — nutrition solids besides fat"
            position="bottom"
          />
        </span>
      ),
      cell: (r) =>
        r.fat_percentage !== null || r.snf_percentage !== null
          ? `${r.fat_percentage ?? "—"}% / ${r.snf_percentage ?? "—"}%`
          : "—",
    },
    {
      key: "status",
      header: "Milk Status",
      cell: (r) =>
        r.entry_status ? (
          r.entry_status === "recorded" ? (
            <span className="text-xs text-muted">Saved</span>
          ) : (
            <RestronpStatusPill
              label={r.entry_status}
              tone={statusToneForValue(r.entry_status)}
            />
          )
        ) : (
          "—"
        ),
    },
    {
      key: "by",
      header: "Recorded By",
      cell: (r) => <span className="text-xs text-muted">{r.recorded_by ?? "—"}</span>,
    },
  ];

  const farmColumns: DataTableColumn<AdminFarmMilkRecord>[] = [
    { key: "sn", header: "S.N", cell: (r) => <RestronpSnCell value={r.id} /> },
    {
      key: "date",
      header: t("admin.columns.date"),
      cell: (r) =>
        r.production_date
          ? formatBusinessDate(r.production_date, locale)
          : t("admin.value.notSet"),
    },
    {
      key: "session",
      header: t("admin.columns.session"),
      cell: (r) => (
        <span className="capitalize">{r.session ?? t("admin.value.notSet")}</span>
      ),
    },
    {
      key: "qty",
      header: t("admin.columns.quantity"),
      align: "right",
      cell: (r) =>
        r.quantity_litres !== null ? `${formatNumber(r.quantity_litres, locale)} L` : "—",
    },
    {
      key: "fat",
      header: "Fat / SNF %",
      cell: (r) =>
        r.fat_percentage !== null || r.snf_percentage !== null
          ? `${r.fat_percentage ?? "—"}% / ${r.snf_percentage ?? "—"}%`
          : t("admin.value.notSet"),
    },
    {
      key: "status",
      header: t("admin.columns.status"),
      cell: (r) =>
        r.entry_status ? (
          r.entry_status === "recorded" ? (
            <span className="text-xs text-muted">Saved</span>
          ) : (
            <RestronpStatusPill
              label={r.entry_status}
              tone={statusToneForValue(r.entry_status)}
            />
          )
        ) : (
          t("admin.value.notSet")
        ),
    },
    {
      key: "actions",
      header: t("admin.columns.actions"),
      cell: (r) =>
        canWrite ? (
        <Tooltip content="Edit this milk record">
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => startEditingFarm(r)}
            aria-label={`Edit milk record ${r.id}`}
          >
            <Pencil className="size-3.5" />
          </Button>
        </Tooltip>
        ) : null,
    },
  ];

  const animalColumns: DataTableColumn<AdminAnimalMilkRecord>[] = [
    { key: "sn", header: "S.N", cell: (r) => <RestronpSnCell value={r.id} /> },
    {
      key: "animal",
      header: t("admin.columns.animal"),
      cell: (r) => (
        <span className="font-medium text-ink">
          {r.animal?.animal_name || r.animal?.animal_code || "—"}
        </span>
      ),
    },
    {
      key: "date",
      header: t("admin.columns.date"),
      cell: (r) =>
        r.production_date
          ? formatBusinessDate(r.production_date, locale)
          : t("admin.value.notSet"),
    },
    {
      key: "session",
      header: t("admin.columns.session"),
      cell: (r) => <span className="capitalize">{r.session ?? "—"}</span>,
    },
    {
      key: "qty",
      header: t("admin.columns.quantity"),
      align: "right",
      cell: (r) =>
        r.quantity_litres !== null ? `${formatNumber(r.quantity_litres, locale)} L` : "—",
    },
    {
      key: "fat",
      header: "Fat / SNF %",
      cell: (r) =>
        r.fat_percentage !== null || r.snf_percentage !== null
          ? `${r.fat_percentage ?? "—"}% / ${r.snf_percentage ?? "—"}%`
          : t("admin.value.notSet"),
    },
    {
      key: "status",
      header: t("admin.columns.status"),
      cell: (r) =>
        r.entry_status ? (
          <RestronpStatusPill
            label={r.entry_status.replace(/_/g, " ")}
            tone={statusToneForValue(r.entry_status)}
          />
        ) : (
          t("admin.value.notSet")
        ),
    },
    {
      key: "actions",
      header: t("admin.columns.actions"),
      cell: (r) =>
        canWrite ? (
          <Tooltip content="Edit this animal milk record">
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => startEditingAnimal(r)}
              aria-label={`Edit animal milk record ${r.id}`}
            >
              <Pencil className="size-3.5" />
            </Button>
          </Tooltip>
        ) : null,
    },
  ];

  const totalLitres =
    typeof summary?.total_litres === "number" ? summary.total_litres : null;
  const recordedDays =
    typeof summary?.recorded_days === "number" ? summary.recorded_days : null;
  const missingDays =
    typeof summary?.missing_days === "number" ? summary.missing_days : null;
  const averagePerDay =
    typeof summary?.average_per_recorded_day === "number"
      ? summary.average_per_recorded_day
      : null;
  const buckets = Array.isArray(summary?.buckets)
    ? (summary.buckets as MilkBucketRow[])
    : [];
  const paginationQuery = Object.fromEntries(
    Object.entries({
      farmer: selectedFarmerCode,
      farm: selectedFarmCode,
      granularity,
      from: filters.from,
      to: filters.to,
      session: filters.session,
      status: filters.status,
      animal: filters.animalCode,
      tab,
    }).filter((entry): entry is [string, string] => Boolean(entry[1])),
  );

  const handleExportCsv = () => {
    const lines = [
      "Date,Farmer,Farm,AnimalCode,AnimalName,MorningLitres,EveningLitres,TotalLitres,FatPct,SnfPct,Status,RecordedBy",
      ...dailyRows.map((r) =>
        [
          r.production_date,
          JSON.stringify(r.farmer_name ?? ""),
          JSON.stringify(r.farm_name ?? r.farm_code ?? ""),
          r.animal_code ?? "",
          JSON.stringify(r.animal_name ?? ""),
          r.morning_litres ?? "",
          r.evening_litres ?? "",
          r.total_litres,
          r.fat_percentage ?? "",
          r.snf_percentage ?? "",
          r.entry_status ?? "",
          JSON.stringify(r.recorded_by ?? ""),
        ].join(","),
      ),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `milk-report-${selectedFarmCode || "overview"}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4 font-['Nunito',sans-serif]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-1.5">
            <h1 className="text-xl font-bold text-ink">{t("admin.milk.title")}</h1>
            <InfoHint
              text="Save morning and evening milk in one place and compare animal & farm output"
              position="bottom"
            />
          </div>
          <p className="text-xs text-muted">{t("admin.milk.description")}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Tooltip content="Download milk records as a spreadsheet file">
            <Button type="button" variant="secondary" onClick={handleExportCsv}>
              <Download className="mr-1.5 size-4" />
              <span>Export CSV</span>
            </Button>
          </Tooltip>
          {canWrite && (
          <Tooltip content="Add morning and evening milk for today or an earlier date">
            <Button
              type="button"
              onClick={() => setTab("add")}
              className="bg-brand-600 text-white hover:bg-brand-700"
            >
              <Plus className="mr-1.5 size-4" />
              <span>Add Milk Record</span>
            </Button>
          </Tooltip>
          )}
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <Card className="border border-line bg-surface p-4">
          <div className="flex items-center gap-1.5">
            <p className="text-xs text-muted">Today&apos;s Total</p>
            <InfoHint text="Combined morning and evening milk logged today" />
          </div>
          <p className="mt-1 text-lg font-bold text-brand-600">
            {formatNumber(todaySummary?.total_litres ?? 0, locale)} L
          </p>
        </Card>
        <Card className="border border-line bg-surface p-4">
          <div className="flex items-center gap-1.5">
            <p className="text-xs text-muted">Morning Milk</p>
            <InfoHint text="Total litres recorded this morning" />
          </div>
          <p className="mt-1 text-lg font-bold text-ink">
            {formatNumber(todaySummary?.morning_litres ?? 0, locale)} L
          </p>
        </Card>
        <Card className="border border-line bg-surface p-4">
          <div className="flex items-center gap-1.5">
            <p className="text-xs text-muted">Evening Milk</p>
            <InfoHint text="Total litres recorded this evening" />
          </div>
          <p className="mt-1 text-lg font-bold text-ink">
            {formatNumber(todaySummary?.evening_litres ?? 0, locale)} L
          </p>
        </Card>
        <Card className="border border-line bg-surface p-4">
          <div className="flex items-center gap-1.5">
            <p className="text-xs text-muted">Animals Milked Today</p>
            <InfoHint text="Count of individual animals with milk logged today" />
          </div>
          <p className="mt-1 text-lg font-bold text-ink">
            {formatNumber(todaySummary?.animals_producing ?? 0, locale)}
          </p>
        </Card>
        <Card className="border border-line bg-surface p-4">
          <div className="flex items-center gap-1.5">
            <p className="text-xs text-muted">Average / Animal</p>
            <InfoHint text="Average litres given per milked animal today" />
          </div>
          <p className="mt-1 text-lg font-bold text-ink">
            {formatNumber(todaySummary?.avg_per_animal ?? 0, locale)} L
          </p>
        </Card>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-line pb-2">
        {(
          [
            ["dashboard", "Overview"],
            ["records", "Milk Records"],
            ...(canWrite ? ([['add', 'Add Milk Record']] as const) : []),
            ["history", "Milk History"],
            ["reports", "Reports"],
          ] as ReadonlyArray<readonly [MilkTab, string]>
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={cn(
              "cursor-pointer rounded-control px-3 py-1.5 text-sm font-medium transition-colors",
              tab === key
                ? "bg-brand-50 text-brand-600"
                : "text-muted hover:bg-canvas hover:text-ink",
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {editingRecord && (
        <Card className="border border-line bg-surface p-5">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="text-sm font-bold text-ink">
              Correct {editingRecord.scope === "farm" ? "farm" : "animal"} milk record
            </h2>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => setEditingRecord(null)}
            >
              {t("common.cancel")}
            </Button>
          </div>
          {editState && !editState.success && (
            <Alert tone="danger" className="mb-4">
              {editState.message}
            </Alert>
          )}
          <form action={editAction} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <FormField label={t("admin.columns.date")} htmlFor="edit_mk_date" required>
              <Input
                id="edit_mk_date"
                name="production_date"
                type="date"
                required
                defaultValue={editingRecord.record.production_date ?? todayStr}
              />
            </FormField>
            <FormField
              label={t("admin.columns.session")}
              htmlFor="edit_mk_session"
              required
            >
              <Select
                id="edit_mk_session"
                name="session"
                defaultValue={editingRecord.record.session ?? "morning"}
              >
                <option value="morning">Morning</option>
                <option value="evening">Evening</option>
                {(enableOtherSession || editingRecord.record.session === "other") && (
                  <option value="other">Other</option>
                )}
              </Select>
            </FormField>
            <FormField label="Recording Status" htmlFor="edit_mk_status" required>
              <Select
                id="edit_mk_status"
                name="entry_status"
                value={editStatus}
                onChange={(e) => setEditStatus(e.target.value)}
              >
                {recordingStatuses.map((s) => (
                  <option key={s} value={s}>
                    {s.replace(/_/g, " ")}
                  </option>
                ))}
              </Select>
            </FormField>
            {editStatus === "recorded" && (
              <>
                <FormField label={`Quantity (${milkUnitLabel})`} htmlFor="edit_mk_qty" required>
                  <Input
                    id="edit_mk_qty"
                    name="quantity_litres"
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    defaultValue={editingRecord.record.quantity_litres ?? ""}
                  />
                </FormField>
                {fatSnfMode !== "hidden" && (
                  <>
                    <FormField
                      label="Fat %"
                      htmlFor="edit_mk_fat"
                      required={fatSnfMode === "required"}
                    >
                      <Input
                        id="edit_mk_fat"
                        name="fat_percentage"
                        type="number"
                        step="0.1"
                        min="0"
                        max="100"
                        required={fatSnfMode === "required"}
                        defaultValue={editingRecord.record.fat_percentage ?? ""}
                      />
                    </FormField>
                    <FormField
                      label="SNF %"
                      htmlFor="edit_mk_snf"
                      required={fatSnfMode === "required"}
                    >
                      <Input
                        id="edit_mk_snf"
                        name="snf_percentage"
                        type="number"
                        step="0.1"
                        min="0"
                        max="100"
                        required={fatSnfMode === "required"}
                        defaultValue={editingRecord.record.snf_percentage ?? ""}
                      />
                    </FormField>
                  </>
                )}
              </>
            )}
            <FormField label="Notes" htmlFor="edit_mk_notes">
              <Input
                id="edit_mk_notes"
                name="notes"
                defaultValue={editingRecord.record.notes ?? ""}
              />
            </FormField>
            <div className="sm:col-span-2 lg:col-span-4 flex justify-end gap-2">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setEditingRecord(null)}
              >
                {t("common.cancel")}
              </Button>
              <Button
                type="submit"
                loading={editPending}
                className="bg-brand-600 text-white hover:bg-brand-700"
              >
                {t("common.save")}
              </Button>
            </div>
          </form>
        </Card>
      )}

      {tab === "dashboard" && (
        <Card padded={false} className="overflow-hidden border border-line bg-surface">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <h2 className="text-sm font-bold text-ink">
              Recent Daily Milk Production
            </h2>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => setTab("records")}
            >
              View All Records
            </Button>
          </div>
          <DataTable
            columns={consolidatedColumns}
            rows={dailyRows.slice(0, 12)}
            rowKey={(r) => r.key}
            caption="Recent Milk Production Records"
            empty={<EmptyState compact title="No milk production records logged yet." />}
          />
        </Card>
      )}

      {tab === "add" && canWrite && (
        <Card className="border border-line bg-surface p-5 space-y-4">
          <h2 className="text-sm font-bold text-ink">
            Add Daily Milk Production Record
          </h2>
          {recordState && (
            <Alert tone={recordState.success ? "success" : "danger"}>
              {recordState.message}
            </Alert>
          )}
          <form action={recordAction} className="space-y-4">
            <FarmerFarmAnimalPicker
              farmers={pickerOptions.farmers}
              farms={pickerOptions.farms}
              animals={pickerOptions.animals}
              initialFarmerCode={selectedFarmerCode}
              initialFarmCode={selectedFarmCode}
              initialAnimalCode={filters.animalCode}
              activeAnimalsOnly
              femaleOnlyAnimals
              showAnimal={recordingScope === "animal"}
              requiredFarm
              requiredAnimal={recordingScope === "animal"}
              farmEmptyLabel="Select farm..."
              animalEmptyLabel="Select animal..."
            />

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <FormField label="Milk Recorded For" htmlFor="mk_add_scope" required>
                <Select
                  id="mk_add_scope"
                  name="recording_scope"
                  value={recordingScope}
                  onChange={(e) =>
                    setRecordingScope(e.target.value as "animal" | "farm")
                  }
                >
                  <option value="animal">One Animal</option>
                  <option value="farm">Whole Farm</option>
                </Select>
              </FormField>

              <FormField label="Recording Date" htmlFor="mk_add_date" required>
                <Input
                  id="mk_add_date"
                  name="production_date"
                  type="date"
                  required
                  defaultValue={todayStr}
                />
              </FormField>

              <FormField label="Recording Status" htmlFor="mk_add_status" required>
                <Select
                  id="mk_add_status"
                  name="entry_status"
                  value={entryStatus}
                  onChange={(e) => setEntryStatus(e.target.value)}
                >
                  <option value="recorded">Recorded</option>
                  <option value="zero">Zero</option>
                  <option value="not_milked">Not Milked</option>
                  {recordingScope === "animal" && (
                    <>
                      <option value="dry">Dry</option>
                      <option value="sick">Sick</option>
                    </>
                  )}
                </Select>
              </FormField>

              {recordingScope === "farm" && (
                <FormField label="Animals Milked" htmlFor="mk_add_animals_milked">
                  <Input
                    id="mk_add_animals_milked"
                    name="animals_milked"
                    type="number"
                    min={1}
                  />
                </FormField>
              )}

              {entryStatus === "recorded" && (
                <>
                  <FormField label={`Morning Milk (${milkUnitLabel})`} htmlFor="mk_add_morning">
                    <Input
                      id="mk_add_morning"
                      name="morning_litres"
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="0.00"
                      value={morningInput}
                      onChange={(e) => setMorningInput(e.target.value)}
                    />
                  </FormField>

                  <FormField label={`Evening Milk (${milkUnitLabel})`} htmlFor="mk_add_evening">
                    <Input
                      id="mk_add_evening"
                      name="evening_litres"
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="0.00"
                      value={eveningInput}
                      onChange={(e) => setEveningInput(e.target.value)}
                    />
                  </FormField>

                  {fatSnfMode !== "hidden" && (
                    <>
                      <FormField
                        label={fatSnfMode === "required" ? "Fat %" : "Fat % (Optional)"}
                        htmlFor="mk_add_fat"
                        required={fatSnfMode === "required"}
                      >
                        <Input
                          id="mk_add_fat"
                          name="fat_percentage"
                          type="number"
                          step="0.1"
                          min="0"
                          max="100"
                          required={fatSnfMode === "required"}
                        />
                      </FormField>

                      <FormField
                        label={fatSnfMode === "required" ? "SNF %" : "SNF % (Optional)"}
                        htmlFor="mk_add_snf"
                        required={fatSnfMode === "required"}
                      >
                        <Input
                          id="mk_add_snf"
                          name="snf_percentage"
                          type="number"
                          step="0.1"
                          min="0"
                          max="100"
                          required={fatSnfMode === "required"}
                        />
                      </FormField>
                    </>
                  )}
                </>
              )}

              <div className="sm:col-span-2 lg:col-span-4">
                <FormField label="Remarks / Notes" htmlFor="mk_add_notes">
                  <Input id="mk_add_notes" name="notes" placeholder="Optional remarks" />
                </FormField>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-control border border-emerald-200 bg-emerald-50/60 px-4 py-3 text-sm">
              <div>
                <span className="text-muted">Automatic Daily Total: </span>
                <span className="font-bold text-brand-600">
                  {formatNumber(dailyPreview, locale)}{" "}
                  {milkUnitLabel === "Litre" ? "Litres" : milkUnitLabel}
                </span>
              </div>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setTab("records")}
                >
                  {t("common.cancel")}
                </Button>
                <Button
                  type="submit"
                  loading={recordPending}
                  className="bg-brand-600 text-white hover:bg-brand-700"
                >
                  Save Milk Record
                </Button>
              </div>
            </div>
          </form>
        </Card>
      )}

      {(tab === "records" || tab === "history" || tab === "reports") && (
        <div className="space-y-4">
          <form
            action={basePath}
            method="get"
            onSubmit={handleSubmit}
            aria-busy={isPending || undefined}
            className="space-y-3 rounded-control border border-line bg-surface p-4"
          >
            <input type="hidden" name="tab" value={tab} />
            <FarmerFarmAnimalPicker
              farmers={pickerOptions.farmers}
              farms={pickerOptions.farms}
              animals={pickerOptions.animals}
              initialFarmerCode={selectedFarmerCode}
              initialFarmCode={selectedFarmCode}
              initialAnimalCode={filters.animalCode}
              showSearch={false}
            />
            <div className="flex flex-wrap items-end gap-3">
              <AdminFilterField label="Group By" htmlFor="milk-granularity">
                <select
                  id="milk-granularity"
                  name="granularity"
                  defaultValue={granularity}
                  className={adminSelectClassName}
                >
                  {granularities.map((g) => (
                    <option key={g} value={g}>
                      {g.replace("_", " ")}
                    </option>
                  ))}
                </select>
              </AdminFilterField>
              <AdminFilterField label="From" htmlFor="milk-from">
                <input
                  id="milk-from"
                  name="from"
                  type="date"
                  defaultValue={filters.from}
                  className={adminSelectClassName}
                />
              </AdminFilterField>
              <AdminFilterField label="To" htmlFor="milk-to">
                <input
                  id="milk-to"
                  name="to"
                  type="date"
                  defaultValue={filters.to}
                  className={adminSelectClassName}
                />
              </AdminFilterField>
              <AdminFilterField label="Recording Status" htmlFor="milk-status">
                <select
                  id="milk-status"
                  name="status"
                  defaultValue={filters.status}
                  className={adminSelectClassName}
                >
                  <option value="">All statuses</option>
                  {recordingStatuses.map((s) => (
                    <option key={s} value={s}>
                      {s.replace(/_/g, " ")}
                    </option>
                  ))}
                </select>
              </AdminFilterField>
              <Button
                type="submit"
                size="sm"
                loading={isPending}
                className="bg-brand-600 text-white hover:bg-brand-700"
              >
                {t("admin.filters.apply")}
              </Button>
            </div>
          </form>

          {tab === "records" && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    ["daily_animal", "Daily Consolidated (Morning + Evening)"],
                    ["animal_sessions", "Individual Session Logs"],
                    ["farm_sessions", "Farm-Level Logs"],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setRecordsScopeTab(key)}
                    className={cn(
                      "rounded-control border px-3 py-1.5 text-xs font-medium",
                      recordsScopeTab === key
                        ? "border-brand-600 bg-brand-50 text-brand-600"
                        : "border-line bg-surface text-muted hover:text-ink",
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {recordsScopeTab === "daily_animal" && (
                <Card
                  padded={false}
                  className="overflow-hidden border border-line bg-surface"
                >
                  <DataTable
                    columns={consolidatedColumns}
                    rows={dailyRows}
                    rowKey={(r) => r.key}
                    caption="Milk Records"
                    empty={<EmptyState compact title="No milk records match these filters." />}
                  />
                </Card>
              )}

              {recordsScopeTab === "animal_sessions" &&
                (animalRecordsResult?.status === "ok" ? (
                  <Card
                    padded={false}
                    className="overflow-hidden border border-line bg-surface"
                  >
                    <DataTable
                      columns={animalColumns}
                      rows={animalRecordsResult.rows}
                      rowKey={(r) => String(r.id)}
                      caption="Per-Animal Milk Logs"
                      empty={<EmptyState compact title={t("admin.milk.empty")} />}
                    />
                    <AdminPager
                      basePath={basePath}
                      query={paginationQuery}
                      page={animalRecordsResult.page}
                      lastPage={animalRecordsResult.lastPage}
                      total={animalRecordsResult.total}
                    />
                  </Card>
                ) : (
                  <Alert tone="info">
                    Select a farm above to edit individual animal session logs.
                  </Alert>
                ))}

              {recordsScopeTab === "farm_sessions" &&
                (recordsResult?.status === "ok" ? (
                  <Card
                    padded={false}
                    className="overflow-hidden border border-line bg-surface"
                  >
                    <DataTable
                      columns={farmColumns}
                      rows={recordsResult.rows}
                      rowKey={(r) => String(r.id)}
                      caption="Farm-Level Milk Records"
                      empty={<EmptyState compact title={t("admin.milk.empty")} />}
                    />
                    <AdminPager
                      basePath={basePath}
                      query={paginationQuery}
                      page={recordsResult.page}
                      lastPage={recordsResult.lastPage}
                      total={recordsResult.total}
                    />
                  </Card>
                ) : (
                  <Alert tone="info">
                    Select a farm above to edit farm-level milk logs.
                  </Alert>
                ))}
            </div>
          )}

          {tab === "history" && (
            <div className="space-y-4">
              {selectedFarmCode && (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <Card className="border border-line bg-surface p-4">
                    <p className="text-xs text-muted">Farm total</p>
                    <p className="mt-1 text-lg font-bold text-ink">
                      {totalLitres !== null
                        ? `${formatNumber(totalLitres, locale)} L`
                        : "—"}
                    </p>
                  </Card>
                  <Card className="border border-line bg-surface p-4">
                    <p className="text-xs text-muted">Average / recorded day</p>
                    <p className="mt-1 text-lg font-bold text-ink">
                      {averagePerDay !== null
                        ? `${formatNumber(averagePerDay, locale)} L`
                        : "—"}
                    </p>
                  </Card>
                  <Card className="border border-line bg-surface p-4">
                    <p className="text-xs text-muted">Recorded days</p>
                    <p className="mt-1 text-lg font-bold text-ink">
                      {recordedDays !== null ? formatNumber(recordedDays, locale) : "—"}
                    </p>
                  </Card>
                  <Card className="border border-line bg-surface p-4">
                    <p className="text-xs text-muted">Missing days</p>
                    <p className="mt-1 text-lg font-bold text-ink">
                      {missingDays !== null ? formatNumber(missingDays, locale) : "—"}
                    </p>
                  </Card>
                </div>
              )}

              <Card className="border border-line bg-surface p-5 space-y-3">
                <h2 className="text-sm font-bold text-ink capitalize">
                  {granularity.replace("_", " ")} Production History
                </h2>
                {buckets.length === 0 ? (
                  <p className="text-xs text-muted">
                    {selectedFarmCode
                      ? "No bucketed milk data for the selected period."
                      : "Select a farm above to inspect Daily, Weekly, 15-Day, and Monthly production buckets."}
                  </p>
                ) : (
                  <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                    {buckets.map((b) => (
                      <div
                        key={b.key}
                        className="rounded-control border border-line px-3 py-2.5 text-sm"
                      >
                        <p className="font-mono text-xs text-muted">{b.label ?? b.key}</p>
                        <p className="mt-1 font-bold text-ink">
                          {b.has_data
                            ? `${formatNumber(b.total_litres, locale)} L`
                            : "No data"}
                        </p>
                        <p className="text-[11px] text-muted">
                          {b.recorded_days} recorded · {b.missing_days} missing
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </Card>

              <Card padded={false} className="overflow-hidden border border-line bg-surface">
                <DataTable
                  columns={consolidatedColumns}
                  rows={dailyRows}
                  rowKey={(r) => r.key}
                  caption="Animal / Farm / Farmer Milk History"
                  empty={<EmptyState compact title="No milk history matches these filters." />}
                />
              </Card>
            </div>
          )}

          {tab === "reports" && (
            <div className="grid gap-4 lg:grid-cols-2">
              <Card className="border border-line bg-surface p-5 space-y-3">
                <h2 className="text-sm font-bold text-ink">
                  Animal-Wise Production Comparison
                </h2>
                {(animalComparison.length > 0
                  ? animalComparison
                  : overviewComparisonAnimals
                ).length === 0 ? (
                  <p className="text-xs text-muted">No animal milk production data yet.</p>
                ) : (
                  <div className="space-y-2">
                    {(animalComparison.length > 0
                      ? animalComparison
                      : overviewComparisonAnimals
                    )
                      .slice(0, 12)
                      .map((a) => {
                        const avg =
                          "average_per_recorded_day" in a
                            ? a.average_per_recorded_day
                            : a.avg_per_day;
                        return (
                          <div
                            key={a.animal_code}
                            className="flex items-center justify-between rounded-control border border-line px-3 py-2 text-sm"
                          >
                            <span>
                              <strong className="text-ink">
                                {a.animal_name || a.animal_code}
                              </strong>{" "}
                              <span className="font-mono text-xs text-muted">
                                ({a.animal_code})
                              </span>
                            </span>
                            <span className="text-xs text-muted">
                              <strong className="text-brand-600">
                                {formatNumber(a.total_litres, locale)} L
                              </strong>{" "}
                              · avg {avg !== null ? formatNumber(avg, locale) : "—"} L/d
                            </span>
                          </div>
                        );
                      })}
                  </div>
                )}
              </Card>

              <Card className="border border-line bg-surface p-5 space-y-3">
                <h2 className="text-sm font-bold text-ink">
                  Farm-Wise Production Comparison
                </h2>
                {farmComparison.length === 0 ? (
                  <p className="text-xs text-muted">No farm-level milk records yet.</p>
                ) : (
                  <div className="space-y-2">
                    {farmComparison.map((f) => (
                      <div
                        key={f.farm_code}
                        className="flex items-center justify-between rounded-control border border-line px-3 py-2 text-sm"
                      >
                        <div>
                          <p className="font-semibold text-ink">{f.farm_name}</p>
                          <p className="text-xs text-muted">
                            {f.farmer_name ?? f.farm_code} · {f.records} logs
                          </p>
                        </div>
                        <span className="font-bold text-brand-600">
                          {formatNumber(f.total_litres, locale)} L
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </Card>

              <Card className="border border-line bg-surface p-5 space-y-3">
                <div className="flex items-center gap-1.5">
                  <h2 className="text-sm font-bold text-ink">
                    Low Milk Animals
                  </h2>
                  <InfoHint text="Animals giving less milk than average — check feed or health" />
                </div>
                {lowProductionAnimals.length === 0 ? (
                  <p className="text-xs text-muted">
                    No low-production alert animals in the current window.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {lowProductionAnimals.map((a) => (
                      <div
                        key={a.animal_code}
                        className="flex items-center justify-between rounded-control border border-amber-200 bg-amber-50/40 px-3 py-2 text-sm"
                      >
                        <div>
                          <p className="font-semibold text-ink">
                            {a.animal_name || a.animal_code} ({a.animal_code})
                          </p>
                          <p className="text-xs text-muted">{a.farm_name ?? ""}</p>
                        </div>
                        <span className="text-xs font-semibold text-amber-800">
                          {formatNumber(a.avg_per_day, locale)} L/day ({a.recorded_days}d)
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </Card>

              {sessionRows.length > 0 && (
                <Card className="border border-line bg-surface p-5 space-y-3">
                  <h2 className="text-sm font-bold text-ink">
                    Morning vs Evening Session Breakdown
                  </h2>
                  <div className="space-y-2">
                    {sessionRows.map((s) => (
                      <div
                        key={s.session}
                        className="flex items-center justify-between rounded-control border border-line px-3 py-2 text-sm"
                      >
                        <span className="capitalize font-medium">{s.session}</span>
                        <span className="text-xs text-muted">
                          <strong className="text-ink">
                            {formatNumber(s.total_litres, locale)} L
                          </strong>{" "}
                          ({s.recorded_days} recorded, {s.missing_days} missing)
                        </span>
                      </div>
                    ))}
                  </div>
                </Card>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
