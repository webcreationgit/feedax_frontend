"use client";

import { ArrowLeft, Plus } from "lucide-react";
import Link from "next/link";
import { useActionState, useState } from "react";

import { FarmerFarmAnimalPicker } from "@/components/common/farmer-farm-animal-picker";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { TabStrip } from "@/components/ui/tabs";
import type { DataTableColumn } from "@/components/ui/data-table";
import { DataTable } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toast";
import { InfoHint, ShortTerm, Tooltip } from "@/components/ui/tooltip";
import {
  AdminFilterField,
  AdminListUnavailable,
  AdminPager,
  adminSelectClassName,
  useSoftFilterNavigation,
} from "@/features/admin/admin-ui";
import {
  createDewormingFromOverviewAction,
  createHealthFromOverviewAction,
  createVaccinationFromOverviewAction,
} from "@/features/admin/animals/actions";
import type { AdminVaccinationSchedule } from "@/features/admin/animals/types";
import type { AdminFeedProduct, AdminMeasurementUnit } from "@/features/admin/feed/types";
import type { LivestockPickerOptions } from "@/features/admin/picker-data";
import { RestronpStatusPill, statusToneForValue } from "@/features/admin/restronp-ui";
import type { AdminActionResult, AdminListResult } from "@/features/admin/types";
import type {
  FarmerHealthFilters,
  FarmerHealthOverview,
  FarmerHealthRecord,
  FarmerDeworming,
  FarmerOverviewResult,
  FarmerVaccination,
} from "@/features/farmer/clinical";
import { useTranslation } from "@/hooks/use-translation";
import { formatBusinessDate, formatNumber } from "@/lib/i18n/format";
import { cn } from "@/utils/cn";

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

type HealthTab = "dashboard" | "records" | "add" | "vaccinations" | "deworming" | "history";

