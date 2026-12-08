"use client";

import { ArrowLeft, ArrowRightLeft, Pencil, Plus, QrCode, Trash2 } from "lucide-react";

import { AnimalQrTag } from "./animal-qr-tag";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useState, useTransition } from "react";

import { PhotoUploadControl } from "@/components/common/photo-upload";
import { Alert } from "@/components/ui/alert";
import { Button, buttonStyles } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useToast } from "@/components/ui/toast";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { InfoHint, ShortTerm, Tooltip } from "@/components/ui/tooltip";
import { RestronpStatusPill, statusToneForValue } from "@/features/admin/restronp-ui";
import type { AdminActionResult, AdminFarmRow } from "@/features/admin/types";
import { useTranslation } from "@/hooks/use-translation";
import { formatBusinessDate, formatNumber } from "@/lib/i18n/format";
import { cn } from "@/utils/cn";

import {
  changeAnimalStatusAction,
  createCalvingRecordAction,
  createHealthRecordAction,
  createReproductiveRecordAction,
  createVaccinationAction,
  deleteCalvingRecordAction,
  deleteHealthRecordAction,
  deleteReproductiveRecordAction,
  deleteVaccinationAction,
  issueAnimalQrAction,
  transferAnimalAction,
  updateCalvingRecordAction,
  updateHealthRecordAction,
  updateReproductiveRecordAction,
  updateVaccinationAction,
} from "./actions";
import type {
  AdminAnimalDetail,
  AdminAnimalOwnershipHistory,
  AdminAnimalProfileSummary,
  AdminAnimalRow,
  AdminAnimalStatusHistory,
  AdminCalvingRecord,
  AdminHealthRecord,
  AdminReproductiveRecord,
  AdminVaccination,
  AdminVaccinationSchedule,
} from "./types";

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
const reproEvents = [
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
const calfHealthConditions = ["healthy", "weak", "needs_care", "deceased"] as const;
const animalStatuses = ["active", "sold", "transferred", "deceased", "inactive"] as const;
const transferTypes = ["internal_move", "sale", "gift", "correction"] as const;

export function AnimalDetailsView({
  animal,
  profileSummary = null,
  healthRecords,
  vaccinations,
  vaccinationSchedules = [],
  reproductiveRecords,
  calvingRecords,
  statusHistory = [],
  ownershipHistory = [],
  farmAnimals = [],
  farms = [],
  routes = {
    animals: "/admin/animals",
    farms: "/admin/farms",
  },
  canEdit = true,
}: {
  animal: AdminAnimalDetail;
  profileSummary?: AdminAnimalProfileSummary | null;
  healthRecords: AdminHealthRecord[];
  vaccinations: AdminVaccination[];
  vaccinationSchedules?: AdminVaccinationSchedule[];
  reproductiveRecords: AdminReproductiveRecord[];
  calvingRecords: AdminCalvingRecord[];
  statusHistory?: AdminAnimalStatusHistory[];
  ownershipHistory?: AdminAnimalOwnershipHistory[];
  farmAnimals?: AdminAnimalRow[];
  farms?: AdminFarmRow[];
  routes?: { animals: string; farms: string };
  canEdit?: boolean;
}) {
  const { t, locale } = useTranslation();
  const router = useRouter();
  const toast = useToast();
  const [tab, setTab] = useState<
    "overview" | "feed" | "health" | "reproduction" | "milk" | "activity"
  >("overview");
  const [showHealthForm, setShowHealthForm] = useState(false);
  const [showVaxForm, setShowVaxForm] = useState(false);
  const [editingVaccination, setEditingVaccination] = useState<AdminVaccination | null>(
    null,
  );
  const [vaccineChoice, setVaccineChoice] = useState<string>("");
  const [customVaccineName, setCustomVaccineName] = useState("");
  const [vaccinationDate, setVaccinationDate] = useState(
    new Date().toISOString().slice(0, 10),
  );
  const [nextDueDate, setNextDueDate] = useState("");
  const [showReproForm, setShowReproForm] = useState(false);
  const [showCalvingForm, setShowCalvingForm] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [isPending, startTransition] = useTransition();
  const latestHealthRecord = healthRecords[0];
  const hasActiveHealthIssue =
    latestHealthRecord !== undefined &&
    ["illness", "injury", "treatment"].includes(
      latestHealthRecord.health_category ?? "",
    ) &&
    (!latestHealthRecord.next_checkup_date ||
      latestHealthRecord.next_checkup_date >= new Date().toISOString().slice(0, 10));

  const runAnimalAction =
    (
      action: (
        code: string,
        prev: AdminActionResult | null,
        fd: FormData,
      ) => Promise<AdminActionResult>,
      onSuccess?: () => void,
    ) =>
    async (prev: AdminActionResult | null, fd: FormData): Promise<AdminActionResult> => {
      const res = await action(animal.animal_code, prev, fd);
      if (res.success) {
        onSuccess?.();
        router.refresh();
      }
      return res;
    };

  const [editingHealthRecord, setEditingHealthRecord] = useState<AdminHealthRecord | null>(
    null,
  );
  const [healthState, healthAction, healthPending] = useActionState<
    AdminActionResult<AdminHealthRecord> | null,
    FormData
  >(async (prev: AdminActionResult<AdminHealthRecord> | null, fd) => {
    const res = editingHealthRecord
      ? await updateHealthRecordAction(
          animal.animal_code,
          editingHealthRecord.id,
          prev,
          fd,
        )
      : ((await createHealthRecordAction(
          animal.animal_code,
          prev,
          fd,
        )) as AdminActionResult<AdminHealthRecord>);
    if (res.success) {
      setShowHealthForm(false);
      setEditingHealthRecord(null);
      router.refresh();
    }
    return res;
  }, null);
  const [healthDeletePending, startHealthDelete] = useTransition();

  const [pendingHealthDelete, setPendingHealthDelete] = useState<AdminHealthRecord | null>(null);

  const confirmDeleteHealthRecord = () => {
    if (!pendingHealthDelete) return;
    const record = pendingHealthDelete;
    startHealthDelete(async () => {
      const res = await deleteHealthRecordAction(animal.animal_code, record.id);
      setFeedback({ ok: res.success, text: res.message });
      if (res.success) {
        if (editingHealthRecord?.id === record.id) {
          setEditingHealthRecord(null);
          setShowHealthForm(false);
        }
        toast.success(res.message);
        router.refresh();
      } else {
        toast.error(res.message);
      }
      setPendingHealthDelete(null);
    });
  };

  const [vaxState, vaxAction, vaxPending] = useActionState<
    AdminActionResult<AdminVaccination> | null,
    FormData
  >(async (prev, fd) => {
    const res = editingVaccination
      ? await updateVaccinationAction(animal.animal_code, editingVaccination.id, prev, fd)
      : await createVaccinationAction(animal.animal_code, prev, fd);
    if (res.success) {
      setShowVaxForm(false);
      setEditingVaccination(null);
      router.refresh();
    }
    return res as AdminActionResult<AdminVaccination>;
  }, null);
  const [vaxDeletePending, startVaxDelete] = useTransition();

  const [editingReproRecord, setEditingReproRecord] =
    useState<AdminReproductiveRecord | null>(null);
  const [reproState, reproAction, reproPending] = useActionState<
    AdminActionResult<AdminReproductiveRecord> | null,
    FormData
  >(async (prev: AdminActionResult<AdminReproductiveRecord> | null, fd) => {
    const res = editingReproRecord
      ? await updateReproductiveRecordAction(
          animal.animal_code,
          editingReproRecord.id,
          prev,
          fd,
        )
      : ((await createReproductiveRecordAction(
          animal.animal_code,
          prev,
          fd,
        )) as AdminActionResult<AdminReproductiveRecord>);
    if (res.success) {
      setShowReproForm(false);
      setEditingReproRecord(null);
      router.refresh();
    }
    return res;
  }, null);
  const [reproDeletePending, startReproDelete] = useTransition();

  const [pendingReproDelete, setPendingReproDelete] = useState<AdminReproductiveRecord | null>(null);

  const confirmDeleteReproRecord = () => {
    if (!pendingReproDelete) return;
    const record = pendingReproDelete;
    startReproDelete(async () => {
      const res = await deleteReproductiveRecordAction(animal.animal_code, record.id);
      setFeedback({ ok: res.success, text: res.message });
      if (res.success) {
        if (editingReproRecord?.id === record.id) {
          setEditingReproRecord(null);
          setShowReproForm(false);
        }
        toast.success(res.message);
        router.refresh();
      } else {
        toast.error(res.message);
      }
      setPendingReproDelete(null);
    });
  };

  const [editingCalvingRecord, setEditingCalvingRecord] =
    useState<AdminCalvingRecord | null>(null);
  const [calvingState, calvingAction, calvingPending] = useActionState<
    AdminActionResult | null,
    FormData
  >(async (prev: AdminActionResult | null, fd) => {
    const res = editingCalvingRecord
      ? await updateCalvingRecordAction(
          animal.animal_code,
          editingCalvingRecord.id,
          prev,
          fd,
        )
      : await createCalvingRecordAction(animal.animal_code, prev, fd);
    if (res.success) {
      setShowCalvingForm(false);
      setEditingCalvingRecord(null);
      router.refresh();
    }
    return res;
  }, null);
  const [calvingDeletePending, startCalvingDelete] = useTransition();

  const [pendingCalvingDelete, setPendingCalvingDelete] = useState<AdminCalvingRecord | null>(null);

  const confirmDeleteCalvingRecord = () => {
    if (!pendingCalvingDelete) return;
    const record = pendingCalvingDelete;
    startCalvingDelete(async () => {
      const res = await deleteCalvingRecordAction(animal.animal_code, record.id);
      setFeedback({ ok: res.success, text: res.message });
      if (res.success) {
        if (editingCalvingRecord?.id === record.id) {
          setEditingCalvingRecord(null);
          setShowCalvingForm(false);
        }
        toast.success(res.message);
        router.refresh();
      } else {
        toast.error(res.message);
      }
      setPendingCalvingDelete(null);
    });
  };

  const [statusState, statusAction, statusPending] = useActionState(
    runAnimalAction(changeAnimalStatusAction),
    null,
  );

  const [transferState, transferAction, transferPending] = useActionState(
    runAnimalAction(transferAnimalAction),
    null,
  );

  const handleIssueQr = () => {
    setFeedback(null);
    startTransition(async () => {
      const res = await issueAnimalQrAction(animal.animal_code);
      setFeedback({ ok: res.success, text: res.message });
      if (res.success) router.refresh();
    });
  };

  const todayStr = new Date().toISOString().slice(0, 10);
  const feedRecords = profileSummary?.feed_records ?? [];
  const milkSummary = profileSummary?.milk;
  const milkRecent = milkSummary?.recent ?? [];
  const ownerFarmer = profileSummary?.ownership?.current_farm?.farmer ?? null;
  const breedingEvents = reproductiveRecords.filter((rec) =>
    ["insemination", "natural_service"].includes(rec.event_type ?? ""),
  );
  const baseModulePrefix = routes.animals.replace(/\/animals$/, "");

  const recalcNextDue = (vaccine: string, date: string) => {
    const schedule = vaccinationSchedules.find((item) => item.vaccine_name === vaccine);
    if (!schedule || !date) {
      setNextDueDate("");
      return;
    }

    const due = new Date(`${date}T00:00:00`);
    due.setDate(due.getDate() + schedule.interval_days);
    setNextDueDate(due.toISOString().slice(0, 10));
  };

  const openNewVaccination = () => {
    setEditingVaccination(null);
    setVaccineChoice(vaccinationSchedules[0]?.vaccine_name ?? "other");
    setCustomVaccineName("");
    setVaccinationDate(todayStr);
    setNextDueDate("");
    recalcNextDue(vaccinationSchedules[0]?.vaccine_name ?? "", todayStr);
    setShowVaxForm(true);
  };

  const startEditingVaccination = (vaccination: AdminVaccination) => {
    const scheduled = vaccinationSchedules.some(
      (item) => item.vaccine_name === vaccination.vaccine_name,
    );
    setEditingVaccination(vaccination);
    setVaccineChoice(scheduled ? vaccination.vaccine_name : "other");
    setCustomVaccineName(scheduled ? "" : vaccination.vaccine_name);
    setVaccinationDate(vaccination.vaccination_date ?? todayStr);
    setNextDueDate(vaccination.next_due_date ?? "");
    setShowVaxForm(true);
  };

  const [pendingVaxDelete, setPendingVaxDelete] = useState<AdminVaccination | null>(null);

  const confirmDeleteVaccination = () => {
    if (!pendingVaxDelete) return;
    const vaccination = pendingVaxDelete;

    startVaxDelete(async () => {
      const res = await deleteVaccinationAction(animal.animal_code, vaccination.id);
      setFeedback({ ok: res.success, text: res.message });
      if (res.success) {
        if (editingVaccination?.id === vaccination.id) {
          setEditingVaccination(null);
          setShowVaxForm(false);
        }
        toast.success(res.message);
        router.refresh();
      } else {
        toast.error(res.message);
      }
      setPendingVaxDelete(null);
    });
  };

  return (
    <div className="space-y-5 font-['Nunito',sans-serif]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Tooltip content="Back to animal list" position="bottom">
            <Link
              href={routes.animals}
              className={cn(
                buttonStyles({ variant: "ghost", size: "icon" }),
                "size-9 rounded-lg border border-line bg-surface text-muted hover:text-ink",
              )}
              aria-label={t("common.back")}
            >
              <ArrowLeft className="size-4" />
            </Link>
          </Tooltip>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-bold text-ink">
                {animal.animal_name || animal.animal_code}
              </h1>
              <span className="rounded border border-line bg-canvas px-2 py-0.5 font-mono text-xs text-muted">
                {animal.animal_code}
              </span>
              {animal.animal_status && (
                <RestronpStatusPill
                  label={animal.animal_status}
                  tone={statusToneForValue(animal.animal_status)}
                />
              )}
            </div>
            <p className="mt-0.5 text-xs text-muted">
              {ownerFarmer && (
                <>
                  <span>
                    Farmer: {ownerFarmer.full_name} ({ownerFarmer.farmer_code})
                  </span>
                  <span className="mx-1.5">·</span>
                </>
              )}
              {animal.farm ? (
                <Link
                  href={`${routes.farms}/${encodeURIComponent(animal.farm.farm_code)}`}
                  className="hover:text-brand-600 hover:underline"
                >
                  {animal.farm.farm_name} ({animal.farm.farm_code})
                </Link>
              ) : (
                t("admin.value.notSet")
              )}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {canEdit && !animal.active_qr_code && (
            <Tooltip content="Create a scannable QR code tag for this animal" position="bottom">
              <Button
                type="button"
                variant="secondary"
                disabled={isPending}
                onClick={handleIssueQr}
              >
                <QrCode className="mr-1.5 size-4" />
                Create QR Tag
              </Button>
            </Tooltip>
          )}
          {canEdit && (
            <Tooltip content="Edit this animal profile" position="bottom">
              <Link
                href={`/admin/animals/${encodeURIComponent(animal.animal_code)}/edit`}
                className="inline-flex items-center gap-1.5 rounded-control bg-brand-600 px-3.5 py-2 text-sm font-medium text-white transition-colors hover:bg-brand-700"
              >
                <Pencil className="size-4" />
                <span>{t("admin.actions.edit")}</span>
              </Link>
            </Tooltip>
          )}
        </div>
      </div>

      {feedback && (
        <Alert tone={feedback.ok ? "success" : "danger"}>{feedback.text}</Alert>
      )}

      <div className="flex flex-wrap gap-2 border-b border-line pb-2">
        {(
          [
            ["overview", "Overview"],
            ["feed", `Feed History (${feedRecords.length})`],
            [
              "health",
              `Health History (${healthRecords.length + vaccinations.length})`,
            ],
            [
              "reproduction",
              `Reproduction History (${reproductiveRecords.length + calvingRecords.length})`,
            ],
            ["milk", `Milk Production (${milkRecent.length})`],
            [
              "activity",
              `Activity History (${statusHistory.length + ownershipHistory.length})`,
            ],
          ] as const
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

      {tab === "overview" && (
        <div className="space-y-5">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Card className="border border-line bg-surface p-4">
              <div className="flex items-center gap-1.5">
                <p className="text-xs text-muted">Active Feed Plans</p>
                <InfoHint text="Current feed schedules running for this animal or its group" />
              </div>
              <p className="mt-1 text-xl font-bold text-ink">
                {formatNumber(feedRecords.filter((f) => !f.end_date).length, locale)}
              </p>
            </Card>
            <Card className="border border-line bg-surface p-4">
              <div className="flex items-center gap-1.5">
                <p className="text-xs text-muted">Health & Vaccines</p>
                <InfoHint text="Total checkups, treatments, and vaccine records logged" />
              </div>
              <p className="mt-1 text-xl font-bold text-ink">
                {formatNumber(healthRecords.length + vaccinations.length, locale)}
              </p>
            </Card>
            <Card className="border border-line bg-surface p-4">
              <div className="flex items-center gap-1.5">
                <p className="text-xs text-muted">Breeding & Births</p>
                <InfoHint text="Total heat, breeding, pregnancy, and calving logs" />
              </div>
              <p className="mt-1 text-xl font-bold text-ink">
                {formatNumber(reproductiveRecords.length + calvingRecords.length, locale)}
              </p>
            </Card>
            <Card className="border border-line bg-surface p-4">
              <div className="flex items-center gap-1.5">
                <p className="text-xs text-muted">
                  Milk (<ShortTerm text="30d" meaning="Last 30 days total milk" />)
                </p>
                <InfoHint text="Total milk recorded for this animal over the past 30 days" />
              </div>
              <p className="mt-1 text-xl font-bold text-brand-600">
                {formatNumber(milkSummary?.total_litres ?? 0, locale)} L
              </p>
            </Card>
          </div>

          <div className="grid gap-5 lg:grid-cols-3">
            <Card className="border border-line bg-surface p-6 lg:col-span-2 space-y-5">
            <PhotoUploadControl
              entity="animals"
              code={animal.animal_code}
              hasPhoto={animal.has_photo}
              alt={animal.animal_name || animal.animal_code}
            />

            <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 text-sm">
              <div>
                <dt className="text-xs text-muted">Farmer</dt>
                <dd className="mt-0.5 font-medium">
                  {ownerFarmer
                    ? `${ownerFarmer.full_name} (${ownerFarmer.farmer_code})`
                    : t("admin.value.notSet")}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Farm</dt>
                <dd className="mt-0.5 font-medium">
                  {animal.farm
                    ? `${animal.farm.farm_name} (${animal.farm.farm_code})`
                    : t("admin.value.notSet")}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted">{t("admin.columns.code")}</dt>
                <dd className="mt-0.5 font-mono font-medium">{animal.animal_code}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted">{t("admin.columns.tagNumber")}</dt>
                <dd className="mt-0.5 font-mono">
                  {animal.ear_tag_number ?? t("admin.value.notSet")}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted">{t("admin.columns.type")}</dt>
                <dd className="mt-0.5 capitalize">
                  {animal.animal_type_other ??
                    animal.animal_type_name ??
                    animal.animal_type ??
                    t("admin.value.notSet")}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted">{t("admin.columns.breed")}</dt>
                <dd className="mt-0.5">
                  {animal.breed
                    ? locale === "ne"
                      ? animal.breed.name_ne
                      : animal.breed.name_en
                    : t("admin.value.notSet")}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted">{t("admin.columns.gender")}</dt>
                <dd className="mt-0.5 capitalize">
                  {animal.gender ?? t("admin.value.notSet")}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted">{t("admin.columns.age")}</dt>
                <dd className="mt-0.5">
                  {animal.approximate_age_months !== null
                    ? `${formatNumber(animal.approximate_age_months, locale)} months`
                    : t("admin.value.notSet")}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Mother</dt>
                <dd className="mt-0.5 font-mono text-xs">
                  {animal.dam
                    ? `${animal.dam.animal_name || "Unnamed"} (${animal.dam.animal_code})`
                    : t("admin.value.notSet")}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted">{t("admin.columns.lactation")}</dt>
                <dd className="mt-0.5 capitalize">
                  {animal.lactation_status?.replace("_", " ") ?? t("admin.value.notSet")}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted">
                  <ShortTerm text="QR" meaning="Quick Response scannable animal tag" /> Code
                </dt>
                <dd className="mt-0.5 font-mono text-xs">
                  {animal.active_qr_code?.qr_identifier ?? t("admin.value.notSet")}
                </dd>
                {animal.active_qr_code?.qr_identifier && (
                  <div className="mt-3">
                    <AnimalQrTag
                      identifier={animal.active_qr_code.qr_identifier}
                      animalCode={animal.animal_code}
                      animalName={animal.animal_name}
                    />
                  </div>
                )}
              </div>
              <div>
                <dt className="text-xs text-muted">How Added</dt>
                <dd className="mt-0.5 capitalize">
                  {animal.acquisition_type?.replace(/_/g, " ") ?? t("admin.value.notSet")}
                  {animal.acquisition_date
                    ? ` · ${formatBusinessDate(animal.acquisition_date, locale)}`
                    : ""}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted">{t("admin.columns.registration")}</dt>
                <dd className="mt-0.5">
                  {animal.registration_date
                    ? formatBusinessDate(animal.registration_date, locale)
                    : t("admin.value.notSet")}
                </dd>
              </div>
              {animal.notes && (
                <div className="sm:col-span-2 lg:col-span-3">
                  <dt className="text-xs text-muted">{t("admin.columns.notes")}</dt>
                  <dd className="mt-1 rounded-control bg-canvas p-3 text-xs">
                    {animal.notes}
                  </dd>
                </div>
              )}
            </dl>
          </Card>

          <div className="space-y-4">
            <Card className="border border-line bg-surface p-5 space-y-3">
              <h2 className="text-sm font-bold text-ink">Change Animal Status</h2>
              {statusState && (
                <Alert tone={statusState.success ? "success" : "danger"}>
                  {statusState.message}
                </Alert>
              )}
              <form action={statusAction} className="space-y-2.5">
                <Select name="status" defaultValue={animal.animal_status ?? "active"}>
                  {animalStatuses.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </Select>
                <Input name="effective_date" type="date" defaultValue={todayStr} />
                <Input name="reason" placeholder="Reason (sold, deceased, etc.)" />
                <Button
                  type="submit"
                  size="sm"
                  loading={statusPending}
                  className="w-full"
                >
                  Update Status
                </Button>
              </form>
            </Card>

            <Card className="border border-line bg-surface p-5 space-y-3">
              <h2 className="flex items-center gap-1.5 text-sm font-bold text-ink">
                <ArrowRightLeft className="size-4 text-brand-600" />
                Transfer Farm
              </h2>
              {transferState && (
                <Alert tone={transferState.success ? "success" : "danger"}>
                  {transferState.message}
                </Alert>
              )}
              <form action={transferAction} className="space-y-2.5">
                <Select name="transfer_type" defaultValue="internal_move">
                  {transferTypes.map((tt) => (
                    <option key={tt} value={tt}>
                      {tt.replace("_", " ")}
                    </option>
                  ))}
                </Select>
                <Select name="new_farm_code" defaultValue="">
                  <option value="">Select destination farm...</option>
                  {farms
                    .filter((f) => f.farm_code !== animal.farm?.farm_code)
                    .map((f) => (
                      <option key={f.farm_code} value={f.farm_code}>
                        {f.farm_name} ({f.farm_code})
                      </option>
                    ))}
                </Select>
                <Input name="transfer_date" type="date" defaultValue={todayStr} />
                <Input name="reason" placeholder="Transfer reason" />
                <Button
                  type="submit"
                  size="sm"
                  variant="secondary"
                  loading={transferPending}
                  className="w-full"
                >
                  Transfer Animal
                </Button>
              </form>
            </Card>
          </div>
        </div>
        </div>
      )}

      {tab === "feed" && (
        <Card className="border border-line bg-surface p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-ink">Feed History</h2>
              <p className="text-xs text-muted">
                Direct animal rations and group feeding schedules linked to this animal.
              </p>
            </div>
            <Link
              href={`${baseModulePrefix}/feed?animal=${encodeURIComponent(animal.animal_code)}`}
              className={buttonStyles({ size: "sm", variant: "secondary" })}
            >
              Manage in Feed Module
            </Link>
          </div>

          {feedRecords.length === 0 ? (
            <p className="text-sm text-muted">No feed records logged for this animal yet.</p>
          ) : (
            <div className="space-y-2">
              {feedRecords.map((rec) => (
                <div
                  key={rec.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-control border border-line px-4 py-3 text-sm"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-ink">
                        {rec.product?.product_name ?? rec.feed_name_snapshot}
                      </span>
                      <span className="text-xs text-muted">
                        ({rec.feeding_scope === "group" && rec.animal_group
                          ? `Group: ${rec.animal_group.group_name}`
                          : "Direct ration"})
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-muted">
                      {rec.quantity} {rec.measurement_unit?.unit_symbol ?? ""}{" "}
                      {rec.quantity_period === "per_feeding" && rec.feeds_per_day
                        ? `(${rec.feeds_per_day}x/day)`
                        : "(per day)"}
                      {rec.quantity_per_day_base !== null
                        ? ` · Daily total: ${rec.quantity_per_day_base} ${rec.base_unit ?? ""}`
                        : ""}
                      {rec.category ? ` · ${rec.category.name_en || rec.category.name_ne}` : ""}
                      {rec.recorded_by ? ` · Recorded by: ${rec.recorded_by}` : ""}
                    </p>
                    {rec.notes && <p className="mt-1 text-xs text-muted">{rec.notes}</p>}
                  </div>
                  <div className="text-right text-xs text-muted">
                    <div>
                      {rec.start_date ? formatBusinessDate(rec.start_date, locale) : "—"}
                      {" → "}
                      {rec.end_date ? formatBusinessDate(rec.end_date, locale) : "Ongoing"}
                    </div>
                    {rec.farm_name && <div>{rec.farm_name}</div>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {tab === "health" && (
        <div className="space-y-5">
        <Card className="border border-line bg-surface p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-bold text-ink">
                {t("admin.animal.tab.health")}
              </h2>
              {hasActiveHealthIssue && (
                <RestronpStatusPill label="under_treatment" tone="amber" />
              )}
            </div>
            <Button
              type="button"
              size="sm"
              onClick={() => {
                if (showHealthForm) {
                  setShowHealthForm(false);
                  setEditingHealthRecord(null);
                } else {
                  setEditingHealthRecord(null);
                  setShowHealthForm(true);
                }
              }}
              className="bg-brand-600 text-white hover:bg-brand-700"
            >
              <Plus className="size-3.5" />
              <span>Add Health Record</span>
            </Button>
          </div>

          {healthState && (
            <Alert tone={healthState.success ? "success" : "danger"}>
              {healthState.message}
            </Alert>
          )}

          {showHealthForm && (
            <form
              key={editingHealthRecord?.id ?? "new-health-record"}
              action={healthAction}
              className="grid gap-3 rounded-control border border-line bg-canvas/40 p-4 sm:grid-cols-2"
            >
              <FormField label="Record Date" htmlFor="hr_date" required>
                <Input
                  id="hr_date"
                  name="record_date"
                  type="date"
                  required
                  defaultValue={editingHealthRecord?.record_date ?? todayStr}
                />
              </FormField>
              <FormField label="Category" htmlFor="hr_cat" required>
                <Select
                  id="hr_cat"
                  name="health_category"
                  defaultValue={editingHealthRecord?.health_category ?? "checkup"}
                >
                  {healthCategories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </Select>
              </FormField>
              <FormField label="Health Status" htmlFor="hr_status">
                <Select
                  id="hr_status"
                  name="health_status"
                  defaultValue={editingHealthRecord?.health_status ?? "under_treatment"}
                >
                  {healthStatuses.map((s) => (
                    <option key={s} value={s}>
                      {s.replace(/_/g, " ")}
                    </option>
                  ))}
                </Select>
              </FormField>
              <FormField label="Symptoms" htmlFor="hr_symp">
                <Input
                  id="hr_symp"
                  name="symptoms_observed"
                  defaultValue={editingHealthRecord?.symptoms_observed ?? ""}
                />
              </FormField>
              <FormField label="Diagnosis" htmlFor="hr_diag">
                <Input
                  id="hr_diag"
                  name="diagnosis"
                  defaultValue={editingHealthRecord?.diagnosis ?? ""}
                />
              </FormField>
              <FormField label="Treatment" htmlFor="hr_treat">
                <Input
                  id="hr_treat"
                  name="treatment"
                  defaultValue={editingHealthRecord?.treatment ?? ""}
                />
              </FormField>
              <FormField label="Medicine" htmlFor="hr_med">
                <Input
                  id="hr_med"
                  name="medicine_name"
                  defaultValue={editingHealthRecord?.medicine_name ?? ""}
                />
              </FormField>
              <FormField label="Veterinarian Name" htmlFor="hr_vet">
                <Input
                  id="hr_vet"
                  name="veterinarian_name"
                  defaultValue={editingHealthRecord?.veterinarian_name ?? ""}
                />
              </FormField>
              <FormField label="Veterinarian Contact" htmlFor="hr_vet_contact">
                <Input
                  id="hr_vet_contact"
                  name="veterinarian_contact"
                  dir="ltr"
                  defaultValue={editingHealthRecord?.veterinarian_contact ?? ""}
                />
              </FormField>
              <FormField label="Next Follow-up Date" htmlFor="hr_next">
                <Input
                  id="hr_next"
                  name="next_checkup_date"
                  type="date"
                  defaultValue={editingHealthRecord?.next_checkup_date ?? ""}
                />
              </FormField>
              <div className="sm:col-span-2">
                <FormField label="Notes" htmlFor="hr_notes">
                  <Textarea
                    id="hr_notes"
                    name="notes"
                    rows={2}
                    defaultValue={editingHealthRecord?.notes ?? ""}
                  />
                </FormField>
              </div>
              <div className="sm:col-span-2 flex justify-end gap-2">
                {editingHealthRecord && (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      setEditingHealthRecord(null);
                      setShowHealthForm(false);
                    }}
                  >
                    {t("common.cancel")}
                  </Button>
                )}
                <Button type="submit" size="sm" loading={healthPending}>
                  {editingHealthRecord ? "Save Changes" : t("common.save")}
                </Button>
              </div>
            </form>
          )}

          {healthRecords.length === 0 ? (
            <p className="text-sm text-muted">{t("admin.value.notSet")}</p>
          ) : (
            <div className="space-y-3">
              {healthRecords.map((rec) => (
                <div
                  key={rec.id}
                  className="rounded-control border border-line p-4 text-sm space-y-1"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-ink capitalize">
                      {rec.health_category ?? "General"} ·{" "}
                      {rec.diagnosis ?? rec.symptoms_observed ?? "Checkup"}
                    </span>
                    <div className="flex items-center gap-2">
                      {rec.health_status && rec.health_status !== "recovered" && (
                        <RestronpStatusPill
                          label={rec.health_status}
                          tone={statusToneForValue(rec.health_status)}
                        />
                      )}
                      <span className="text-xs text-muted">
                        {rec.record_date
                          ? formatBusinessDate(rec.record_date, locale)
                          : ""}
                      </span>
                      <Tooltip content="Edit health record">
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            setEditingHealthRecord(rec);
                            setShowHealthForm(true);
                          }}
                          aria-label="Edit health record"
                        >
                          <Pencil className="size-3.5" />
                        </Button>
                      </Tooltip>
                      <Tooltip content="Delete health record">
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          disabled={healthDeletePending}
                          onClick={() => setPendingHealthDelete(rec)}
                          aria-label="Delete health record"
                          className="text-rose-600 hover:text-rose-700"
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      </Tooltip>
                    </div>
                  </div>
                  {rec.symptoms_observed && (
                    <p className="text-xs text-muted">
                      Symptoms: {rec.symptoms_observed}
                    </p>
                  )}
                  {rec.treatment && (
                    <p className="text-xs text-muted">Treatment: {rec.treatment}</p>
                  )}
                  {(rec.medicine_name ||
                    rec.veterinarian_name ||
                    rec.veterinarian_contact ||
                    rec.next_checkup_date) && (
                    <p className="text-xs text-muted">
                      {rec.medicine_name ? `Medicine: ${rec.medicine_name}` : ""}
                      {rec.veterinarian_name ? ` · Vet: ${rec.veterinarian_name}` : ""}
                      {rec.veterinarian_contact ? ` (${rec.veterinarian_contact})` : ""}
                      {rec.next_checkup_date
                        ? ` · Next checkup: ${formatBusinessDate(rec.next_checkup_date, locale)}`
                        : ""}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="border border-line bg-surface p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-ink">
              Vaccination History ({vaccinations.length})
            </h2>
            <Button
              type="button"
              size="sm"
              onClick={() => {
                if (showVaxForm) {
                  setShowVaxForm(false);
                  setEditingVaccination(null);
                } else {
                  openNewVaccination();
                }
              }}
              className="bg-brand-600 text-white hover:bg-brand-700"
            >
              <Plus className="size-3.5" />
              <span>Add Vaccination</span>
            </Button>
          </div>

          {vaxState && (
            <Alert tone={vaxState.success ? "success" : "danger"}>
              {vaxState.message}
            </Alert>
          )}

          {showVaxForm && (
            <form
              key={editingVaccination?.id ?? "new-vaccination"}
              action={vaxAction}
              className="grid gap-3 rounded-control border border-line bg-canvas/40 p-4 sm:grid-cols-2"
            >
              <FormField label="Vaccine" htmlFor="vx_name" required>
                <Select
                  id="vx_name"
                  value={vaccineChoice}
                  onChange={(event) => {
                    setVaccineChoice(event.target.value);
                    setCustomVaccineName("");
                    recalcNextDue(event.target.value, vaccinationDate);
                  }}
                >
                  {vaccinationSchedules.map((schedule) => (
                    <option key={schedule.id} value={schedule.vaccine_name}>
                      {schedule.vaccine_name}
                    </option>
                  ))}
                  <option value="other">Other (specify)</option>
                </Select>
              </FormField>
              {vaccineChoice === "other" ? (
                <FormField label="Vaccine Name" htmlFor="vx_custom_name" required>
                  <Input
                    id="vx_custom_name"
                    name="vaccine_name"
                    required
                    value={customVaccineName}
                    onChange={(event) => setCustomVaccineName(event.target.value)}
                    placeholder="Enter vaccine name"
                  />
                </FormField>
              ) : (
                <input type="hidden" name="vaccine_name" value={vaccineChoice} />
              )}
              <FormField label="Vaccination Date" htmlFor="vx_date" required>
                <Input
                  id="vx_date"
                  name="vaccination_date"
                  type="date"
                  required
                  value={vaccinationDate}
                  onChange={(event) => {
                    setVaccinationDate(event.target.value);
                    recalcNextDue(vaccineChoice, event.target.value);
                  }}
                />
              </FormField>
              <FormField label="Next Due Date" htmlFor="vx_due">
                <Input
                  id="vx_due"
                  name="next_due_date"
                  type="date"
                  value={nextDueDate}
                  onChange={(event) => setNextDueDate(event.target.value)}
                />
                {nextDueDate && (
                  <p className="mt-1 text-[11px] text-muted">
                    Calculated from the vaccine schedule; you can override it.
                  </p>
                )}
              </FormField>
              <FormField label="Batch Number" htmlFor="vx_batch">
                <Input
                  id="vx_batch"
                  name="batch_number"
                  defaultValue={editingVaccination?.batch_number ?? ""}
                />
              </FormField>
              <FormField label="Administered By" htmlFor="vx_by">
                <Input
                  id="vx_by"
                  name="administered_by"
                  defaultValue={editingVaccination?.administered_by ?? ""}
                />
              </FormField>
              <FormField label="Notes" htmlFor="vx_notes">
                <Input
                  id="vx_notes"
                  name="notes"
                  defaultValue={editingVaccination?.notes ?? ""}
                />
              </FormField>
              <div className="sm:col-span-2 flex justify-end gap-2">
                {editingVaccination && (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      setEditingVaccination(null);
                      setShowVaxForm(false);
                    }}
                  >
                    {t("common.cancel")}
                  </Button>
                )}
                <Button type="submit" size="sm" loading={vaxPending}>
                  {editingVaccination ? "Save Changes" : t("common.save")}
                </Button>
              </div>
            </form>
          )}

          {vaccinations.length === 0 ? (
            <p className="text-sm text-muted">{t("admin.value.notSet")}</p>
          ) : (
            <div className="space-y-2">
              {vaccinations.map((v) => (
                <div
                  key={v.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-control border border-line px-4 py-3 text-sm"
                >
                  <div>
                    <p className="font-semibold text-ink">{v.vaccine_name}</p>
                    <p className="text-xs text-muted">
                      {v.vaccination_date
                        ? formatBusinessDate(v.vaccination_date, locale)
                        : ""}
                      {v.next_due_date
                        ? ` · Next due: ${formatBusinessDate(v.next_due_date, locale)}`
                        : ""}
                      {v.administered_by ? ` · By: ${v.administered_by}` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <RestronpStatusPill
                      label={
                        v.vaccination_status
                          ? v.vaccination_status
                          : v.is_due
                            ? "Due"
                            : "Completed"
                      }
                      tone={
                        v.vaccination_status === "overdue" || v.is_due
                          ? "amber"
                          : v.vaccination_status === "upcoming"
                            ? "sky"
                            : "emerald"
                      }
                    />
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => startEditingVaccination(v)}
                      aria-label={`Edit ${v.vaccine_name}`}
                    >
                      <Pencil className="size-3.5" />
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      disabled={vaxDeletePending}
                      onClick={() => setPendingVaxDelete(v)}
                      aria-label={`Delete ${v.vaccine_name}`}
                      className="text-rose-600 hover:text-rose-700"
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
        </div>
      )}

      {tab === "reproduction" && (
        <div className="space-y-5">
        <Card className="border border-line bg-surface p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-ink">
              {t("admin.animal.tab.reproduction")}
            </h2>
            <Button
              type="button"
              size="sm"
              onClick={() => {
                if (showReproForm) {
                  setShowReproForm(false);
                  setEditingReproRecord(null);
                } else {
                  setEditingReproRecord(null);
                  setShowReproForm(true);
                }
              }}
              className="bg-brand-600 text-white hover:bg-brand-700"
            >
              <Plus className="size-3.5" />
              <span>Add Reproduction Event</span>
            </Button>
          </div>

          {reproState && (
            <Alert tone={reproState.success ? "success" : "danger"}>
              {reproState.message}
            </Alert>
          )}

          {showReproForm && (
            <form
              key={editingReproRecord?.id ?? "new-repro-record"}
              action={reproAction}
              className="grid gap-3 rounded-control border border-line bg-canvas/40 p-4 sm:grid-cols-2"
            >
              <FormField label="Event Type" htmlFor="rp_type" required>
                <Select
                  id="rp_type"
                  name="event_type"
                  defaultValue={editingReproRecord?.event_type ?? "heat"}
                >
                  {reproEvents.map((ev) => (
                    <option key={ev} value={ev}>
                      {ev.replace(/_/g, " ")}
                    </option>
                  ))}
                </Select>
              </FormField>
              <FormField label="Event Date" htmlFor="rp_date" required>
                <Input
                  id="rp_date"
                  name="event_date"
                  type="date"
                  required
                  defaultValue={editingReproRecord?.event_date ?? todayStr}
                />
              </FormField>
              <FormField label="Pregnancy Status" htmlFor="rp_preg">
                <Select
                  id="rp_preg"
                  name="pregnancy_status"
                  defaultValue={editingReproRecord?.pregnancy_status ?? ""}
                >
                  <option value="">{t("admin.value.notSet")}</option>
                  {pregnancyStatuses.map((ps) => (
                    <option key={ps} value={ps}>
                      {ps}
                    </option>
                  ))}
                </Select>
              </FormField>
              <FormField label="Related Breeding" htmlFor="rp_bref">
                <Select
                  id="rp_bref"
                  name="breeding_reference_id"
                  defaultValue={
                    editingReproRecord?.breeding_reference_id
                      ? String(editingReproRecord.breeding_reference_id)
                      : ""
                  }
                >
                  <option value="">None</option>
                  {breedingEvents.map((b) => (
                    <option key={b.id} value={String(b.id)}>
                      #{b.id} · {b.event_type?.replace(/_/g, " ")} (
                      {b.event_date ? formatBusinessDate(b.event_date, locale) : ""})
                    </option>
                  ))}
                </Select>
              </FormField>
              <FormField label="Expected Calving Date" htmlFor="rp_ecd">
                <Input
                  id="rp_ecd"
                  name="expected_calving_date"
                  type="date"
                  defaultValue={editingReproRecord?.expected_calving_date ?? ""}
                />
              </FormField>
              <FormField label="Semen / Bull Details" htmlFor="rp_semen">
                <Input
                  id="rp_semen"
                  name="semen_or_bull_details"
                  defaultValue={editingReproRecord?.semen_or_bull_details ?? ""}
                />
              </FormField>
              <FormField label="Technician Name" htmlFor="rp_tech">
                <Input
                  id="rp_tech"
                  name="technician_name"
                  defaultValue={editingReproRecord?.technician_name ?? ""}
                />
              </FormField>
              <FormField label="Outcome" htmlFor="rp_out">
                <Input
                  id="rp_out"
                  name="outcome"
                  defaultValue={editingReproRecord?.outcome ?? ""}
                />
              </FormField>
              <FormField label="Notes" htmlFor="rp_notes">
                <Input
                  id="rp_notes"
                  name="notes"
                  defaultValue={editingReproRecord?.notes ?? ""}
                />
              </FormField>
              <div className="sm:col-span-2 flex justify-end gap-2">
                {editingReproRecord && (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      setEditingReproRecord(null);
                      setShowReproForm(false);
                    }}
                  >
                    {t("common.cancel")}
                  </Button>
                )}
                <Button type="submit" size="sm" loading={reproPending}>
                  {editingReproRecord ? "Save Changes" : t("common.save")}
                </Button>
              </div>
            </form>
          )}

          {reproductiveRecords.length === 0 ? (
            <p className="text-sm text-muted">{t("admin.value.notSet")}</p>
          ) : (
            <div className="space-y-2">
              {reproductiveRecords.map((r) => (
                <div
                  key={r.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-control border border-line px-4 py-3 text-sm"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="font-semibold capitalize text-ink">
                        {r.event_type?.replace(/_/g, " ") ?? "Event"}
                      </p>
                      {r.pregnancy_status && (
                        <RestronpStatusPill
                          label={r.pregnancy_status}
                          tone={r.pregnancy_status === "pregnant" ? "emerald" : "neutral"}
                        />
                      )}
                    </div>
                    <p className="text-xs text-muted">
                      {r.outcome ?? ""}
                      {r.semen_or_bull_details ? ` · ${r.semen_or_bull_details}` : ""}
                      {r.expected_calving_date
                        ? ` · Expected calving: ${formatBusinessDate(r.expected_calving_date, locale)}`
                        : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="text-xs text-muted">
                      {r.event_date ? formatBusinessDate(r.event_date, locale) : ""}
                    </span>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        setEditingReproRecord(r);
                        setShowReproForm(true);
                      }}
                      aria-label="Edit reproductive event"
                    >
                      <Pencil className="size-3.5" />
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      disabled={reproDeletePending}
                      onClick={() => setPendingReproDelete(r)}
                      aria-label="Delete reproductive event"
                      className="text-rose-600 hover:text-rose-700"
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="border border-line bg-surface p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-ink">
              Calving History ({calvingRecords.length})
            </h2>
            <Button
              type="button"
              size="sm"
              onClick={() => {
                if (showCalvingForm) {
                  setShowCalvingForm(false);
                  setEditingCalvingRecord(null);
                } else {
                  setEditingCalvingRecord(null);
                  setShowCalvingForm(true);
                }
              }}
              className="bg-brand-600 text-white hover:bg-brand-700"
            >
              <Plus className="size-3.5" />
              <span>Add Calving Record</span>
            </Button>
          </div>

          {calvingState && (
            <Alert tone={calvingState.success ? "success" : "danger"}>
              {calvingState.message}
            </Alert>
          )}

          {showCalvingForm && (
            <form
              key={editingCalvingRecord?.id ?? "new-calving-record"}
              action={calvingAction}
              className="grid gap-3 rounded-control border border-line bg-canvas/40 p-4 sm:grid-cols-2"
            >
              <FormField label="Calving Date" htmlFor="cv_date" required>
                <Input
                  id="cv_date"
                  name="calving_date"
                  type="date"
                  required
                  defaultValue={editingCalvingRecord?.calving_date ?? todayStr}
                />
              </FormField>
              <FormField label="Calving Number" htmlFor="cv_num">
                <Input
                  id="cv_num"
                  name="calving_number"
                  type="number"
                  min={1}
                  defaultValue={editingCalvingRecord?.calving_number ?? ""}
                />
              </FormField>
              <FormField label="Calving Type" htmlFor="cv_type">
                <Input
                  id="cv_type"
                  name="calving_type"
                  placeholder="Normal / Assisted"
                  defaultValue={editingCalvingRecord?.calving_type ?? ""}
                />
              </FormField>
              <FormField label="Calf (optional)" htmlFor="cv_calf">
                <Select
                  id="cv_calf"
                  name="calf_animal_id"
                  defaultValue={editingCalvingRecord?.calf?.animal_code ?? ""}
                >
                  <option value="">Not linked yet</option>
                  {farmAnimals.map((calf) => (
                    <option key={calf.animal_code} value={calf.animal_code}>
                      {calf.animal_name || calf.animal_code} ({calf.animal_code})
                    </option>
                  ))}
                </Select>
              </FormField>
              <FormField label="Outcome" htmlFor="cv_out" required>
                <Select
                  id="cv_out"
                  name="outcome"
                  defaultValue={editingCalvingRecord?.outcome ?? "live_birth"}
                >
                  {calvingOutcomes.map((o) => (
                    <option key={o} value={o}>
                      {o.replace(/_/g, " ")}
                    </option>
                  ))}
                </Select>
              </FormField>
              <FormField label="Calf Gender" htmlFor="cv_gender">
                <Select
                  id="cv_gender"
                  name="calf_gender"
                  defaultValue={editingCalvingRecord?.calf_gender ?? ""}
                >
                  <option value="">{t("admin.value.notSet")}</option>
                  {calfGenders.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </Select>
              </FormField>
              <FormField label="Calf Health Condition" htmlFor="cv_health">
                <Select
                  id="cv_health"
                  name="calf_health_condition"
                  defaultValue={editingCalvingRecord?.calf_health_condition ?? ""}
                >
                  <option value="">{t("admin.value.notSet")}</option>
                  {calfHealthConditions.map((h) => (
                    <option key={h} value={h}>
                      {h.replace(/_/g, " ")}
                    </option>
                  ))}
                </Select>
              </FormField>
              <div className="sm:col-span-2">
                <FormField label="Calf Details" htmlFor="cv_details">
                  <Input
                    id="cv_details"
                    name="calf_details"
                    placeholder="Weight, coat color, ear tag, or notes"
                    defaultValue={editingCalvingRecord?.calf_details ?? ""}
                  />
                </FormField>
              </div>
              <div className="sm:col-span-2">
                <FormField label="Complications / Notes" htmlFor="cv_comp">
                  <Input
                    id="cv_comp"
                    name="complications"
                    defaultValue={editingCalvingRecord?.complications ?? ""}
                  />
                </FormField>
              </div>
              <div className="sm:col-span-2 flex justify-end gap-2">
                {editingCalvingRecord && (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      setEditingCalvingRecord(null);
                      setShowCalvingForm(false);
                    }}
                  >
                    {t("common.cancel")}
                  </Button>
                )}
                <Button type="submit" size="sm" loading={calvingPending}>
                  {editingCalvingRecord ? "Save Changes" : t("common.save")}
                </Button>
              </div>
            </form>
          )}

          {calvingRecords.length === 0 ? (
            <p className="text-sm text-muted">{t("admin.value.notSet")}</p>
          ) : (
            <div className="space-y-2">
              {calvingRecords.map((c) => (
                <div
                  key={c.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-control border border-line px-4 py-3 text-sm"
                >
                  <div>
                    <p className="font-semibold text-ink">
                      #{c.calving_number ?? c.id} · {c.calving_type ?? "Normal"}
                      {c.calf
                        ? ` · Calf: ${c.calf.animal_name || c.calf.animal_code}`
                        : ""}
                    </p>
                    {(c.calf_gender || c.calf_health_condition || c.calf_details) && (
                      <p className="text-xs text-muted capitalize">
                        {[
                          c.calf_gender ? `Gender: ${c.calf_gender}` : "",
                          c.calf_health_condition
                            ? `Condition: ${c.calf_health_condition.replace(/_/g, " ")}`
                            : "",
                          c.calf_details ?? "",
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    )}
                    {c.complications && (
                      <p className="text-xs text-rose-600">{c.complications}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    {c.outcome && (
                      <RestronpStatusPill
                        label={c.outcome}
                        tone={statusToneForValue(c.outcome)}
                      />
                    )}
                    <span className="text-xs text-muted">
                      {c.calving_date ? formatBusinessDate(c.calving_date, locale) : ""}
                    </span>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        setEditingCalvingRecord(c);
                        setShowCalvingForm(true);
                      }}
                      aria-label="Edit calving record"
                    >
                      <Pencil className="size-3.5" />
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      disabled={calvingDeletePending}
                      onClick={() => setPendingCalvingDelete(c)}
                      aria-label="Delete calving record"
                      className="text-rose-600 hover:text-rose-700"
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
        </div>
      )}

      {tab === "milk" && (
        <div className="space-y-5">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Card className="border border-line bg-surface p-4">
              <div className="flex items-center gap-1.5">
                <p className="text-xs text-muted">
                  Total Milk (<ShortTerm text="30d" meaning="Last 30 days" />)
                </p>
                <InfoHint text="Total milk recorded over the past 30 days" />
              </div>
              <p className="mt-1 text-xl font-bold text-brand-600">
                {formatNumber(milkSummary?.total_litres ?? 0, locale)} L
              </p>
            </Card>
            <Card className="border border-line bg-surface p-4">
              <div className="flex items-center gap-1.5">
                <p className="text-xs text-muted">Days Recorded</p>
                <InfoHint text="Days with saved morning or evening milk entries" />
              </div>
              <p className="mt-1 text-xl font-bold text-ink">
                {formatNumber(milkSummary?.recorded_days ?? 0, locale)}
              </p>
            </Card>
            <Card className="border border-line bg-surface p-4">
              <div className="flex items-center gap-1.5">
                <p className="text-xs text-muted">Daily Average</p>
                <InfoHint text="Average milk per recorded day" />
              </div>
              <p className="mt-1 text-xl font-bold text-ink">
                {milkSummary?.average_per_recorded_day !== null &&
                milkSummary?.average_per_recorded_day !== undefined
                  ? `${formatNumber(milkSummary.average_per_recorded_day, locale)} L`
                  : "—"}
              </p>
            </Card>
            <Card className="border border-line bg-surface p-4">
              <div className="flex items-center gap-1.5">
                <p className="text-xs text-muted">Days Not Recorded</p>
                <InfoHint text="Days with no milk log in this 30-day window" />
              </div>
              <p className="mt-1 text-xl font-bold text-ink">
                {formatNumber(milkSummary?.missing_days ?? 0, locale)}
              </p>
            </Card>
          </div>

          <Card className="border border-line bg-surface p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-ink">
                  Recent Milk Production Records
                </h2>
                <p className="text-xs text-muted">
                  Individual morning and evening logs linked to this animal.
                </p>
              </div>
              <Link
                href={`${baseModulePrefix}/milk${animal.farm ? `?farm=${encodeURIComponent(animal.farm.farm_code)}&animal=${encodeURIComponent(animal.animal_code)}` : ""}`}
                className={buttonStyles({ size: "sm", variant: "secondary" })}
              >
                Manage in Milk Module
              </Link>
            </div>

            {milkRecent.length === 0 ? (
              <p className="text-sm text-muted">No milk production logs yet.</p>
            ) : (
              <div className="space-y-2">
                {milkRecent.map((m) => (
                  <div
                    key={m.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-control border border-line px-4 py-3 text-sm"
                  >
                    <div>
                      <p className="font-semibold capitalize text-ink">
                        {m.session ?? "Session"} ·{" "}
                        {m.quantity_litres !== null ? `${m.quantity_litres} L` : "—"}
                      </p>
                      <p className="text-xs text-muted">
                        {m.fat_percentage !== null ? `Fat: ${m.fat_percentage}%` : ""}
                        {m.snf_percentage !== null && (
                          <>
                            {" · "}
                            <ShortTerm
                              text="SNF"
                              meaning="Solids-Not-Fat (milk nutrition solids other than fat)"
                            />
                            {`: ${m.snf_percentage}%`}
                          </>
                        )}
                        {m.recorded_by ? ` · By: ${m.recorded_by}` : ""}
                        {m.notes ? ` · ${m.notes}` : ""}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {m.entry_status && m.entry_status !== "recorded" && (
                        <RestronpStatusPill
                          label={m.entry_status}
                          tone={statusToneForValue(m.entry_status)}
                        />
                      )}
                      <span className="text-xs text-muted">
                        {m.production_date
                          ? formatBusinessDate(m.production_date, locale)
                          : ""}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      {tab === "activity" && (
        <div className="space-y-5">
          <div className="grid gap-4 lg:grid-cols-2">
          <Card className="border border-line bg-surface p-5 space-y-3">
            <h2 className="text-sm font-bold text-ink">
              Ownership & Transfer History
            </h2>
            {ownershipHistory.length === 0 ? (
              <p className="text-sm text-muted">{t("admin.value.notSet")}</p>
            ) : (
              <div className="space-y-2">
                {ownershipHistory.map((h) => (
                  <div
                    key={h.id}
                    className="rounded-control border border-line px-3 py-2.5 text-sm"
                  >
                    <p className="font-medium text-ink capitalize">
                      {h.transfer_type?.replace("_", " ")} ·{" "}
                      {h.previous_farm ? `${h.previous_farm.farm_name} → ` : ""}
                      {h.new_farm?.farm_name ?? "External"}
                    </p>
                    <p className="text-xs text-muted">
                      {h.transfer_date ? formatBusinessDate(h.transfer_date, locale) : ""}
                      {h.reason ? ` · ${h.reason}` : ""}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card className="border border-line bg-surface p-5 space-y-3">
            <h2 className="text-sm font-bold text-ink">Status History</h2>
            {statusHistory.length === 0 ? (
              <p className="text-sm text-muted">{t("admin.value.notSet")}</p>
            ) : (
              <div className="space-y-2">
                {statusHistory.map((s) => (
                  <div
                    key={s.id}
                    className="rounded-control border border-line px-3 py-2.5 text-sm"
                  >
                    <p className="font-medium text-ink">
                      {s.previous_status ? `${s.previous_status} → ` : ""}
                      {s.new_status}
                    </p>
                    <p className="text-xs text-muted">
                      {s.effective_date
                        ? formatBusinessDate(s.effective_date, locale)
                        : ""}
                      {s.reason ? ` · ${s.reason}` : ""}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        <Card className="border border-line bg-surface p-5 space-y-3">
          <h2 className="text-sm font-bold text-ink">
            Combined Activity Log ({feedRecords.length + healthRecords.length + vaccinations.length + reproductiveRecords.length + calvingRecords.length + milkRecent.length})
          </h2>
          <div className="space-y-2">
            {[
              ...feedRecords.map((f) => ({
                id: `feed-${f.id}`,
                date: f.start_date ?? "",
                category: "Feed",
                title: f.product?.product_name ?? f.feed_name_snapshot,
                detail: `${f.quantity} ${f.measurement_unit?.unit_symbol ?? ""}${f.recorded_by ? ` · By ${f.recorded_by}` : ""}`,
              })),
              ...healthRecords.map((h) => ({
                id: `health-${h.id}`,
                date: h.record_date ?? "",
                category: "Health",
                title: h.diagnosis ?? h.health_category ?? "Health record",
                detail: `${h.health_status?.replace(/_/g, " ") ?? h.treatment ?? ""}${h.recorded_by ? ` · By ${h.recorded_by}` : ""}`,
              })),
              ...vaccinations.map((v) => ({
                id: `vax-${v.id}`,
                date: v.vaccination_date ?? "",
                category: "Vaccination",
                title: v.vaccine_name,
                detail: v.administered_by ? `By ${v.administered_by}` : "Recorded",
              })),
              ...reproductiveRecords.map((r) => ({
                id: `repro-${r.id}`,
                date: r.event_date ?? "",
                category: "Reproduction",
                title: r.event_type?.replace(/_/g, " ") ?? "Event",
                detail: r.outcome ?? r.pregnancy_status ?? r.semen_or_bull_details ?? "",
              })),
              ...calvingRecords.map((c) => ({
                id: `calving-${c.id}`,
                date: c.calving_date ?? "",
                category: "Calving",
                title: `Calving #${c.calving_number ?? c.id} (${c.outcome ?? ""})`,
                detail: c.calf_details ?? c.calving_type ?? "",
              })),
              ...milkRecent.map((m) => ({
                id: `milk-${m.id}`,
                date: m.production_date ?? "",
                category: "Milk",
                title: `${m.session ?? "Milk"}: ${m.quantity_litres ?? 0} L`,
                detail: m.entry_status?.replace(/_/g, " ") ?? "",
              })),
            ]
              .sort((a, b) => b.date.localeCompare(a.date))
              .slice(0, 30)
              .map((item) => (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-control border border-line px-3 py-2 text-xs"
                >
                  <div>
                    <span className="mr-2 rounded bg-canvas px-1.5 py-0.5 font-medium text-muted">
                      {item.category}
                    </span>
                    <span className="font-semibold capitalize text-ink">{item.title}</span>
                    {item.detail && <span className="text-muted"> · {item.detail}</span>}
                  </div>
                  <span className="text-muted">
                    {item.date ? formatBusinessDate(item.date, locale) : "—"}
                  </span>
                </div>
              ))}
          </div>
        </Card>
        </div>
      )}
      <ConfirmDialog
        open={pendingHealthDelete !== null}
        title="Delete this health record?"
        description="This permanently removes the health record. This cannot be undone."
        confirmLabel="Delete record"
        loading={healthDeletePending}
        onCancel={() => {
          if (!healthDeletePending) setPendingHealthDelete(null);
        }}
        onConfirm={confirmDeleteHealthRecord}
      />
      <ConfirmDialog
        open={pendingVaxDelete !== null}
        title="Delete this vaccination?"
        description="This permanently removes the vaccination record. This cannot be undone."
        confirmLabel="Delete record"
        loading={vaxDeletePending}
        onCancel={() => {
          if (!vaxDeletePending) setPendingVaxDelete(null);
        }}
        onConfirm={confirmDeleteVaccination}
      />
      <ConfirmDialog
        open={pendingReproDelete !== null}
        title="Delete this reproductive event?"
        description="This permanently removes the reproductive event. This cannot be undone."
        confirmLabel="Delete record"
        loading={reproDeletePending}
        onCancel={() => {
          if (!reproDeletePending) setPendingReproDelete(null);
        }}
        onConfirm={confirmDeleteReproRecord}
      />
      <ConfirmDialog
        open={pendingCalvingDelete !== null}
        title="Delete this calving record?"
        description="This permanently removes the calving record. This cannot be undone."
        confirmLabel="Delete record"
        loading={calvingDeletePending}
        onCancel={() => {
          if (!calvingDeletePending) setPendingCalvingDelete(null);
        }}
        onConfirm={confirmDeleteCalvingRecord}
      />
    </div>
  );
}
