"use client";

import {
  ArrowLeft,
  MapPin,
  PawPrint,
  Pencil,
  Plus,
  ShieldCheck,
  Users,
  Warehouse,
} from "lucide-react";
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
import type { AdminAnimalRow } from "@/features/admin/animals/types";
import { RestronpStatusPill, statusToneForValue } from "@/features/admin/restronp-ui";
import type {
  AdminActionResult,
  AdminFarmerAssignmentRow,
  AdminFarmerDetail,
  AdminFarmRow,
  AdminMembershipHistoryRow,
  AdminRegion,
  AdminStaffRow,
} from "@/features/admin/types";
import { dashboardLabel } from "@/features/dashboard/labels";
import { useTranslation } from "@/hooks/use-translation";
import { formatBusinessDate, formatDateTime, formatNumber } from "@/lib/i18n/format";
import { cn } from "@/utils/cn";

import {
  addFarmerAddressAction,
  approveChangeRequestAction,
  assignFarmerStaffAction,
  changeFarmerMembershipAction,
  deleteFarmerAddressAction,
  endFarmerAssignmentAction,
  rejectChangeRequestAction,
  updateFarmerAddressAction,
} from "./actions";
import type { AdminActivityLogEntry } from "@/features/admin/activity-log/types";
import type { AdminProfileChangeRequest } from "./data";
import { RegionPicker } from "./region-picker";

const membershipStatuses = [
  "pending",
  "active",
  "suspended",
  "inactive",
  "closed",
] as const;