export function HealthManagementView({
  healthResult,
  vaccinationsResult,
  dewormingsResult = { status: "ok", rows: [], total: 0, page: 1, lastPage: 1 },
  overdueVaccinations,
  upcomingVaccinations,
  vaccinationSchedules,
  pickerOptions,
  supplementProducts = [],
  measurementUnits = [],
  filters,
  vaxStatusFilter = "",
  initialTab = "",
  query,
  basePath = "/admin/animals/health",
  animalBasePath = "/admin/animals",
}: {
  healthResult: FarmerOverviewResult<FarmerHealthOverview>;
  vaccinationsResult: AdminListResult<FarmerVaccination>;
  dewormingsResult?: AdminListResult<FarmerDeworming>;
  overdueVaccinations: FarmerVaccination[];
  upcomingVaccinations: FarmerVaccination[];
  vaccinationSchedules: AdminVaccinationSchedule[];
  pickerOptions: LivestockPickerOptions;
  supplementProducts?: AdminFeedProduct[];
  measurementUnits?: AdminMeasurementUnit[];
  filters: FarmerHealthFilters;
  vaxStatusFilter?: string;
  initialTab?: string;
  query: Record<string, string>;
  basePath?: string;
  animalBasePath?: string;
}) {
  const { t, locale } = useTranslation();
  const toast = useToast();
  const { isPending: navPending, handleSubmit } = useSoftFilterNavigation(basePath);

  const hasFilter = Boolean(
    filters.farmerCode || filters.farmCode || filters.animalCode || filters.category || filters.healthStatus,
  );
  const resolvedTab: HealthTab =
    initialTab === "vaccinations" || vaxStatusFilter
      ? "vaccinations"
      : initialTab === "deworming"
        ? "deworming"
        : initialTab === "history"
        ? "history"
        : initialTab === "add"
          ? "add"
          : initialTab === "records" || hasFilter
            ? "records"
            : "dashboard";

  const [tab, setTab] = useState<HealthTab>(resolvedTab);
  const [addRecordKind, setAddRecordKind] = useState<"health" | "supplement">("health");
  const [addSupplementId, setAddSupplementId] = useState("");
  const [addSupplementUnitId, setAddSupplementUnitId] = useState(
    measurementUnits[0] ? String(measurementUnits[0].id) : "",
  );
  const [showVaxForm, setShowVaxForm] = useState(false);
  const [showDewormForm, setShowDewormForm] = useState(false);
  const [vaccineChoice, setVaccineChoice] = useState(
    vaccinationSchedules[0]?.vaccine_name ?? "other",
  );
  const [customVaccineName, setCustomVaccineName] = useState("");
  const todayStr = new Date().toISOString().slice(0, 10);
  const [vaxDate, setVaxDate] = useState(todayStr);
  const [vaxNextDue, setVaxNextDue] = useState(() => {
    const first = vaccinationSchedules[0];
    if (!first) return "";
    const d = new Date(`${todayStr}T00:00:00`);
    d.setDate(d.getDate() + first.interval_days);
    return d.toISOString().slice(0, 10);
  });

  const recalcNextDue = (vaccine: string, date: string) => {
    const sched = vaccinationSchedules.find((s) => s.vaccine_name === vaccine);
    if (!sched || !date) {
      setVaxNextDue("");
      return;
    }
    const d = new Date(`${date}T00:00:00`);
    d.setDate(d.getDate() + sched.interval_days);
    setVaxNextDue(d.toISOString().slice(0, 10));
  };

  const [healthState, healthAction, healthPending] = useActionState<
    AdminActionResult | null,
    FormData
  >(async (prev, fd) => {
    const res = await createHealthFromOverviewAction(prev, fd);
    if (res.success) {
      setTab("records");
      toast.success(res.message);
    } else {
      toast.error(res.message);
    }
    return res;
  }, null);

  const [vaxState, vaxAction, vaxPending] = useActionState<
    AdminActionResult | null,
    FormData
  >(async (prev, fd) => {
    const res = await createVaccinationFromOverviewAction(prev, fd);
    if (res.success) {
      setShowVaxForm(false);
      toast.success(res.message);
    } else {
      toast.error(res.message);
    }
    return res;
  }, null);

  const [dewormState, dewormAction, dewormPending] = useActionState<
    AdminActionResult | null,
    FormData
  >(async (prev, fd) => {
    const res = await createDewormingFromOverviewAction(prev, fd);
    if (res.success) {
      setShowDewormForm(false);
      toast.success(res.message);
    } else {
      toast.error(res.message);
    }
    return res;
  }, null);

  const summary =
    healthResult.status === "ok" ? healthResult.data.summary : null;
  const healthRecords =
    healthResult.status === "ok" ? healthResult.data.records : [];
  const upcomingCheckups =
    healthResult.status === "ok" ? healthResult.data.upcoming_checkups : [];
  const vaxRows = vaccinationsResult.status === "ok" ? vaccinationsResult.rows : [];

  const healthColumns: DataTableColumn<FarmerHealthRecord>[] = [
    {
      key: "animal",
      header: "Animal & Farmer",
      cell: (r) => (
        <div>
          {r.animal_code ? (
            <Link
              href={`${animalBasePath}/${encodeURIComponent(r.animal_code)}`}
              className="font-semibold text-brand-600 hover:underline"
            >
              {r.animal_name || r.animal_code} ({r.animal_code})
            </Link>
          ) : (
            "—"
          )}
          <p className="text-[11px] text-muted">
            {r.farm?.farmer?.full_name ? `${r.farm.farmer.full_name} · ` : ""}
            {r.farm?.farm_name ?? "—"}
          </p>
        </div>
      ),
    },
    {
      key: "issue",
      header: "Health Issue & Symptoms",
      cell: (r) => (
        <div>
          {r.record_kind === "supplement" ? (
            <p className="font-medium text-ink">
              <span className="mr-1 rounded bg-brand-50 px-1.5 py-0.5 text-[10px] font-bold uppercase text-brand-600">
                Supplement
              </span>
              {r.feed_product?.product_name ?? r.medicine_name ?? "Supplement"}
              {r.quantity != null
                ? ` · ${formatNumber(r.quantity, locale)} ${r.measurement_unit?.unit_symbol ?? ""}`
                : ""}
            </p>
          ) : (
            <p className="font-medium capitalize text-ink">
              {r.health_category ?? "checkup"}
              {r.diagnosis ? ` — ${r.diagnosis}` : ""}
            </p>
          )}
          {r.symptoms_observed && (
            <p className="text-[11px] text-muted">{r.symptoms_observed}</p>
          )}
        </div>
      ),
    },
    {
      key: "treatment",
      header: "Treatment & Medicine",
      cell: (r) => (
        <div className="text-xs">
          <p className="text-ink">{r.treatment ?? "—"}</p>
          {r.medicine_name && (
            <p className="text-muted">
              <ShortTerm text="Rx" meaning="Prescribed medicine" />: {r.medicine_name}
            </p>
          )}
        </div>
      ),
    },
    {
      key: "date",
      header: (
        <span>
          Date &{" "}
          <ShortTerm text="Vet" meaning="Veterinary doctor or staff" position="bottom" />
        </span>
      ),
      cell: (r) => (
        <div className="text-xs text-muted">
          <div>{r.record_date ? formatBusinessDate(r.record_date, locale) : "—"}</div>
          <div>{r.veterinarian_name ?? r.recorded_by ?? "—"}</div>
        </div>
      ),
    },
    {
      key: "status",
      header: "Health Status",
      cell: (r) => {
        if (!r.health_status) return <span className="text-xs text-muted">—</span>;
        return (
          <RestronpStatusPill
            label={r.health_status}
            tone={
              r.health_status === "recovered"
                ? "emerald"
                : r.health_status === "under_treatment" ||
                    r.health_status === "follow_up_required"
                  ? "amber"
                  : "neutral"
            }
          />
        );
      },
    },
  ];

  const vaccinationColumns: DataTableColumn<FarmerVaccination>[] = [
    {
      key: "animal",
      header: "Animal & Farm",
      cell: (r) => (
        <div>
          {r.animal_code ? (
            <Link
              href={`${animalBasePath}/${encodeURIComponent(r.animal_code)}`}
              className="font-semibold text-brand-600 hover:underline"
            >
              {r.animal_name || r.animal_code} ({r.animal_code})
            </Link>
          ) : (
            "—"
          )}
          <p className="text-[11px] text-muted">
            {r.farm?.farmer?.full_name ? `${r.farm.farmer.full_name} · ` : ""}
            {r.farm?.farm_name ?? "—"}
          </p>
        </div>
      ),
    },
    {
      key: "vaccine",
      header: "Vaccine Name",
      cell: (r) => <span className="font-semibold text-ink">{r.vaccine_name}</span>,
    },
    {
      key: "dates",
      header: "Vaccination & Next Due",
      cell: (r) => (
        <div className="text-xs text-muted">
          <div>
            Given: {r.vaccination_date ? formatBusinessDate(r.vaccination_date, locale) : "—"}
          </div>
          <div>
            Next: {r.next_due_date ? formatBusinessDate(r.next_due_date, locale) : "—"}
          </div>
        </div>
      ),
    },
    {
      key: "given_by",
      header: "Given By",
      cell: (r) => (
        <span className="text-xs text-muted">{r.administered_by ?? r.recorded_by ?? "—"}</span>
      ),
    },
    {
      key: "status",
      header: "Status",
      cell: (r) => {
        const label = r.vaccination_status ?? (r.is_due ? "overdue" : "completed");
        if (label === "completed") {
          return <span className="text-xs text-muted">Done</span>;
        }
        return (
          <RestronpStatusPill
            label={label}
            tone={label === "overdue" ? "amber" : "sky"}
          />
        );
      },
    },
    {
      key: "notes",
      header: "Remarks",
      cell: (r) => <span className="text-xs text-muted">{r.notes ?? "—"}</span>,
    },
  ];

  return (
    <div className="space-y-4 font-['Nunito',sans-serif]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-1.5">
            <h1 className="text-xl font-bold text-ink">
              Animal Health & Vaccines
            </h1>
            <InfoHint
              text="Easy tracking for sick animals, treatments, vet visits, and vaccines"
              position="bottom"
            />
          </div>
          <p className="text-xs text-muted">
            Log checkups, treatments, and see upcoming or overdue vaccines.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {tab === "add" ? (
            <Button
              type="button"
              variant="secondary"
              onClick={() => setTab("dashboard")}
            >
              <ArrowLeft className="mr-1.5 size-4" />
              Back to Animal Health
            </Button>
          ) : (
            <>
              <Tooltip content="Record a new vaccination given to an animal">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => {
                    setTab("vaccinations");
                    setShowVaxForm(true);
                  }}
                >
                  <Plus className="mr-1.5 size-4" />
                  Add Vaccine
                </Button>
              </Tooltip>
              <Tooltip content="Add a checkup or treatment record">
                <Button
                  type="button"
                  onClick={() => setTab("add")}
                  className="bg-brand-600 text-white hover:bg-brand-700"
                >
                  <Plus className="mr-1.5 size-4" />
                  Add Health Record
                </Button>
              </Tooltip>
            </>
          )}
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="border border-line bg-surface p-4">
          <div className="flex items-center gap-1.5">
            <p className="text-xs text-muted">Total Health Records</p>
            <InfoHint text="All checkups and treatments logged across farms" />
          </div>
          <p className="mt-1 text-lg font-bold text-ink">
            {formatNumber(summary?.records ?? 0, locale)}
          </p>
        </Card>
        <Card className="border border-line bg-surface p-4">
          <div className="flex items-center gap-1.5">
            <p className="text-xs text-muted">Under Treatment</p>
            <InfoHint text="Animals that are sick or receiving care right now" />
          </div>
          <p className="mt-1 text-lg font-bold text-amber-700">
            {formatNumber(summary?.under_treatment ?? 0, locale)}
          </p>
        </Card>
        <Card className="border border-line bg-surface p-4">
          <div className="flex items-center gap-1.5">
            <p className="text-xs text-muted">Vaccines Due Soon</p>
            <InfoHint text="Vaccinations scheduled within the next 30 days" />
          </div>
          <p className="mt-1 text-lg font-bold text-brand-600">
            {formatNumber(
              summary?.upcoming_vaccinations ?? upcomingVaccinations.length,
              locale,
            )}
          </p>
        </Card>
        <Card className="border border-line bg-surface p-4">
          <div className="flex items-center gap-1.5">
            <p className="text-xs text-muted">Overdue Vaccines</p>
            <InfoHint text="Vaccinations that passed their due date and need action" />
          </div>
          <p className="mt-1 text-lg font-bold text-rose-700">
            {formatNumber(
              summary?.due_vaccinations ?? overdueVaccinations.length,
              locale,
            )}
          </p>
        </Card>
      </div>

      {tab !== "add" && (
        <TabStrip
          ariaLabel="Animal health sections"
          items={
            [
              { id: "dashboard", label: "Overview" },
              { id: "records", label: "Health Records" },
              { id: "vaccinations", label: "Vaccines" },
              { id: "deworming", label: "Deworming" },
              { id: "history", label: "Health History" },
            ] as const
          }
          value={tab}
          onChange={setTab}
        />
      )}

      {healthResult.status !== "ok" ? (
        <AdminListUnavailable status={healthResult.status} />
      ) : (
        <>
          {tab === "dashboard" && (
            <div className="grid gap-5 lg:grid-cols-3">
              <Card className="border border-line bg-surface p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-bold text-ink">
                    Overdue Vaccinations ({overdueVaccinations.length})
                  </h2>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => setTab("vaccinations")}
                  >
                    Manage
                  </Button>
                </div>
                {overdueVaccinations.length === 0 ? (
                  <p className="text-xs text-muted">No overdue vaccinations.</p>
                ) : (
                  <div className="space-y-2">
                    {overdueVaccinations.slice(0, 6).map((v) => (
                      <div
                        key={v.id}
                        className="flex items-center justify-between gap-2 rounded-control border border-amber-200 bg-amber-50/40 px-3 py-2 text-xs"
                      >
                        <div>
                          <p className="font-semibold text-ink">{v.vaccine_name}</p>
                          <p className="text-muted">
                            {v.animal_name || v.animal_code} ({v.animal_code})
                          </p>
                        </div>
                        <span className="font-medium text-rose-700">
                          {v.next_due_date
                            ? formatBusinessDate(v.next_due_date, locale)
                            : "Due"}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                <h3 className="pt-2 text-xs font-bold uppercase tracking-wide text-muted">
                  Upcoming Vaccinations ({upcomingVaccinations.length})
                </h3>
                {upcomingVaccinations.length === 0 ? (
                  <p className="text-xs text-muted">No upcoming vaccinations in next 30 days.</p>
                ) : (
                  <div className="space-y-2">
                    {upcomingVaccinations.slice(0, 5).map((v) => (
                      <div
                        key={v.id}
                        className="flex items-center justify-between gap-2 rounded-control border border-line px-3 py-2 text-xs"
                      >
                        <div>
                          <p className="font-semibold text-ink">{v.vaccine_name}</p>
                          <p className="text-muted">
                            {v.animal_name || v.animal_code} ({v.animal_code})
                          </p>
                        </div>
                        <span className="text-muted">
                          {v.next_due_date
                            ? formatBusinessDate(v.next_due_date, locale)
                            : ""}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </Card>

              <Card className="border border-line bg-surface p-5 space-y-3 lg:col-span-2">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-bold text-ink">
                    Recent Health Activities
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
                {healthRecords.length === 0 ? (
                  <p className="text-sm text-muted">No health records logged yet.</p>
                ) : (
                  <div className="space-y-2">
                    {healthRecords.slice(0, 8).map((r) => (
                      <div
                        key={r.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-control border border-line px-3 py-2.5 text-sm"
                      >
                        <div>
                          <p className="font-semibold capitalize text-ink">
                            {r.health_category} · {r.diagnosis ?? r.symptoms_observed ?? "Checkup"}
                          </p>
                          <p className="text-xs text-muted">
                            {r.animal_name || r.animal_code} ({r.animal_code})
                            {r.farm?.farm_name ? ` · ${r.farm.farm_name}` : ""}
                            {r.veterinarian_name ? ` · Vet: ${r.veterinarian_name}` : ""}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 text-xs text-muted">
                          {r.health_status && r.health_status !== "recovered" && (
                            <RestronpStatusPill
                              label={r.health_status}
                              tone={statusToneForValue(r.health_status)}
                            />
                          )}
                          <span>
                            {r.record_date ? formatBusinessDate(r.record_date, locale) : ""}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </div>
          )}

          {tab === "add" && (
            <Card className="border border-line bg-surface p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-ink">Add Health Record</h2>
                <TabStrip
                  ariaLabel="Health record type"
                  items={
                    [
                      { id: "health", label: "Health record" },
                      { id: "supplement", label: "Our Supplements (FEEDAX)" },
                    ] as const
                  }
                  value={addRecordKind}
                  onChange={setAddRecordKind}
                />
              </div>
              {healthState && (
                <Alert tone={healthState.success ? "success" : "danger"}>
                  {healthState.message}
                </Alert>
              )}
              <form action={healthAction} className="space-y-4">
                <input type="hidden" name="record_kind" value={addRecordKind} />
                {addRecordKind === "supplement" && (
                  <input type="hidden" name="health_category" value="other" />
                )}
                <FarmerFarmAnimalPicker
                  farmers={pickerOptions.farmers}
                  farms={pickerOptions.farms}
                  animals={pickerOptions.animals}
                  initialFarmerCode={filters.farmerCode}
                  initialFarmCode={filters.farmCode}
                  initialAnimalCode={filters.animalCode}
                  activeAnimalsOnly
                  requiredAnimal
                  farmEmptyLabel="All farms"
                  animalEmptyLabel="Select animal..."
                />
                {addRecordKind === "supplement" ? (
                  <div className="space-y-3 rounded-xl border border-line bg-[#fafcfb] p-3.5">
                    <p className="text-xs font-semibold text-muted">
                      FEEDAX nutritional supplement — not a medical treatment or diagnosis.
                    </p>
                    {supplementProducts.length === 0 ? (
                      <Alert tone="info">
                        No active FEEDAX supplements available right now.
                      </Alert>
                    ) : (
                      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        <FormField label="Treatment Date" htmlFor="add_hr_date" required>
                          <Input
                            id="add_hr_date"
                            name="record_date"
                            type="date"
                            required
                            defaultValue={todayStr}
                          />
                        </FormField>
                        <FormField label="Select supplement" htmlFor="add_supp" required>
                          <Select
                            id="add_supp"
                            name="feed_product_id"
                            value={addSupplementId}
                            onChange={(e) => {
                              const next = e.target.value;
                              setAddSupplementId(next);
                              const matched = supplementProducts.find(
                                (p) => String(p.id) === next,
                              );
                              if (matched?.standard_unit?.id) {
                                setAddSupplementUnitId(String(matched.standard_unit.id));
                              }
                            }}
                            required
                          >
                            <option value="">Select</option>
                            {supplementProducts.map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.product_name_ne ? `${p.product_name} · ${p.product_name_ne}` : p.product_name}
                              </option>
                            ))}
                          </Select>
                        </FormField>
                        <FormField label="Quantity" htmlFor="add_supp_qty" required>
                          <Input
                            id="add_supp_qty"
                            name="quantity"
                            type="number"
                            inputMode="decimal"
                            min="0.01"
                            step="0.01"
                            required
                          />
                        </FormField>
                        <FormField label="Unit" htmlFor="add_supp_unit" required>
                          <Select
                            id="add_supp_unit"
                            name="measurement_unit_id"
                            value={addSupplementUnitId}
                            onChange={(e) => setAddSupplementUnitId(e.target.value)}
                            required
                          >
                            {measurementUnits.map((unit) => (
                              <option key={unit.id} value={unit.id}>
                                {unit.unit_name_en} ({unit.unit_symbol})
                              </option>
                            ))}
                          </Select>
                        </FormField>
                        <div className="sm:col-span-2 lg:col-span-3">
                          <FormField label="Remarks / Notes" htmlFor="add_hr_notes">
                            <Textarea id="add_hr_notes" name="notes" rows={2} />
                          </FormField>
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  <FormField label="Checkup Type" htmlFor="add_hr_cat" required>
                    <Select id="add_hr_cat" name="health_category" defaultValue="checkup">
                      {healthCategories.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </Select>
                  </FormField>
                  <FormField label="Health Status" htmlFor="add_hr_status">
                    <Select
                      id="add_hr_status"
                      name="health_status"
                      defaultValue="under_treatment"
                    >
                      {healthStatuses.map((s) => (
                        <option key={s} value={s}>
                          {s.replace(/_/g, " ")}
                        </option>
                      ))}
                    </Select>
                  </FormField>
                  <FormField label="Treatment Date" htmlFor="add_hr_date" required>
                    <Input
                      id="add_hr_date"
                      name="record_date"
                      type="date"
                      required
                      defaultValue={todayStr}
                    />
                  </FormField>
                  <FormField label="Symptoms" htmlFor="add_hr_symp">
                    <Input id="add_hr_symp" name="symptoms_observed" />
                  </FormField>
                  <FormField label="Diagnosis" htmlFor="add_hr_diag">
                    <Input id="add_hr_diag" name="diagnosis" />
                  </FormField>
                  <FormField label="Treatment Details" htmlFor="add_hr_treat">
                    <Input id="add_hr_treat" name="treatment" />
                  </FormField>
                  <FormField label="Medicine Details" htmlFor="add_hr_med">
                    <Input id="add_hr_med" name="medicine_name" />
                  </FormField>
                  <FormField label="Doctor / Staff Name" htmlFor="add_hr_vet">
                    <Input id="add_hr_vet" name="veterinarian_name" />
                  </FormField>
                  <FormField label="Next Checkup Date" htmlFor="add_hr_next">
                    <Input id="add_hr_next" name="next_checkup_date" type="date" />
                  </FormField>
                  <div className="sm:col-span-2 lg:col-span-3">
                    <FormField label="Remarks / Notes" htmlFor="add_hr_notes">
                      <Textarea id="add_hr_notes" name="notes" rows={2} />
                    </FormField>
                  </div>
                </div>
                )}
                <div className="flex justify-end gap-2">
                  <Button type="button" variant="ghost" onClick={() => setTab("records")}>
                    {t("common.cancel")}
                  </Button>
                  <Button
                    type="submit"
                    loading={healthPending}
                    className="bg-brand-600 text-white hover:bg-brand-700"
                  >
                    {addRecordKind === "supplement" ? "Save Supplement Usage" : "Save Health Record"}
                  </Button>
                </div>
              </form>
            </Card>
          )}

          {(tab === "records" || tab === "history") && (
            <div className="space-y-4">
              <form
                action={basePath}
                method="get"
                onSubmit={handleSubmit}
                aria-busy={navPending || undefined}
                className="space-y-3 rounded-control border border-line bg-surface p-4"
              >
                <input type="hidden" name="tab" value={tab} />
                <FarmerFarmAnimalPicker
                  farmers={pickerOptions.farmers}
                  farms={pickerOptions.farms}
                  animals={pickerOptions.animals}
                  initialFarmerCode={filters.farmerCode}
                  initialFarmCode={filters.farmCode}
                  initialAnimalCode={filters.animalCode}
                  showSearch={false}
                />
                <div className="flex flex-wrap items-end gap-3">
                  <AdminFilterField label="Category" htmlFor="flt_hr_cat">
                    <select
                      id="flt_hr_cat"
                      name="health_category"
                      defaultValue={filters.category}
                      className={adminSelectClassName}
                    >
                      <option value="">All types</option>
                      {healthCategories.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </AdminFilterField>
                  <AdminFilterField label="Health Status" htmlFor="flt_hr_status">
                    <select
                      id="flt_hr_status"
                      name="health_status"
                      defaultValue={filters.healthStatus ?? ""}
                      className={adminSelectClassName}
                    >
                      <option value="">All statuses</option>
                      {healthStatuses.map((s) => (
                        <option key={s} value={s}>
                          {s.replace(/_/g, " ")}
                        </option>
                      ))}
                    </select>
                  </AdminFilterField>
                  <Button type="submit" size="sm" loading={navPending}>
                    {t("admin.filters.apply")}
                  </Button>
                </div>
              </form>

              <Card padded={false} className="overflow-hidden border border-line bg-surface">
                <DataTable
                  columns={healthColumns}
                  rows={healthRecords}
                  rowKey={(r) => String(r.id)}
                  caption={tab === "history" ? "Health History" : "Health Records"}
                  empty={
                    <EmptyState
                      compact
                      title="No health records found for the selected filters."
                    />
                  }
                />
                <AdminPager
                  basePath={basePath}
                  query={{ ...query, tab }}
                  page={healthResult.page}
                  lastPage={healthResult.lastPage}
                  total={healthResult.total}
                  perPage={15}
                />
              </Card>

              {tab === "history" && (
                <div className="grid gap-4 lg:grid-cols-2">
                  <Card className="border border-line bg-surface p-5 space-y-3">
                    <h2 className="text-sm font-bold text-ink">
                      Vaccination History ({vaxRows.length})
                    </h2>
                    {vaxRows.length === 0 ? (
                      <p className="text-xs text-muted">No vaccination history found.</p>
                    ) : (
                      <div className="space-y-2">
                        {vaxRows.slice(0, 10).map((v) => (
                          <div
                            key={v.id}
                            className="flex items-center justify-between gap-2 rounded-control border border-line px-3 py-2 text-xs"
                          >
                            <div>
                              <p className="font-semibold text-ink">{v.vaccine_name}</p>
                              <p className="text-muted">
                                {v.animal_name || v.animal_code} ({v.animal_code})
                              </p>
                            </div>
                            <span className="text-muted">
                              {v.vaccination_date
                                ? formatBusinessDate(v.vaccination_date, locale)
                                : ""}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </Card>
                  <Card className="border border-line bg-surface p-5 space-y-3">
                    <h2 className="text-sm font-bold text-ink">
                      Follow-up Records ({upcomingCheckups.length})
                    </h2>
                    {upcomingCheckups.length === 0 ? (
                      <p className="text-xs text-muted">No upcoming follow-ups scheduled.</p>
                    ) : (
                      <div className="space-y-2">
                        {upcomingCheckups.map((u) => (
                          <div
                            key={u.id}
                            className="flex items-center justify-between gap-2 rounded-control border border-line px-3 py-2 text-xs"
                          >
                            <div>
                              <p className="font-semibold text-ink">
                                {u.diagnosis ?? u.health_category}
                              </p>
                              <p className="text-muted">
                                {u.animal_name || u.animal_code} ({u.animal_code})
                              </p>
                            </div>
                            <span className="font-medium text-brand-600">
                              {u.next_checkup_date
                                ? formatBusinessDate(u.next_checkup_date, locale)
                                : ""}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </Card>
                </div>
              )}
            </div>
          )}

          {tab === "deworming" && (
            <div className="space-y-4">
              <div className="flex justify-end">
                <Button type="button" size="sm" onClick={() => setShowDewormForm((p) => !p)}>
                  <Plus className="mr-1.5 size-3.5" />
                  {showDewormForm ? "Hide Form" : "Add Deworming"}
                </Button>
              </div>
              {dewormState && (
                <Alert tone={dewormState.success ? "success" : "danger"}>{dewormState.message}</Alert>
              )}
              {showDewormForm && (
                <Card className="space-y-4 border border-line bg-surface p-5">
                  <h2 className="text-sm font-bold text-ink">Record Deworming</h2>
                  <form action={dewormAction} className="space-y-4">
                    <FarmerFarmAnimalPicker
                      farmers={pickerOptions.farmers}
                      farms={pickerOptions.farms}
                      animals={pickerOptions.animals}
                      initialFarmerCode={filters.farmerCode}
                      initialFarmCode={filters.farmCode}
                      initialAnimalCode={filters.animalCode}
                      activeAnimalsOnly
                      requiredAnimal
                      animalEmptyLabel="Select animal..."
                    />
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                      <FormField label="Product or medicine" htmlFor="dw_product" required>
                        <Input id="dw_product" name="product_name" required />
                      </FormField>
                      <FormField label="Administration date" htmlFor="dw_date" required>
                        <Input id="dw_date" name="administered_on" type="date" required defaultValue={todayStr} />
                      </FormField>
                      <FormField label="Dose (optional)" htmlFor="dw_dose">
                        <Input id="dw_dose" name="dose_quantity" type="number" min="0" step="0.001" />
                      </FormField>
                      <FormField label="Dose unit (optional)" htmlFor="dw_unit">
                        <Input id="dw_unit" name="dose_unit" />
                      </FormField>
                      <FormField label="Given by" htmlFor="dw_by">
                        <Input id="dw_by" name="administered_by" />
                      </FormField>
                      <FormField label="Next due date" htmlFor="dw_due">
                        <Input id="dw_due" name="next_due_date" type="date" />
                      </FormField>
                      <FormField label="Cost (optional)" htmlFor="dw_cost">
                        <Input id="dw_cost" name="cost_amount" type="number" min="0" step="0.01" />
                      </FormField>
                      <FormField label="Notes" htmlFor="dw_notes">
                        <Input id="dw_notes" name="notes" />
                      </FormField>
                    </div>
                    <div className="flex justify-end gap-2">
                      <Button type="button" variant="ghost" onClick={() => setShowDewormForm(false)}>
                        {t("common.cancel")}
                      </Button>
                      <Button type="submit" loading={dewormPending}>
                        Save Deworming
                      </Button>
                    </div>
                  </form>
                </Card>
              )}
              <Card padded={false} className="overflow-hidden border border-line bg-surface">
                {(dewormingsResult.status === "ok" ? dewormingsResult.rows : []).length === 0 ? (
                  <EmptyState compact title="No deworming records yet." />
                ) : (
                  <div className="divide-y divide-line">
                    {(dewormingsResult.status === "ok" ? dewormingsResult.rows : []).map((row) => (
                      <div key={row.id} className="flex flex-wrap items-start justify-between gap-2 p-4">
                        <div>
                          <p className="font-semibold text-ink">{row.product_name}</p>
                          <p className="text-xs text-muted">
                            {row.animal_name || row.animal_code || "—"}
                            {row.administered_on ? ` · ${formatBusinessDate(row.administered_on, locale)}` : ""}
                          </p>
                        </div>
                        {row.deworming_status && (
                          <RestronpStatusPill
                            label={row.deworming_status}
                            tone={statusToneForValue(row.deworming_status)}
                          />
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </div>
          )}

          {tab === "vaccinations" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-2">
                  {[
                    ["", "All"],
                    ["overdue", `Overdue (${overdueVaccinations.length})`],
                    ["upcoming", `Upcoming (${upcomingVaccinations.length})`],
                    ["completed", "Completed"],
                  ].map(([statusKey, label]) => (
                    <Link
                      key={statusKey}
                      href={`${basePath}?tab=vaccinations${statusKey ? `&vax_status=${statusKey}` : ""}`}
                      className={cn(
                        "rounded-control border px-3 py-1.5 text-xs font-medium",
                        vaxStatusFilter === statusKey
                          ? "border-brand-600 bg-brand-50 text-brand-600"
                          : "border-line bg-surface text-muted hover:text-ink",
                      )}
                    >
                      {label}
                    </Link>
                  ))}
                </div>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => setShowVaxForm((p) => !p)}
                  className="bg-brand-600 text-white hover:bg-brand-700"
                >
                  <Plus className="mr-1.5 size-3.5" />
                  {showVaxForm ? "Hide Form" : "Add Vaccination"}
                </Button>
              </div>

              {vaxState && (
                <Alert tone={vaxState.success ? "success" : "danger"}>
                  {vaxState.message}
                </Alert>
              )}

              {showVaxForm && (
                <Card className="border border-line bg-surface p-5 space-y-4">
                  <h2 className="text-sm font-bold text-ink">Record Vaccination</h2>
                  <form action={vaxAction} className="space-y-4">
                    <FarmerFarmAnimalPicker
                      farmers={pickerOptions.farmers}
                      farms={pickerOptions.farms}
                      animals={pickerOptions.animals}
                      initialFarmerCode={filters.farmerCode}
                      initialFarmCode={filters.farmCode}
                      initialAnimalCode={filters.animalCode}
                      activeAnimalsOnly
                      requiredAnimal
                      animalEmptyLabel="Select animal..."
                    />
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                      <FormField label="Vaccine" htmlFor="add_vx_name" required>
                        <Select
                          id="add_vx_name"
                          value={vaccineChoice}
                          onChange={(e) => {
                            setVaccineChoice(e.target.value);
                            setCustomVaccineName("");
                            recalcNextDue(e.target.value, vaxDate);
                          }}
                        >
                          {vaccinationSchedules.map((s) => (
                            <option key={s.id} value={s.vaccine_name}>
                              {s.vaccine_name}
                            </option>
                          ))}
                          <option value="other">Other (specify)</option>
                        </Select>
                      </FormField>
                      {vaccineChoice === "other" ? (
                        <FormField label="Vaccine Name" htmlFor="add_vx_custom" required>
                          <Input
                            id="add_vx_custom"
                            name="vaccine_name"
                            required
                            value={customVaccineName}
                            onChange={(e) => setCustomVaccineName(e.target.value)}
                          />
                        </FormField>
                      ) : (
                        <input type="hidden" name="vaccine_name" value={vaccineChoice} />
                      )}
                      <FormField label="Vaccination Date" htmlFor="add_vx_date" required>
                        <Input
                          id="add_vx_date"
                          name="vaccination_date"
                          type="date"
                          required
                          value={vaxDate}
                          onChange={(e) => {
                            setVaxDate(e.target.value);
                            recalcNextDue(vaccineChoice, e.target.value);
                          }}
                        />
                      </FormField>
                      <FormField label="Next Vaccination Date" htmlFor="add_vx_due">
                        <Input
                          id="add_vx_due"
                          name="next_due_date"
                          type="date"
                          value={vaxNextDue}
                          onChange={(e) => setVaxNextDue(e.target.value)}
                        />
                      </FormField>
                      <FormField label="Given By" htmlFor="add_vx_by">
                        <Input id="add_vx_by" name="administered_by" />
                      </FormField>
                      <FormField label="Remarks" htmlFor="add_vx_notes">
                        <Input id="add_vx_notes" name="notes" />
                      </FormField>
                    </div>
                    <div className="flex justify-end gap-2">
                      <Button
                        type="button"
                        variant="ghost"
                        onClick={() => setShowVaxForm(false)}
                      >
                        {t("common.cancel")}
                      </Button>
                      <Button
                        type="submit"
                        loading={vaxPending}
                        className="bg-brand-600 text-white hover:bg-brand-700"
                      >
                        Save Vaccination
                      </Button>
                    </div>
                  </form>
                </Card>
              )}

              <Card padded={false} className="overflow-hidden border border-line bg-surface">
                <DataTable
                  columns={vaccinationColumns}
                  rows={vaxRows}
                  rowKey={(r) => String(r.id)}
                  caption="Vaccination Management"
                  empty={
                    <EmptyState
                      compact
                      title="No vaccination records match this status."
                    />
                  }
                />
                {vaccinationsResult.status === "ok" && (
                  <AdminPager
                    basePath={basePath}
                    query={{ ...query, tab: "vaccinations", vax_status: vaxStatusFilter }}
                    page={vaccinationsResult.page}
                    lastPage={vaccinationsResult.lastPage}
                    total={vaccinationsResult.total}
                  />
                )}
              </Card>
            </div>
          )}
        </>
      )}
    </div>
  );
}
