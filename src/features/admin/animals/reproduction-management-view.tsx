"use client";

import { Plus } from "lucide-react";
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
  AdminListUnavailable,
  AdminPager,
  useSoftFilterNavigation,
} from "@/features/admin/admin-ui";
import {
  createCalvingFromOverviewAction,
  createReproductionFromOverviewAction,
} from "@/features/admin/animals/actions";
import type { AdminCalvingRecord } from "@/features/admin/animals/types";
import type { LivestockPickerOptions } from "@/features/admin/picker-data";
import { RestronpStatusPill } from "@/features/admin/restronp-ui";
import type { AdminActionResult, AdminListResult } from "@/features/admin/types";
import type {
  FarmerOverviewResult,
  FarmerReproductionFilters,
  FarmerReproductionOverview,
  FarmerReproductiveRecord,
} from "@/features/farmer/clinical";
import { useTranslation } from "@/hooks/use-translation";
import { formatBusinessDate, formatNumber } from "@/lib/i18n/format";
import { cn } from "@/utils/cn";

type ReproTab =
  | "dashboard"
  | "heat"
  | "breeding"
  | "pregnancy"
  | "calving"
  | "history";

export function ReproductionManagementView({
  reproResult,
  heatResult,
  breedingRecords,
  pregnancyResult,
  calvingResult,
  pickerOptions,
  filters,
  initialTab = "",
  query,
  basePath = "/admin/animals/reproduction",
  animalBasePath = "/admin/animals",
}: {
  reproResult: FarmerOverviewResult<FarmerReproductionOverview>;
  heatResult: FarmerOverviewResult<FarmerReproductionOverview>;
  breedingRecords: FarmerReproductiveRecord[];
  pregnancyResult: FarmerOverviewResult<FarmerReproductionOverview>;
  calvingResult: AdminListResult<AdminCalvingRecord>;
  pickerOptions: LivestockPickerOptions;
  filters: FarmerReproductionFilters;
  initialTab?: string;
  query: Record<string, string>;
  basePath?: string;
  animalBasePath?: string;
}) {
  const { locale } = useTranslation();
  const toast = useToast();
  const { isPending: navPending, handleSubmit } = useSoftFilterNavigation(basePath);

  const hasFilter = Boolean(
    filters.farmerCode || filters.farmCode || filters.animalCode || filters.eventType || filters.pregnancyStatus,
  );
  const resolvedTab: ReproTab =
    initialTab === "heat"
      ? "heat"
      : initialTab === "breeding"
        ? "breeding"
        : initialTab === "pregnancy"
          ? "pregnancy"
          : initialTab === "calving"
            ? "calving"
            : initialTab === "history" || hasFilter
              ? "history"
              : "dashboard";

  const [tab, setTab] = useState<ReproTab>(resolvedTab);
  const [activeForm, setActiveForm] = useState<
    "none" | "heat" | "breeding" | "pregnancy" | "calving"
  >("none");

  const [reproState, reproAction, reproPending] = useActionState<
    AdminActionResult | null,
    FormData
  >(async (prev, fd) => {
    const res = await createReproductionFromOverviewAction(prev, fd);
    if (res.success) {
      setActiveForm("none");
      toast.success(res.message);
    } else {
      toast.error(res.message);
    }
    return res;
  }, null);

  const [calvingState, calvingAction, calvingPending] = useActionState<
    AdminActionResult | null,
    FormData
  >(async (prev, fd) => {
    const res = await createCalvingFromOverviewAction(prev, fd);
    if (res.success) {
      setActiveForm("none");
      toast.success(res.message);
    } else {
      toast.error(res.message);
    }
    return res;
  }, null);

  const todayStr = new Date().toISOString().slice(0, 10);
  const summary =
    reproResult.status === "ok" ? reproResult.data.summary : null;
  const allRecords =
    reproResult.status === "ok" ? reproResult.data.records : [];
  const upcomingCalvings =
    reproResult.status === "ok" ? reproResult.data.pregnancies : [];
  const heatRows = heatResult.status === "ok" ? heatResult.data.records : [];
  const pregRows =
    pregnancyResult.status === "ok" ? pregnancyResult.data.records : [];
  const calvingRows = calvingResult.status === "ok" ? calvingResult.rows : [];

  const renderAnimalCell = (
    code?: string | null,
    name?: string | null,
    farm?: { farm_name: string; farmer?: { full_name: string } | null } | null,
  ) => (
    <div>
      {code ? (
        <Link
          href={`${animalBasePath}/${encodeURIComponent(code)}`}
          className="font-semibold text-brand-600 hover:underline"
        >
          {name || code} ({code})
        </Link>
      ) : (
        "—"
      )}
      <p className="text-[11px] text-muted">
        {farm?.farmer?.full_name ? `${farm.farmer.full_name} · ` : ""}
        {farm?.farm_name ?? "—"}
      </p>
    </div>
  );

  const heatColumns: DataTableColumn<FarmerReproductiveRecord>[] = [
    {
      key: "animal",
      header: "Animal, Farmer & Farm",
      cell: (r) => renderAnimalCell(r.animal_code, r.animal_name, r.farm),
    },
    {
      key: "date",
      header: "Heat Detection Date",
      cell: (r) => (r.event_date ? formatBusinessDate(r.event_date, locale) : "—"),
    },
    {
      key: "symptoms",
      header: "Heat Symptoms / Observations",
      cell: (r) => (
        <span className="text-xs text-ink">
          {r.notes || r.outcome || "Heat observed"}
        </span>
      ),
    },
    {
      key: "by",
      header: "Recorded By",
      cell: (r) => (
        <span className="text-xs text-muted">
          {r.technician_name ?? r.recorded_by ?? "—"}
        </span>
      ),
    },
  ];

  const breedingColumns: DataTableColumn<FarmerReproductiveRecord>[] = [
    {
      key: "animal",
      header: "Animal & Farm",
      cell: (r) => renderAnimalCell(r.animal_code, r.animal_name, r.farm),
    },
    {
      key: "date",
      header: "Breeding Date",
      cell: (r) => (r.event_date ? formatBusinessDate(r.event_date, locale) : "—"),
    },
    {
      key: "method",
      header: "Breeding Method",
      cell: (r) =>
        r.event_type === "insemination" ? (
          <span className="text-xs font-medium text-ink">
            Artificial (<ShortTerm text="AI" meaning="Artificial Insemination using straw/semen" />)
          </span>
        ) : (
          <span className="text-xs font-medium text-ink">Natural Service</span>
        ),
    },
    {
      key: "bull",
      header: "Bull / Semen Details",
      cell: (r) => (
        <span className="text-xs text-ink">{r.semen_or_bull_details ?? "—"}</span>
      ),
    },
    {
      key: "tech",
      header: "Technician / Staff",
      cell: (r) => (
        <span className="text-xs text-muted">
          {r.technician_name ?? r.recorded_by ?? "—"}
        </span>
      ),
    },
    {
      key: "notes",
      header: "Remarks",
      cell: (r) => <span className="text-xs text-muted">{r.notes ?? r.outcome ?? "—"}</span>,
    },
  ];

  const pregnancyColumns: DataTableColumn<FarmerReproductiveRecord>[] = [
    {
      key: "animal",
      header: "Animal & Farm",
      cell: (r) => renderAnimalCell(r.animal_code, r.animal_name, r.farm),
    },
    {
      key: "bref",
      header: "Breeding Ref",
      cell: (r) => (
        <span className="font-mono text-xs text-muted">
          {r.breeding_reference_id ? `#${r.breeding_reference_id}` : "—"}
        </span>
      ),
    },
    {
      key: "check_date",
      header: "Check Date",
      cell: (r) => (r.event_date ? formatBusinessDate(r.event_date, locale) : "—"),
    },
    {
      key: "result",
      header: "Pregnancy Result",
      cell: (r) => (
        <RestronpStatusPill
          label={(r.pregnancy_status ?? r.event_type ?? "checked").replace(/_/g, " ")}
          tone={r.pregnancy_status === "pregnant" ? "emerald" : "neutral"}
        />
      ),
    },
    {
      key: "ecd",
      header: "Expected Calving Date",
      cell: (r) =>
        r.expected_calving_date
          ? formatBusinessDate(r.expected_calving_date, locale)
          : "—",
    },
    {
      key: "by",
      header: "Checked By",
      cell: (r) => (
        <span className="text-xs text-muted">
          {r.technician_name ?? r.recorded_by ?? "—"}
        </span>
      ),
    },
    {
      key: "notes",
      header: "Remarks",
      cell: (r) => <span className="text-xs text-muted">{r.notes ?? r.outcome ?? "—"}</span>,
    },
  ];

  const calvingColumns: DataTableColumn<AdminCalvingRecord>[] = [
    {
      key: "mother",
      header: "Mother Animal",
      cell: (c) =>
        renderAnimalCell(
          c.mother_animal?.animal_code,
          c.mother_animal?.animal_name,
          c.mother_animal?.farm,
        ),
    },
    {
      key: "date",
      header: "Calving Date",
      cell: (c) => (c.calving_date ? formatBusinessDate(c.calving_date, locale) : "—"),
    },
    {
      key: "outcome",
      header: "Calving Result",
      cell: (c) =>
        c.outcome ? (
          <RestronpStatusPill
            label={c.outcome.replace(/_/g, " ")}
            tone={c.outcome === "live_birth" ? "emerald" : "amber"}
          />
        ) : (
          "—"
        ),
    },
    {
      key: "calf",
      header: "Calf Details & Gender",
      cell: (c) => (
        <div className="text-xs">
          <p className="font-medium capitalize text-ink">
            {c.calf ? `${c.calf.animal_name || c.calf.animal_code} (${c.calf.animal_code})` : c.calf_details ?? "—"}
          </p>
          <p className="capitalize text-muted">
            {[c.calf_gender, c.calf_health_condition?.replace(/_/g, " ")]
              .filter(Boolean)
              .join(" · ") || "—"}
          </p>
        </div>
      ),
    },
    {
      key: "remarks",
      header: "Birth Remarks",
      cell: (c) => <span className="text-xs text-muted">{c.complications ?? "—"}</span>,
    },
  ];

  const historyColumns: DataTableColumn<FarmerReproductiveRecord>[] = [
    {
      key: "animal",
      header: "Animal & Farm",
      cell: (r) => renderAnimalCell(r.animal_code, r.animal_name, r.farm),
    },
    {
      key: "type",
      header: "Event Type",
      cell: (r) => (
        <span className="font-semibold capitalize text-ink">
          {r.event_type?.replace(/_/g, " ") ?? "—"}
        </span>
      ),
    },
    {
      key: "date",
      header: "Date",
      cell: (r) => (r.event_date ? formatBusinessDate(r.event_date, locale) : "—"),
    },
    {
      key: "details",
      header: "Details",
      cell: (r) => (
        <span className="text-xs text-muted">
          {[
            r.pregnancy_status,
            r.semen_or_bull_details,
            r.outcome,
            r.notes,
          ]
            .filter(Boolean)
            .join(" · ") || "—"}
        </span>
      ),
    },
    {
      key: "by",
      header: "Technician / Staff",
      cell: (r) => (
        <span className="text-xs text-muted">
          {r.technician_name ?? r.recorded_by ?? "—"}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-4 font-['Nunito',sans-serif]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-1.5">
            <h1 className="text-xl font-bold text-ink">
              Breeding & Births
            </h1>
            <InfoHint
              text="Simple tracking for heat signs, breeding, pregnancy checks, and calf births"
              position="bottom"
            />
          </div>
          <p className="text-xs text-muted">
            Track when animals are in heat, bred, pregnant, or gave birth.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Tooltip content="Log heat signs spotted on an animal">
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => {
                setTab("heat");
                setActiveForm("heat");
              }}
            >
              <Plus className="mr-1 size-3.5" />
              Log Heat
            </Button>
          </Tooltip>
          <Tooltip content="Log Artificial Insemination (AI) or natural breeding">
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => {
                setTab("breeding");
                setActiveForm("breeding");
              }}
            >
              <Plus className="mr-1 size-3.5" />
              Log Breeding
            </Button>
          </Tooltip>
          <Tooltip content="Save pregnancy test result and expected birth date">
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => {
                setTab("pregnancy");
                setActiveForm("pregnancy");
              }}
            >
              <Plus className="mr-1 size-3.5" />
              Pregnancy Check
            </Button>
          </Tooltip>
          <Tooltip content="Record a calf birth">
            <Button
              type="button"
              size="sm"
              onClick={() => {
                setTab("calving");
                setActiveForm("calving");
              }}
              className="bg-brand-600 text-white hover:bg-brand-700"
            >
              <Plus className="mr-1 size-3.5" />
              Record Birth
            </Button>
          </Tooltip>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="border border-line bg-surface p-4">
          <div className="flex items-center gap-1.5">
            <p className="text-xs text-muted">Pregnant Now</p>
            <InfoHint text="Animals currently confirmed pregnant" />
          </div>
          <p className="mt-1 text-lg font-bold text-brand-600">
            {formatNumber(summary?.pregnant ?? 0, locale)}
          </p>
        </Card>
        <Card className="border border-line bg-surface p-4">
          <div className="flex items-center gap-1.5">
            <p className="text-xs text-muted">
              In Heat (<ShortTerm text="60d" meaning="Last 60 days" />)
            </p>
            <InfoHint text="Animals spotted in heat over the last 60 days" />
          </div>
          <p className="mt-1 text-lg font-bold text-amber-700">
            {formatNumber(summary?.in_heat ?? 0, locale)}
          </p>
        </Card>
        <Card className="border border-line bg-surface p-4">
          <div className="flex items-center gap-1.5">
            <p className="text-xs text-muted">Total Breedings</p>
            <InfoHint text="Total AI and natural breeding services logged" />
          </div>
          <p className="mt-1 text-lg font-bold text-ink">
            {formatNumber(summary?.inseminations ?? 0, locale)}
          </p>
        </Card>
        <Card className="border border-line bg-surface p-4">
          <div className="flex items-center gap-1.5">
            <p className="text-xs text-muted">Expected / Total Births</p>
            <InfoHint text="Upcoming expected calvings vs total recorded births" />
          </div>
          <p className="mt-1 text-lg font-bold text-ink">
            {formatNumber(summary?.upcoming_calvings ?? upcomingCalvings.length, locale)} /{" "}
            {formatNumber(summary?.calvings ?? 0, locale)}
          </p>
        </Card>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-line pb-2">
        {(
          [
            ["dashboard", "Overview"],
            ["heat", "Heat Signs"],
            ["breeding", "Breeding"],
            ["pregnancy", "Pregnancy"],
            ["calving", "Births"],
            ["history", "Full History"],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => {
              setTab(key);
              setActiveForm("none");
            }}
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

      {(reproState || calvingState) && (
        <Alert
          tone={
            (reproState?.success ?? calvingState?.success) ? "success" : "danger"
          }
        >
          {reproState?.message || calvingState?.message}
        </Alert>
      )}

      {(activeForm === "heat" || activeForm === "breeding" || activeForm === "pregnancy") && (
        <Card className="border border-line bg-surface p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-ink">
              {activeForm === "heat"
                ? "Log Heat Detection"
                : activeForm === "breeding"
                  ? "Log Breeding / AI Record"
                  : "Log Pregnancy Check"}
            </h2>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => setActiveForm("none")}
            >
              Close
            </Button>
          </div>
          <form action={reproAction} className="space-y-4">
            <FarmerFarmAnimalPicker
              farmers={pickerOptions.farmers}
              farms={pickerOptions.farms}
              animals={pickerOptions.animals}
              initialFarmerCode={filters.farmerCode}
              initialFarmCode={filters.farmCode}
              initialAnimalCode={filters.animalCode}
              activeAnimalsOnly
              femaleOnlyAnimals
              requiredAnimal
              animalEmptyLabel="Select female animal..."
            />

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {activeForm === "heat" && (
                <input type="hidden" name="event_type" value="heat" />
              )}
              {activeForm === "breeding" && (
                <FormField label="Breeding Method" htmlFor="rp_add_type" required>
                  <Select id="rp_add_type" name="event_type" defaultValue="insemination">
                    <option value="insemination">Artificial Insemination (AI)</option>
                    <option value="natural_service">Natural Service</option>
                  </Select>
                </FormField>
              )}
              {activeForm === "pregnancy" && (
                <FormField label="Check Event Type" htmlFor="rp_add_preg_ev" required>
                  <Select
                    id="rp_add_preg_ev"
                    name="event_type"
                    defaultValue="pregnancy_confirmed"
                  >
                    <option value="pregnancy_confirmed">Pregnancy Confirmed</option>
                    <option value="pregnancy_loss">Pregnancy Loss / Open</option>
                  </Select>
                </FormField>
              )}

              <FormField
                label={
                  activeForm === "heat"
                    ? "Heat Detection Date"
                    : activeForm === "breeding"
                      ? "Breeding Date"
                      : "Pregnancy Check Date"
                }
                htmlFor="rp_add_date"
                required
              >
                <Input
                  id="rp_add_date"
                  name="event_date"
                  type="date"
                  required
                  defaultValue={todayStr}
                />
              </FormField>

              {activeForm === "breeding" && (
                <FormField label="Bull or Semen Details" htmlFor="rp_add_semen">
                  <Input
                    id="rp_add_semen"
                    name="semen_or_bull_details"
                    placeholder="Straw ID / Bull code"
                  />
                </FormField>
              )}

              {activeForm === "pregnancy" && (
                <>
                  <FormField label="Related Breeding (Optional)" htmlFor="rp_add_bref">
                    <Select id="rp_add_bref" name="breeding_reference_id" defaultValue="">
                      <option value="">None</option>
                      {breedingRecords.map((b) => (
                        <option key={b.id} value={String(b.id)}>
                          #{b.id} · {b.animal_code} (
                          {b.event_date ? formatBusinessDate(b.event_date, locale) : ""})
                        </option>
                      ))}
                    </Select>
                  </FormField>
                  <FormField label="Pregnancy Result" htmlFor="rp_add_pstatus">
                    <Select
                      id="rp_add_pstatus"
                      name="pregnancy_status"
                      defaultValue="pregnant"
                    >
                      <option value="pregnant">Pregnant</option>
                      <option value="open">Open / Not Pregnant</option>
                      <option value="lost">Lost</option>
                    </Select>
                  </FormField>
                  <FormField label="Expected Calving Date" htmlFor="rp_add_ecd">
                    <Input id="rp_add_ecd" name="expected_calving_date" type="date" />
                  </FormField>
                </>
              )}

              <FormField
                label={activeForm === "heat" ? "Recorded By" : "Technician / Staff"}
                htmlFor="rp_add_tech"
              >
                <Input id="rp_add_tech" name="technician_name" />
              </FormField>

              <FormField
                label={
                  activeForm === "heat"
                    ? "Heat Symptoms & Observations"
                    : "Remarks / Notes"
                }
                htmlFor="rp_add_notes"
              >
                <Input id="rp_add_notes" name="notes" />
              </FormField>
            </div>

            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setActiveForm("none")}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                loading={reproPending}
                className="bg-brand-600 text-white hover:bg-brand-700"
              >
                Save Record
              </Button>
            </div>
          </form>
        </Card>
      )}

      {activeForm === "calving" && (
        <Card className="border border-line bg-surface p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-ink">Add Calving Record</h2>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => setActiveForm("none")}
            >
              Close
            </Button>
          </div>
          <form action={calvingAction} className="space-y-4">
            <FarmerFarmAnimalPicker
              farmers={pickerOptions.farmers}
              farms={pickerOptions.farms}
              animals={pickerOptions.animals}
              initialFarmerCode={filters.farmerCode}
              initialFarmCode={filters.farmCode}
              initialAnimalCode={filters.animalCode}
              activeAnimalsOnly
              femaleOnlyAnimals
              requiredAnimal
              animalEmptyLabel="Select mother animal..."
            />
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <FormField label="Calving Date" htmlFor="cv_add_date" required>
                <Input
                  id="cv_add_date"
                  name="calving_date"
                  type="date"
                  required
                  defaultValue={todayStr}
                />
              </FormField>
              <FormField label="Calving Result" htmlFor="cv_add_out" required>
                <Select id="cv_add_out" name="outcome" defaultValue="live_birth">
                  <option value="live_birth">Live birth</option>
                  <option value="stillbirth">Stillbirth</option>
                  <option value="other">Other</option>
                </Select>
              </FormField>
              <FormField label="Calving Type" htmlFor="cv_add_type">
                <Input id="cv_add_type" name="calving_type" placeholder="Normal / Assisted" />
              </FormField>
              <FormField label="Calf Gender" htmlFor="cv_add_gender">
                <Select id="cv_add_gender" name="calf_gender" defaultValue="">
                  <option value="">Not specified</option>
                  <option value="female">Female</option>
                  <option value="male">Male</option>
                  <option value="unknown">Unknown</option>
                </Select>
              </FormField>
              <FormField label="Calf Health" htmlFor="cv_add_health">
                <Select id="cv_add_health" name="calf_health_condition" defaultValue="">
                  <option value="">Not specified</option>
                  <option value="healthy">Healthy</option>
                  <option value="weak">Weak</option>
                  <option value="needs_care">Needs care</option>
                  <option value="deceased">Deceased</option>
                </Select>
              </FormField>
              <FormField label="Calf Details" htmlFor="cv_add_details">
                <Input
                  id="cv_add_details"
                  name="calf_details"
                  placeholder="Weight, coat color, ear tag"
                />
              </FormField>
              <div className="sm:col-span-2 lg:col-span-3">
                <FormField label="Birth Remarks / Complications" htmlFor="cv_add_comp">
                  <Input id="cv_add_comp" name="complications" />
                </FormField>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setActiveForm("none")}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                loading={calvingPending}
                className="bg-brand-600 text-white hover:bg-brand-700"
              >
                Save Calving Record
              </Button>
            </div>
          </form>
        </Card>
      )}

      {reproResult.status !== "ok" ? (
        <AdminListUnavailable status={reproResult.status} />
      ) : (
        <>
          {tab === "dashboard" && (
            <div className="grid gap-5 lg:grid-cols-3">
              <Card className="border border-line bg-surface p-5 space-y-3">
                <h2 className="text-sm font-bold text-ink">
                  Upcoming Expected Calving ({upcomingCalvings.length})
                </h2>
                {upcomingCalvings.length === 0 ? (
                  <p className="text-xs text-muted">No active pregnancies expected soon.</p>
                ) : (
                  <div className="space-y-2">
                    {upcomingCalvings.slice(0, 6).map((p) => (
                      <div
                        key={p.id}
                        className="flex items-center justify-between gap-2 rounded-control border border-emerald-200 bg-emerald-50/40 px-3 py-2 text-xs"
                      >
                        <div>
                          <p className="font-semibold text-ink">
                            {p.animal_name || p.animal_code} ({p.animal_code})
                          </p>
                          <p className="text-muted">{p.farm?.farm_name ?? ""}</p>
                        </div>
                        <span className="font-medium text-brand-600">
                          {p.expected_calving_date
                            ? formatBusinessDate(p.expected_calving_date, locale)
                            : "Pregnant"}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </Card>

              <Card className="border border-line bg-surface p-5 space-y-3">
                <h2 className="text-sm font-bold text-ink">
                  Recent Breeding Records ({breedingRecords.length})
                </h2>
                {breedingRecords.length === 0 ? (
                  <p className="text-xs text-muted">No breeding records logged yet.</p>
                ) : (
                  <div className="space-y-2">
                    {breedingRecords.slice(0, 6).map((b) => (
                      <div
                        key={b.id}
                        className="flex items-center justify-between gap-2 rounded-control border border-line px-3 py-2 text-xs"
                      >
                        <div>
                          <p className="font-semibold capitalize text-ink">
                            {b.event_type?.replace(/_/g, " ")} ·{" "}
                            {b.animal_name || b.animal_code} ({b.animal_code})
                          </p>
                          <p className="text-muted">{b.semen_or_bull_details ?? ""}</p>
                        </div>
                        <span className="text-muted">
                          {b.event_date ? formatBusinessDate(b.event_date, locale) : ""}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </Card>

              <Card className="border border-line bg-surface p-5 space-y-3">
                <h2 className="text-sm font-bold text-ink">
                  Recent Calving Records ({calvingRows.length})
                </h2>
                {calvingRows.length === 0 ? (
                  <p className="text-xs text-muted">No calving records logged yet.</p>
                ) : (
                  <div className="space-y-2">
                    {calvingRows.slice(0, 6).map((c) => (
                      <div
                        key={c.id}
                        className="flex items-center justify-between gap-2 rounded-control border border-line px-3 py-2 text-xs"
                      >
                        <div>
                          <p className="font-semibold text-ink">
                            Mother:{" "}
                            {c.mother_animal?.animal_name ||
                              c.mother_animal?.animal_code ||
                              "—"}
                          </p>
                          <p className="capitalize text-muted">
                            {c.outcome?.replace(/_/g, " ")}
                            {c.calf_gender ? ` · ${c.calf_gender}` : ""}
                          </p>
                        </div>
                        <span className="text-muted">
                          {c.calving_date ? formatBusinessDate(c.calving_date, locale) : ""}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </div>
          )}

          {tab === "heat" && (
            <Card padded={false} className="overflow-hidden border border-line bg-surface">
              <DataTable
                columns={heatColumns}
                rows={heatRows}
                rowKey={(r) => String(r.id)}
                caption="Heat Detection Records"
                empty={<EmptyState compact title="No heat detection records found." />}
              />
            </Card>
          )}

          {tab === "breeding" && (
            <Card padded={false} className="overflow-hidden border border-line bg-surface">
              <DataTable
                columns={breedingColumns}
                rows={breedingRecords}
                rowKey={(r) => String(r.id)}
                caption="Breeding Records"
                empty={<EmptyState compact title="No breeding records found." />}
              />
            </Card>
          )}

          {tab === "pregnancy" && (
            <Card padded={false} className="overflow-hidden border border-line bg-surface">
              <DataTable
                columns={pregnancyColumns}
                rows={pregRows}
                rowKey={(r) => String(r.id)}
                caption="Pregnancy Records"
                empty={<EmptyState compact title="No pregnancy check records found." />}
              />
            </Card>
          )}

          {tab === "calving" && (
            <Card padded={false} className="overflow-hidden border border-line bg-surface">
              <DataTable
                columns={calvingColumns}
                rows={calvingRows}
                rowKey={(r) => String(r.id)}
                caption="Calving Records"
                empty={<EmptyState compact title="No calving records found." />}
              />
              {calvingResult.status === "ok" && (
                <AdminPager
                  basePath={basePath}
                  query={{ ...query, tab: "calving" }}
                  page={calvingResult.page}
                  lastPage={calvingResult.lastPage}
                  total={calvingResult.total}
                />
              )}
            </Card>
          )}

          {tab === "history" && (
            <div className="space-y-4">
              <form
                action={basePath}
                method="get"
                onSubmit={handleSubmit}
                aria-busy={navPending || undefined}
                className="space-y-3 rounded-control border border-line bg-surface p-4"
              >
                <input type="hidden" name="tab" value="history" />
                <FarmerFarmAnimalPicker
                  farmers={pickerOptions.farmers}
                  farms={pickerOptions.farms}
                  animals={pickerOptions.animals}
                  initialFarmerCode={filters.farmerCode}
                  initialFarmCode={filters.farmCode}
                  initialAnimalCode={filters.animalCode}
                  showSearch={false}
                />
                <div className="flex justify-end">
                  <Button type="submit" size="sm" loading={navPending}>
                    Apply Filter
                  </Button>
                </div>
              </form>

              <Card padded={false} className="overflow-hidden border border-line bg-surface">
                <DataTable
                  columns={historyColumns}
                  rows={allRecords}
                  rowKey={(r) => String(r.id)}
                  caption="Reproduction History"
                  empty={<EmptyState compact title="No reproduction records found." />}
                />
                <AdminPager
                  basePath={basePath}
                  query={{ ...query, tab: "history" }}
                  page={reproResult.page}
                  lastPage={reproResult.lastPage}
                  total={reproResult.total}
                  perPage={15}
                />
              </Card>
            </div>
          )}
        </>
      )}
    </div>
  );
}