export function FarmerDetailsView({
  farmer,
  membershipHistory,
  assignments,
  farms = [],
  animals = [],
  regions = [],
  staffOptions = [],
  changeRequests = [],
  activityEntries = [],
  canReviewChanges = false,
  routes = {
    farmers: "/admin/farmers",
    farms: "/admin/farms",
    animals: "/admin/animals",
  },
  canEdit = true,
}: {
  farmer: AdminFarmerDetail;
  membershipHistory: AdminMembershipHistoryRow[];
  assignments: AdminFarmerAssignmentRow[];
  farms?: AdminFarmRow[];
  animals?: AdminAnimalRow[];
  regions?: AdminRegion[];
  staffOptions?: AdminStaffRow[];
  changeRequests?: AdminProfileChangeRequest[];
  activityEntries?: AdminActivityLogEntry[];
  canReviewChanges?: boolean;
  routes?: { farmers: string; farms: string; animals: string };
  canEdit?: boolean;
}) {
  const { t, locale } = useTranslation();
  const router = useRouter();
  const [tab, setTab] = useState<
    | "overview"
    | "farms"
    | "animals"
    | "addresses"
    | "membership"
    | "staff"
    | "production"
    | "changes"
    | "activity"
  >("overview");
  const [reviewNote, setReviewNote] = useState("");
  const [reviewMsg, setReviewMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [reviewPending, startReview] = useTransition();

  const handleReview = (requestId: number, decision: "approve" | "reject") => {
    setReviewMsg(null);
    startReview(async () => {
      const action =
        decision === "approve" ? approveChangeRequestAction : rejectChangeRequestAction;
      const res = await action(farmer.farmer_code, requestId, reviewNote.trim() || undefined);
      setReviewMsg({ ok: res.success, text: res.message });
      if (res.success) {
        setReviewNote("");
        router.refresh();
      }
    });
  };
  const toast = useToast();
  const [pendingAddressDelete, setPendingAddressDelete] = useState<number | null>(null);
  const [nextStatus, setNextStatus] = useState(farmer.membership_status ?? "active");
  const [reason, setReason] = useState("");
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [isPending, startTransition] = useTransition();
  const [showAddAddress, setShowAddAddress] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState<number | null>(null);
  const [addressFeedback, setAddressFeedback] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);
  const [addressActionPending, startAddressAction] = useTransition();
  const [showAssignStaff, setShowAssignStaff] = useState(false);

  const [addrState, addrAction, addrPending] = useActionState(
    async (prev: AdminActionResult | null, fd: FormData) => {
      const res = await addFarmerAddressAction(farmer.farmer_code, prev, fd);
      if (res.success) {
        setShowAddAddress(false);
        router.refresh();
      }
      return res;
    },
    null,
  );

  const [assignState, assignAction, assignPending] = useActionState(
    async (prev: AdminActionResult | null, fd: FormData) => {
      const res = await assignFarmerStaffAction(farmer.farmer_code, prev, fd);
      if (res.success) {
        setShowAssignStaff(false);
        router.refresh();
      }
      return res;
    },
    null,
  );

  const handleMembershipUpdate = () => {
    setFeedback(null);
    startTransition(async () => {
      const res = await changeFarmerMembershipAction(
        farmer.farmer_code,
        nextStatus,
        reason,
      );
      setFeedback({ ok: res.success, text: res.message });
      if (res.success) {
        setReason("");
        router.refresh();
      }
    });
  };

  const handleUpdateAddress = (addressId: number, formData: FormData) => {
    setAddressFeedback(null);
    startAddressAction(async () => {
      const res = await updateFarmerAddressAction(
        farmer.farmer_code,
        addressId,
        null,
        formData,
      );
      setAddressFeedback({ ok: res.success, text: res.message });
      if (res.success) {
        setEditingAddressId(null);
        router.refresh();
      }
    });
  };

  const handleSetPrimaryAddress = (address: AdminFarmerDetail["addresses"][number]) => {
    if (!address.id) return;
    const formData = new FormData();
    formData.set("address_type", address.address_type ?? "home");
    formData.set("region_id", address.region?.id ? String(address.region.id) : "");
    formData.set("ward_number", address.ward_number ? String(address.ward_number) : "");
    formData.set("tole_or_village", address.tole_or_village ?? "");
    formData.set("address_details", address.address_details ?? "");
    formData.set("is_primary", "1");
    handleUpdateAddress(address.id, formData);
  };

  const confirmDeleteAddress = () => {
    if (pendingAddressDelete === null) return;
    const addressId = pendingAddressDelete;
    setAddressFeedback(null);
    startAddressAction(async () => {
      const res = await deleteFarmerAddressAction(farmer.farmer_code, addressId);
      setAddressFeedback({ ok: res.success, text: res.message });
      if (res.success) {
        setEditingAddressId(null);
        toast.success(res.message);
        router.refresh();
      } else {
        toast.error(res.message);
      }
      setPendingAddressDelete(null);
    });
  };

  const handleEndAssignment = (assignmentId: number) => {
    setFeedback(null);
    startTransition(async () => {
      const res = await endFarmerAssignmentAction(farmer.farmer_code, assignmentId);
      setFeedback({ ok: res.success, text: res.message });
      if (res.success) router.refresh();
    });
  };

  return (
    <div className="space-y-5 font-['Nunito',sans-serif]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            href={routes.farmers}
            className={cn(
              buttonStyles({ variant: "ghost", size: "icon" }),
              "size-9 rounded-lg border border-line bg-surface text-muted hover:text-ink",
            )}
            aria-label={t("common.back")}
          >
            <ArrowLeft className="size-4" />
          </Link>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-bold text-ink">{farmer.full_name}</h1>
              <span className="rounded border border-line bg-canvas px-2 py-0.5 font-mono text-xs text-muted">
                {farmer.farmer_code}
              </span>
              {farmer.membership_status && (
                <RestronpStatusPill
                  label={dashboardLabel(t, "membership", farmer.membership_status)}
                  tone={statusToneForValue(farmer.membership_status)}
                />
              )}
            </div>
            <p className="mt-0.5 text-xs text-muted">
              {t("admin.farmers.details")} · <span dir="ltr">{farmer.mobile}</span>
            </p>
          </div>
        </div>

        {canEdit && (
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/admin/farms/create?farmer=${encodeURIComponent(farmer.farmer_code)}`}
              className={cn(
                buttonStyles({ variant: "secondary", size: "sm" }),
                "rounded-control",
              )}
            >
              <Plus className="size-4" />
              <span>{t("admin.farms.newFarm")}</span>
            </Link>
            <Link
              href={`/admin/farmers/${encodeURIComponent(farmer.farmer_code)}/edit`}
              className="inline-flex items-center gap-1.5 rounded-control bg-brand-600 px-3.5 py-2 text-sm font-medium text-white transition-colors hover:bg-brand-700"
            >
              <Pencil className="size-4" />
              <span>{t("admin.actions.edit")}</span>
            </Link>
          </div>
        )}
      </div>

      {feedback && (
        <Alert tone={feedback.ok ? "success" : "danger"}>{feedback.text}</Alert>
      )}

      <div className="flex flex-wrap gap-2 border-b border-line pb-2">
        {(
          [
            ["overview", t("admin.farmer.tab.overview")],
            ["farms", `${t("admin.nav.farms")} (${farms.length})`],
            ["animals", `${t("admin.nav.animals")} (${animals.length})`],
            [
              "addresses",
              `${t("admin.farmer.tab.addresses")} (${farmer.addresses.length})`,
            ],
            ["membership", t("admin.farmer.tab.membership")],
            ["staff", `${t("admin.farmer.tab.staff")} (${assignments.length})`],
            ["production", t("admin.farmer.tab.production")],
            [
              "changes",
              `${t("admin.farmer.tab.changes")} (${changeRequests.filter((r) => r.status === "pending").length})`,
            ],
            ["activity", t("admin.farmer.tab.activity")],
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
        <div className="grid gap-5 lg:grid-cols-3">
          <Card className="border border-line bg-surface p-5 lg:col-span-2 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-4">
              <PhotoUploadControl
                entity="farmers"
                code={farmer.farmer_code}
                hasPhoto={farmer.has_photo}
                alt={farmer.full_name}
              />
              <span className="text-xs text-muted">
                {t("admin.settings.language")}:{" "}
                <strong className="text-ink uppercase">
                  {farmer.preferred_language ?? "ne"}
                </strong>
              </span>
            </div>

            <dl className="grid gap-4 sm:grid-cols-2 text-sm">
              <div>
                <dt className="text-xs text-muted">{t("admin.columns.code")}</dt>
                <dd className="mt-0.5 font-mono font-medium">{farmer.farmer_code}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted">{t("admin.columns.mobile")}</dt>
                <dd className="mt-0.5 font-mono" dir="ltr">
                  {farmer.mobile}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted">
                  {t("admin.columns.alternateMobile")}
                </dt>
                <dd className="mt-0.5 font-mono" dir="ltr">
                  {farmer.alternate_mobile ?? t("admin.value.notSet")}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted">{t("admin.columns.email")}</dt>
                <dd className="mt-0.5">{farmer.email ?? t("admin.value.notSet")}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted">{t("admin.columns.type")}</dt>
                <dd className="mt-0.5">
                  {farmer.farmer_type
                    ? dashboardLabel(t, "farmerType", farmer.farmer_type)
                    : t("admin.value.notSet")}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted">{t("admin.columns.registration")}</dt>
                <dd className="mt-0.5">
                  {farmer.registration_date
                    ? formatBusinessDate(farmer.registration_date, locale)
                    : t("admin.value.notSet")}
                </dd>
              </div>
              {farmer.notes && (
                <div className="sm:col-span-2">
                  <dt className="text-xs text-muted">{t("admin.columns.notes")}</dt>
                  <dd className="mt-1 rounded-lg bg-canvas p-3 text-xs leading-relaxed">
                    {farmer.notes}
                  </dd>
                </div>
              )}
            </dl>
          </Card>

          <Card className="border border-line bg-surface p-5">
            <div className="mb-3 flex items-center gap-2">
              <ShieldCheck className="size-4 text-brand-600" />
              <h2 className="text-sm font-bold text-ink">
                {t("admin.columns.membership")}
              </h2>
            </div>
            <div className="space-y-3">
              <Select
                value={nextStatus}
                onChange={(e) => setNextStatus(e.target.value)}
                aria-label={t("admin.columns.membership")}
              >
                {membershipStatuses.map((s) => (
                  <option key={s} value={s}>
                    {dashboardLabel(t, "membership", s)}
                  </option>
                ))}
              </Select>
              <input
                type="text"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder={t("admin.columns.reason")}
                className="w-full rounded-control border border-line-strong bg-surface px-3 py-2 text-sm text-ink focus:border-brand-600 focus:outline-none"
              />
              <Button
                type="button"
                disabled={isPending}
                onClick={handleMembershipUpdate}
                className="w-full bg-brand-600 text-white hover:bg-brand-700"
              >
                {isPending ? t("common.saving") : t("admin.actions.status")}
              </Button>
            </div>
          </Card>
        </div>
      )}

      {tab === "farms" && (
        <Card className="border border-line bg-surface p-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 text-sm font-bold text-ink">
              <Warehouse className="size-4 text-brand-600" />
              {t("admin.nav.farms")}
            </h2>
            {canEdit && (
              <Link
                href={`/admin/farms/create?farmer=${encodeURIComponent(farmer.farmer_code)}`}
                className="inline-flex items-center gap-1.5 rounded-control bg-brand-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-brand-700"
              >
                <Plus className="size-3.5" />
                <span>{t("admin.farms.newFarm")}</span>
              </Link>
            )}
          </div>
          {farms.length === 0 ? (
            <p className="text-sm text-muted">{t("admin.farms.empty")}</p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {farms.map((farm) => (
                <Link
                  key={farm.farm_code}
                  href={`${routes.farms}/${encodeURIComponent(farm.farm_code)}`}
                  className="block rounded-control border border-line p-4 transition-colors hover:border-brand-600"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold text-ink">{farm.farm_name}</p>
                      <p className="font-mono text-xs text-muted">{farm.farm_code}</p>
                    </div>
                    {farm.farm_status && (
                      <RestronpStatusPill
                        label={dashboardLabel(t, "farmStatus", farm.farm_status)}
                        tone={statusToneForValue(farm.farm_status)}
                      />
                    )}
                  </div>
                  <p className="mt-2 text-xs text-muted">
                    {farm.farm_type ? dashboardLabel(t, "farmType", farm.farm_type) : "—"}{" "}
                    ·{" "}
                    {farm.animals_count !== undefined
                      ? `${formatNumber(farm.animals_count, locale)} animals`
                      : ""}
                    {farm.land_area
                      ? ` · ${farm.land_area} ${farm.land_area_unit ?? ""}`
                      : ""}
                  </p>
                </Link>
              ))}
            </div>
          )}
        </Card>
      )}

      {tab === "animals" && (
        <Card className="border border-line bg-surface p-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 text-sm font-bold text-ink">
              <PawPrint className="size-4 text-brand-600" />
              {t("admin.nav.animals")}
            </h2>
            {canEdit && farms[0] && (
              <Link
                href={`/admin/animals/create?farm=${encodeURIComponent(farms[0].farm_code)}`}
                className="inline-flex items-center gap-1.5 rounded-control bg-brand-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-brand-700"
              >
                <Plus className="size-3.5" />
                <span>{t("admin.animals.newAnimal")}</span>
              </Link>
            )}
          </div>
          {animals.length === 0 ? (
            <p className="text-sm text-muted">{t("admin.animals.empty")}</p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {animals.map((a) => (
                <Link
                  key={a.animal_code}
                  href={`${routes.animals}/${encodeURIComponent(a.animal_code)}`}
                  className="block rounded-control border border-line p-3.5 transition-colors hover:border-brand-600"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-ink">
                      {a.animal_name || a.animal_code}
                    </span>
                    {a.animal_status && (
                      <RestronpStatusPill
                        label={a.animal_status}
                        tone={statusToneForValue(a.animal_status)}
                      />
                    )}
                  </div>
                  <p className="mt-1 text-xs text-muted">
                    {a.animal_code} ·{" "}
                    <span className="capitalize">
                      {a.animal_type_other ?? a.animal_type_name ?? a.animal_type ?? ""}
                    </span>
                    {a.farm ? ` · ${a.farm.farm_name}` : ""}
                  </p>
                </Link>
              ))}
            </div>
          )}
        </Card>
      )}

      {tab === "addresses" && (
        <Card className="border border-line bg-surface p-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 text-sm font-bold text-ink">
              <MapPin className="size-4 text-brand-600" />
              {t("admin.farmer.tab.addresses")}
            </h2>
            <Button
              type="button"
              size="sm"
              onClick={() => setShowAddAddress((v) => !v)}
              className="bg-brand-600 text-white hover:bg-brand-700"
            >
              <Plus className="size-3.5" />
              <span>Add Address</span>
            </Button>
          </div>

          {addrState && (
            <Alert tone={addrState.success ? "success" : "danger"}>
              {addrState.message}
            </Alert>
          )}
          {addressFeedback && (
            <Alert tone={addressFeedback.ok ? "success" : "danger"}>
              {addressFeedback.text}
            </Alert>
          )}

          {showAddAddress && (
            <form
              action={addrAction}
              className="grid gap-4 rounded-control border border-line bg-canvas/40 p-4 sm:grid-cols-2"
            >
              <FormField label="Address Type" htmlFor="addr_type">
                <Select id="addr_type" name="address_type" defaultValue="farm">
                  <option value="home">Home</option>
                  <option value="farm">Farm</option>
                  <option value="billing">Billing</option>
                </Select>
              </FormField>
              <FormField label="Tole / Village" htmlFor="addr_tole">
                <Input
                  id="addr_tole"
                  name="tole_or_village"
                  placeholder="e.g. Ward 4, Nala"
                />
              </FormField>
              <RegionPicker regions={regions} name="region_id" />
              <div className="sm:col-span-2 flex items-center justify-between">
                <label className="inline-flex items-center gap-2 text-xs text-ink">
                  <input type="checkbox" name="is_primary" value="1" />
                  <span>Primary address</span>
                </label>
                <Button type="submit" size="sm" loading={addrPending}>
                  {t("common.save")}
                </Button>
              </div>
            </form>
          )}

          {farmer.addresses.length === 0 ? (
            <p className="text-sm text-muted">{t("admin.value.notSet")}</p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {farmer.addresses.map((addr, i) => (
                <div
                  key={addr.id ?? i}
                  className="rounded-control border border-line p-3 text-sm"
                >
                  {editingAddressId === addr.id ? (
                    <form
                      action={(formData) => {
                        if (!addr.id) return;
                        handleUpdateAddress(addr.id, formData);
                      }}
                      className="space-y-3"
                    >
                      <div className="grid gap-3 sm:grid-cols-2">
                        <FormField label="Address Type" htmlFor={`addr_type_${addr.id}`}>
                          <Select
                            id={`addr_type_${addr.id}`}
                            name="address_type"
                            defaultValue={addr.address_type ?? "home"}
                          >
                            <option value="home">Home</option>
                            <option value="farm">Farm</option>
                            <option value="billing">Billing</option>
                          </Select>
                        </FormField>
                        <FormField
                          label="Tole / Village"
                          htmlFor={`addr_tole_${addr.id}`}
                        >
                          <Input
                            id={`addr_tole_${addr.id}`}
                            name="tole_or_village"
                            defaultValue={addr.tole_or_village ?? ""}
                          />
                        </FormField>
                      </div>
                      <RegionPicker
                        regions={regions}
                        name="region_id"
                        defaultRegionId={addr.region?.id ?? null}
                        defaultWardNumber={addr.ward_number ?? null}
                      />
                      <FormField
                        label="Address Details"
                        htmlFor={`addr_details_${addr.id}`}
                      >
                        <Input
                          id={`addr_details_${addr.id}`}
                          name="address_details"
                          defaultValue={addr.address_details ?? ""}
                        />
                      </FormField>
                      <label className="inline-flex items-center gap-2 text-xs text-ink">
                        <input
                          type="checkbox"
                          name="is_primary"
                          value="1"
                          defaultChecked={addr.is_primary}
                        />
                        <span>Primary address</span>
                      </label>
                      <div className="flex justify-end gap-2">
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => setEditingAddressId(null)}
                        >
                          {t("common.cancel")}
                        </Button>
                        <Button type="submit" size="sm" loading={addressActionPending}>
                          {t("common.save")}
                        </Button>
                      </div>
                    </form>
                  ) : (
                    <>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-ink">
                          {addr.tole_or_village || t("admin.value.notSet")}
                        </span>
                        <div className="flex items-center gap-1.5">
                          {addr.address_type && (
                            <RestronpStatusPill
                              label={addr.address_type}
                              tone="neutral"
                            />
                          )}
                          {addr.is_primary && (
                            <RestronpStatusPill label="Primary" tone="emerald" />
                          )}
                        </div>
                      </div>
                      <p className="mt-1 text-xs text-muted">
                        {addr.ward_number ? `Ward ${addr.ward_number} · ` : ""}
                        {addr.region
                          ? locale === "ne"
                            ? `${addr.region.name_ne} (${addr.region.level})`
                            : `${addr.region.name_en} (${addr.region.level})`
                          : t("admin.value.notSet")}
                      </p>
                      {addr.address_details && (
                        <p className="mt-1 text-xs text-subtle">{addr.address_details}</p>
                      )}
                      <div className="mt-3 flex flex-wrap gap-2 border-t border-line pt-2">
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => setEditingAddressId(addr.id ?? null)}
                        >
                          Edit
                        </Button>
                        {!addr.is_primary && (
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            disabled={addressActionPending}
                            onClick={() => handleSetPrimaryAddress(addr)}
                          >
                            Set primary
                          </Button>
                        )}
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          disabled={addressActionPending}
                          onClick={() => addr.id && setPendingAddressDelete(addr.id)}
                          className="text-rose-600 hover:text-rose-700"
                        >
                          Delete
                        </Button>
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {tab === "membership" && (
        <Card className="border border-line bg-surface p-5">
          <h2 className="mb-4 text-sm font-bold text-ink">
            {t("admin.farmer.tab.membership")}
          </h2>
          {membershipHistory.length === 0 ? (
            <p className="text-sm text-muted">{t("admin.value.notSet")}</p>
          ) : (
            <div className="space-y-3">
              {membershipHistory.map((item) => {
                const prev = item.previous_status ?? item.old_status;
                return (
                  <div
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-control border border-line px-4 py-3 text-sm"
                  >
                    <div className="flex items-center gap-2">
                      {prev && (
                        <RestronpStatusPill
                          label={dashboardLabel(t, "membership", prev)}
                          tone="neutral"
                        />
                      )}
                      <span className="text-muted">→</span>
                      <RestronpStatusPill
                        label={dashboardLabel(t, "membership", item.new_status)}
                        tone={statusToneForValue(item.new_status)}
                      />
                      {item.reason && (
                        <span className="text-xs text-muted">· {item.reason}</span>
                      )}
                    </div>
                    <span className="text-xs text-muted">
                      {item.changed_at ? formatDateTime(item.changed_at, locale) : ""}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      )}

      {tab === "production" && (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card className="border border-line bg-surface p-5 space-y-3">
            <h2 className="text-sm font-bold text-ink">
              {t("admin.farmer.production.milkTitle")}
            </h2>
            <p className="text-xs text-muted">{t("admin.farmer.production.milkHint")}</p>
            <div className="flex flex-wrap gap-2">
              <Link
                href={`/admin/reports/milk?farmer_code=${encodeURIComponent(farmer.farmer_code)}`}
                className="rounded-control bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-700"
              >
                {t("admin.farmer.production.viewReport")}
              </Link>
            </div>
            {farms.length === 0 ? (
              <p className="text-sm text-muted">{t("admin.value.notSet")}</p>
            ) : (
              <ul className="divide-y divide-line">
                {farms.map((farm) => (
                  <li key={farm.farm_code} className="flex items-center justify-between gap-2 py-2">
                    <span className="text-sm font-medium text-ink">
                      {farm.farm_name}{" "}
                      <span className="font-mono text-[11px] text-muted">{farm.farm_code}</span>
                    </span>
                    <Link
                      href={`/admin/milk?farm=${encodeURIComponent(farm.farm_code)}`}
                      className="text-xs font-semibold text-brand-600 hover:underline"
                    >
                      {t("admin.farmer.production.openMilk")}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card className="border border-line bg-surface p-5 space-y-3">
            <h2 className="text-sm font-bold text-ink">
              {t("admin.farmer.production.feedTitle")}
            </h2>
            <p className="text-xs text-muted">{t("admin.farmer.production.feedHint")}</p>
            <div className="flex flex-wrap gap-2">
              <Link
                href={`/admin/reports/feed?farmer_code=${encodeURIComponent(farmer.farmer_code)}`}
                className="rounded-control bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-700"
              >
                {t("admin.farmer.production.viewReport")}
              </Link>
            </div>
            {farms.length === 0 ? (
              <p className="text-sm text-muted">{t("admin.value.notSet")}</p>
            ) : (
              <ul className="divide-y divide-line">
                {farms.map((farm) => (
                  <li key={farm.farm_code} className="flex items-center justify-between gap-2 py-2">
                    <span className="text-sm font-medium text-ink">
                      {farm.farm_name}{" "}
                      <span className="font-mono text-[11px] text-muted">{farm.farm_code}</span>
                    </span>
                    <Link
                      href={`/admin/feed?farm=${encodeURIComponent(farm.farm_code)}`}
                      className="text-xs font-semibold text-brand-600 hover:underline"
                    >
                      {t("admin.farmer.production.openFeed")}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      )}

      {tab === "changes" && (
        <Card className="border border-line bg-surface p-5 space-y-4">
          <h2 className="text-sm font-bold text-ink">
            {t("admin.farmer.tab.changes")}
          </h2>
          {reviewMsg && (
            <Alert tone={reviewMsg.ok ? "success" : "danger"}>{reviewMsg.text}</Alert>
          )}
          {changeRequests.length === 0 ? (
            <p className="text-sm text-muted">{t("admin.value.notSet")}</p>
          ) : (
            <div className="space-y-3">
              {changeRequests.map((request) => (
                <div
                  key={request.id}
                  className="rounded-control border border-line px-4 py-3 text-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-semibold capitalize text-ink">
                      {(request.field_name ?? "").replace(/_/g, " ")}
                    </p>
                    <RestronpStatusPill
                      label={request.status ?? t("admin.value.notSet")}
                      tone={statusToneForValue(request.status ?? "")}
                    />
                  </div>
                  <dl className="mt-2 grid gap-2 text-xs sm:grid-cols-2">
                    <div>
                      <dt className="text-muted">Current</dt>
                      <dd className="font-medium text-ink">{request.old_value ?? "—"}</dd>
                    </div>
                    <div>
                      <dt className="text-muted">Requested</dt>
                      <dd className="font-medium text-ink">{request.requested_value ?? "—"}</dd>
                    </div>
                  </dl>
                  {request.reason && (
                    <p className="mt-2 text-xs text-muted">Reason: {request.reason}</p>
                  )}
                  <p className="mt-1 text-[11px] text-muted">
                    {request.requested_by?.name ?? ""}
                    {request.created_at
                      ? ` · ${formatDateTime(request.created_at, locale)}`
                      : ""}
                    {request.reviewed_by?.name
                      ? ` · Reviewed by ${request.reviewed_by.name}`
                      : ""}
                    {request.review_note ? ` · ${request.review_note}` : ""}
                  </p>
                  {request.status === "pending" && canReviewChanges && (
                    <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-line pt-3">
                      <Input
                        value={reviewNote}
                        onChange={(e) => setReviewNote(e.target.value)}
                        placeholder={t("admin.support.resolutionSummary")}
                        className="min-w-0 flex-1"
                      />
                      <Button
                        type="button"
                        size="sm"
                        disabled={reviewPending}
                        onClick={() => handleReview(request.id, "approve")}
                        className="bg-brand-600 text-white hover:bg-brand-700"
                      >
                        Approve
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="danger"
                        disabled={reviewPending}
                        onClick={() => handleReview(request.id, "reject")}
                      >
                        Reject
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {tab === "activity" && (
        <Card className="border border-line bg-surface p-5 space-y-3">
          <h2 className="text-sm font-bold text-ink">
            {t("admin.farmer.tab.activity")}
          </h2>
          {activityEntries.length === 0 ? (
            <p className="text-sm text-muted">{t("admin.value.notSet")}</p>
          ) : (
            <ul className="divide-y divide-line">
              {activityEntries.map((entry) => (
                <li key={entry.id} className="flex flex-wrap items-start justify-between gap-2 py-2.5">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-ink">
                      {entry.description.replace(/_/g, " ")}
                    </p>
                    <p className="text-[11px] text-muted">
                      {[entry.log_name, entry.subject_type, entry.subject_id ? `#${entry.subject_id}` : null]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </div>
                  <span className="whitespace-nowrap text-[11px] text-muted">
                    {entry.created_at ? formatDateTime(entry.created_at, locale) : ""}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}

      {tab === "staff" && (
        <Card className="border border-line bg-surface p-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 text-sm font-bold text-ink">
              <Users className="size-4 text-brand-600" />
              {t("admin.farmer.tab.staff")}
            </h2>
            {staffOptions.length > 0 && (
              <Button
                type="button"
                size="sm"
                onClick={() => setShowAssignStaff((v) => !v)}
                className="bg-brand-600 text-white hover:bg-brand-700"
              >
                <Plus className="size-3.5" />
                <span>Assign Staff</span>
              </Button>
            )}
          </div>

          {assignState && (
            <Alert tone={assignState.success ? "success" : "danger"}>
              {assignState.message}
            </Alert>
          )}

          {showAssignStaff && (
            <form
              action={assignAction}
              className="grid gap-3 rounded-control border border-line bg-canvas/40 p-4 sm:grid-cols-3"
            >
              <FormField label="Staff Member" htmlFor="assign_staff_id" required>
                <Select id="assign_staff_id" name="staff_id" required defaultValue="">
                  <option value="" disabled>
                    {t("admin.value.notSet")}
                  </option>
                  {staffOptions.map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.user?.name ?? st.employee_code} ({st.employee_code})
                    </option>
                  ))}
                </Select>
              </FormField>
              <FormField label="Assignment Type" htmlFor="assign_type" required>
                <Select id="assign_type" name="assignment_type" defaultValue="field">
                  <option value="field">Field</option>
                  <option value="technical">Technical</option>
                  <option value="support">Support</option>
                </Select>
              </FormField>
              <FormField label="Remarks" htmlFor="assign_remarks">
                <Input
                  id="assign_remarks"
                  name="remarks"
                  placeholder="Primary field officer"
                />
              </FormField>
              <div className="sm:col-span-3 flex justify-end">
                <Button type="submit" size="sm" loading={assignPending}>
                  {t("common.save")}
                </Button>
              </div>
            </form>
          )}

          {assignments.length === 0 ? (
            <p className="text-sm text-muted">{t("admin.value.notSet")}</p>
          ) : (
            <div className="space-y-2">
              {assignments.map((assign) => {
                const isActive = assign.status === "active" || Boolean(assign.is_active);
                const staffName =
                  assign.staff?.name ??
                  assign.staff?.user?.name ??
                  assign.staff?.employee_code ??
                  `#${assign.id}`;
                const roleLabel =
                  assign.assignment_type ??
                  assign.role_on_farmer ??
                  t("admin.value.notSet");
                return (
                  <div
                    key={assign.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-control border border-line px-4 py-3 text-sm"
                  >
                    <div>
                      <p className="font-semibold text-ink">{staffName}</p>
                      <p className="text-xs capitalize text-muted">
                        {roleLabel}
                        {assign.start_date
                          ? ` · From ${formatBusinessDate(assign.start_date, locale)}`
                          : ""}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <RestronpStatusPill
                        label={isActive ? t("dash.userStatus.active") : "Ended"}
                        tone={isActive ? "emerald" : "neutral"}
                      />
                      {isActive && (
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          disabled={isPending}
                          onClick={() => handleEndAssignment(assign.id)}
                        >
                          End
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      )}
      <ConfirmDialog
        open={pendingAddressDelete !== null}
        title="Delete this address?"
        description="This permanently removes the farmer address. This cannot be undone."
        confirmLabel="Delete address"
        loading={addressActionPending}
        onCancel={() => {
          if (!addressActionPending) setPendingAddressDelete(null);
        }}
        onConfirm={confirmDeleteAddress}
      />
    </div>
  );
}
