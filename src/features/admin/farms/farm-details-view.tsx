"use client";

import { ArrowLeft, PawPrint, Pencil, Plus, ShieldCheck, UsersRound } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useState, useTransition } from "react";

import { Alert } from "@/components/ui/alert";
import { Button, buttonStyles } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import type { AdminAnimalGroup, AdminAnimalRow } from "@/features/admin/animals/types";
import { adminAddressLabel } from "@/features/admin/format";
import { RestronpStatusPill, statusToneForValue } from "@/features/admin/restronp-ui";
import type {
  AdminActionResult,
  AdminFarmDetail,
  AdminUserRow,
} from "@/features/admin/types";
import { dashboardLabel } from "@/features/dashboard/labels";
import { useTranslation } from "@/hooks/use-translation";
import { formatBusinessDate, formatNumber } from "@/lib/i18n/format";
import { cn } from "@/utils/cn";

import {
  addAnimalGroupMemberAction,
  createAnimalGroupAction,
  grantFarmAccessAction,
  removeAnimalGroupMemberAction,
  revokeFarmAccessAction,
} from "./actions";

function SummaryGrid({ data }: { data: Record<string, unknown> | null }) {
  const { t } = useTranslation();
  if (!data) return <p className="text-sm text-muted">{t("admin.value.notSet")}</p>;

  const entries = Object.entries(data).filter(
    ([, val]) => val !== null && typeof val !== "object",
  );

  return (
    <dl className="grid gap-4 sm:grid-cols-3 text-sm">
      {entries.map(([key, value]) => (
        <div key={key} className="rounded-control border border-line bg-canvas/50 p-3">
          <dt className="text-xs text-muted capitalize">{key.replace(/_/g, " ")}</dt>
          <dd className="mt-1 font-semibold text-ink">{String(value)}</dd>
        </div>
      ))}
    </dl>
  );
}

export function FarmDetailsView({
  farm,
  animals = [],
  animalSummary,
  milkSummary,
  feedSummary,
  accessList,
  groups = [],
  userOptions = [],
  routes = {
    farms: "/admin/farms",
    farmers: "/admin/farmers",
    animals: "/admin/animals",
    milk: "/admin/milk",
    feed: "/admin/feed",
  },
  canEdit = true,
}: {
  farm: AdminFarmDetail;
  animals?: AdminAnimalRow[];
  animalSummary: Record<string, unknown> | null;
  milkSummary: Record<string, unknown> | null;
  feedSummary: Record<string, unknown> | null;
  accessList: Array<Record<string, unknown>>;
  groups?: AdminAnimalGroup[];
  userOptions?: AdminUserRow[];
  routes?: {
    farms: string;
    farmers: string | null;
    animals: string;
    milk: string;
    feed: string;
  };
  canEdit?: boolean;
}) {
  const { t, locale } = useTranslation();
  const router = useRouter();
  const [tab, setTab] = useState<
    "overview" | "animals" | "milk" | "feed" | "groups" | "access"
  >("overview");
  const [showGrant, setShowGrant] = useState(false);
  const [showGroupForm, setShowGroupForm] = useState(false);
  const [groupFeedback, setGroupFeedback] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);
  const [groupActionPending, startGroupAction] = useTransition();
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  const [groupState, groupAction, groupPending] = useActionState(
    async (prev: AdminActionResult | null, fd: FormData) => {
      const res = await createAnimalGroupAction(farm.farm_code, prev, fd);
      if (res.success) {
        setShowGroupForm(false);
        router.refresh();
      }
      return res;
    },
    null,
  );

  const handleAddGroupMember = (groupId: number, formData: FormData) => {
    setGroupFeedback(null);
    startGroupAction(async () => {
      const res = await addAnimalGroupMemberAction(farm.farm_code, groupId, formData);
      setGroupFeedback({ ok: res.success, text: res.message });
      if (res.success) router.refresh();
    });
  };

  const handleRemoveGroupMember = (groupId: number, memberId: number) => {
    setGroupFeedback(null);
    startGroupAction(async () => {
      const res = await removeAnimalGroupMemberAction(farm.farm_code, groupId, memberId);
      setGroupFeedback({ ok: res.success, text: res.message });
      if (res.success) router.refresh();
    });
  };

  const [grantState, grantAction, grantPending] = useActionState(
    async (prev: AdminActionResult | null, fd: FormData) => {
      const res = await grantFarmAccessAction(farm.farm_code, prev, fd);
      if (res.success) {
        setShowGrant(false);
        router.refresh();
      }
      return res;
    },
    null,
  );

  const handleRevoke = (accessId: number) => {
    setFeedback(null);
    startTransition(async () => {
      const res = await revokeFarmAccessAction(farm.farm_code, accessId);
      setFeedback({ ok: res.success, text: res.message });
      if (res.success) router.refresh();
    });
  };

  return (
    <div className="space-y-5 font-['Nunito',sans-serif]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            href={routes.farms}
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
              <h1 className="text-xl font-bold text-ink">{farm.farm_name}</h1>
              <span className="rounded border border-line bg-canvas px-2 py-0.5 font-mono text-xs text-muted">
                {farm.farm_code}
              </span>
              {farm.farm_status && (
                <RestronpStatusPill
                  label={dashboardLabel(t, "farmStatus", farm.farm_status)}
                  tone={statusToneForValue(farm.farm_status)}
                />
              )}
            </div>
            <p className="mt-0.5 text-xs text-muted">
              {farm.owner
                ? `${farm.owner.full_name} (${farm.owner.farmer_code})`
                : t("admin.value.notSet")}
            </p>
          </div>
        </div>

        {canEdit && (
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/admin/animals/create?farm=${encodeURIComponent(farm.farm_code)}`}
              className={cn(
                buttonStyles({ variant: "secondary", size: "sm" }),
                "rounded-control",
              )}
            >
              <Plus className="size-4" />
              <span>{t("admin.animals.newAnimal")}</span>
            </Link>
            <Link
              href={`/admin/farms/${encodeURIComponent(farm.farm_code)}/edit`}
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
            ["overview", t("admin.farm.tab.overview")],
            ["animals", `${t("admin.farm.tab.animals")} (${animals.length})`],
            ["milk", t("admin.farm.tab.milk")],
            ["feed", t("admin.farm.tab.feed")],
            ["groups", `Animal Groups (${groups.length})`],
            ["access", `${t("admin.farm.tab.access")} (${accessList.length})`],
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
        <Card className="border border-line bg-surface p-5">
          <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 text-sm">
            <div>
              <dt className="text-xs text-muted">{t("admin.columns.code")}</dt>
              <dd className="mt-0.5 font-mono font-medium">{farm.farm_code}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">{t("admin.columns.owner")}</dt>
              <dd className="mt-0.5">
                {farm.owner ? (
                  routes.farmers ? (
                    <Link
                      href={`${routes.farmers}/${encodeURIComponent(farm.owner.farmer_code)}`}
                      className="font-medium text-brand-600 hover:underline"
                    >
                      {farm.owner.full_name} ({farm.owner.farmer_code})
                    </Link>
                  ) : (
                    <span className="font-medium text-ink">
                      {farm.owner.full_name} ({farm.owner.farmer_code})
                    </span>
                  )
                ) : (
                  t("admin.value.notSet")
                )}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted">{t("admin.columns.type")}</dt>
              <dd className="mt-0.5">
                {farm.farm_type
                  ? dashboardLabel(t, "farmType", farm.farm_type)
                  : t("admin.value.notSet")}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Animals / Capacity</dt>
              <dd className="mt-0.5">
                {formatNumber(farm.animals_count ?? animals.length, locale)} /{" "}
                {farm.livestock_capacity !== null
                  ? formatNumber(farm.livestock_capacity, locale)
                  : t("admin.value.notSet")}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Farm Size / Area</dt>
              <dd className="mt-0.5">
                {farm.land_area !== null && farm.land_area !== undefined
                  ? `${formatNumber(farm.land_area, locale)} ${farm.land_area_unit ?? ""}`
                  : t("admin.value.notSet")}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted">{t("admin.columns.recordingMode")}</dt>
              <dd className="mt-0.5 capitalize">
                {farm.milk_recording_mode?.replace("_", " ") ?? t("admin.value.notSet")}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted">{t("admin.columns.location")}</dt>
              <dd className="mt-0.5">
                {adminAddressLabel(farm.address, locale) || t("admin.value.notSet")}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Contact</dt>
              <dd className="mt-0.5">
                {farm.contact_person || farm.contact_phone
                  ? `${farm.contact_person ?? ""} ${farm.contact_phone ?? ""}`.trim()
                  : t("admin.value.notSet")}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Registered</dt>
              <dd className="mt-0.5">
                {farm.created_at
                  ? formatBusinessDate(farm.created_at, locale)
                  : t("admin.value.notSet")}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted">{t("admin.columns.established")}</dt>
              <dd className="mt-0.5">
                {farm.established_date
                  ? formatBusinessDate(farm.established_date, locale)
                  : t("admin.value.notSet")}
              </dd>
            </div>
            {farm.notes && (
              <div className="sm:col-span-2 lg:col-span-3">
                <dt className="text-xs text-muted">{t("admin.columns.notes")}</dt>
                <dd className="mt-1 rounded-control bg-canvas p-3 text-xs leading-relaxed">
                  {farm.notes}
                </dd>
              </div>
            )}
          </dl>
        </Card>
      )}

      {tab === "animals" && (
        <Card className="border border-line bg-surface p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-sm font-bold text-ink">
              <PawPrint className="size-4 text-brand-600" />
              {t("admin.nav.animals")}
            </h2>
            {canEdit && (
              <Link
                href={`/admin/animals/create?farm=${encodeURIComponent(farm.farm_code)}`}
                className="inline-flex items-center gap-1.5 rounded-control bg-brand-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-brand-700"
              >
                <Plus className="size-3.5" />
                <span>{t("admin.animals.newAnimal")}</span>
              </Link>
            )}
          </div>

          <SummaryGrid data={animalSummary} />

          {animals.length === 0 ? (
            <p className="text-sm text-muted">{t("admin.animals.empty")}</p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 pt-2">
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
                    {a.breed
                      ? ` · ${locale === "ne" ? a.breed.name_ne : a.breed.name_en}`
                      : ""}
                  </p>
                </Link>
              ))}
            </div>
          )}
        </Card>
      )}

      {tab === "milk" && (
        <Card className="border border-line bg-surface p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-ink">
              {t("admin.farm.tab.milk")}
            </h2>
            <Link
              href={`${routes.milk}?farm=${encodeURIComponent(farm.farm_code)}`}
              className="text-xs font-medium text-brand-600 hover:underline"
            >
              Open in Milk Production →
            </Link>
          </div>
          <SummaryGrid data={milkSummary} />
        </Card>
      )}

      {tab === "feed" && (
        <Card className="border border-line bg-surface p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-ink">
              {t("admin.farm.tab.feed")}
            </h2>
            <Link
              href={`${routes.feed}?farm=${encodeURIComponent(farm.farm_code)}`}
              className="text-xs font-medium text-brand-600 hover:underline"
            >
              Open in Feed & Nutrition →
            </Link>
          </div>
          <SummaryGrid data={feedSummary} />
        </Card>
      )}

      {tab === "groups" && (
        <Card className="border border-line bg-surface p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-sm font-bold text-ink">
              <UsersRound className="size-4 text-brand-600" />
              Animal Groups
            </h2>
            <Button
              type="button"
              size="sm"
              onClick={() => setShowGroupForm((value) => !value)}
              className="bg-brand-600 text-white hover:bg-brand-700"
            >
              <Plus className="size-3.5" />
              New Group
            </Button>
          </div>

          {groupState && (
            <Alert tone={groupState.success ? "success" : "danger"}>
              {groupState.message}
            </Alert>
          )}
          {groupFeedback && (
            <Alert tone={groupFeedback.ok ? "success" : "danger"}>
              {groupFeedback.text}
            </Alert>
          )}

          {showGroupForm && (
            <form
              action={groupAction}
              className="grid gap-3 rounded-control border border-line bg-canvas/40 p-4 sm:grid-cols-2"
            >
              <FormField label="Group Name" htmlFor="group_name" required>
                <Input
                  id="group_name"
                  name="group_name"
                  required
                  placeholder="e.g. Milking cows"
                />
              </FormField>
              <FormField label="Description" htmlFor="group_description">
                <Input id="group_description" name="description" />
              </FormField>
              <div className="sm:col-span-2 flex justify-end">
                <Button type="submit" size="sm" loading={groupPending}>
                  {t("common.save")}
                </Button>
              </div>
            </form>
          )}

          {groups.length === 0 ? (
            <p className="text-sm text-muted">No animal groups yet.</p>
          ) : (
            <div className="space-y-3">
              {groups.map((group) => {
                const memberCodes = new Set(
                  (group.members ?? [])
                    .filter((member) => member.is_active)
                    .map((member) => member.animal?.animal_code)
                    .filter((code): code is string => Boolean(code)),
                );
                const availableAnimals = animals.filter(
                  (animal) => !memberCodes.has(animal.animal_code),
                );

                return (
                  <div
                    key={group.id}
                    className="rounded-control border border-line p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="font-semibold text-ink">{group.group_name}</p>
                        {group.description && (
                          <p className="text-xs text-muted">{group.description}</p>
                        )}
                      </div>
                      <RestronpStatusPill
                        label={`${memberCodes.size} active`}
                        tone={memberCodes.size > 0 ? "emerald" : "neutral"}
                      />
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {(group.members ?? [])
                        .filter((member) => member.is_active)
                        .map((member) => (
                          <span
                            key={member.id}
                            className="inline-flex items-center gap-1.5 rounded-full border border-line bg-canvas px-2.5 py-1 text-xs"
                          >
                            {member.animal?.animal_name || member.animal?.animal_code}
                            <button
                              type="button"
                              disabled={groupActionPending}
                              onClick={() => handleRemoveGroupMember(group.id, member.id)}
                              className="text-rose-600 hover:text-rose-700"
                              aria-label={`Remove ${member.animal?.animal_code ?? "animal"} from group`}
                            >
                              ×
                            </button>
                          </span>
                        ))}
                      {memberCodes.size === 0 && (
                        <span className="text-xs text-muted">No active members.</span>
                      )}
                    </div>

                    {availableAnimals.length > 0 && (
                      <form
                        action={(formData) => handleAddGroupMember(group.id, formData)}
                        className="flex flex-wrap items-end gap-2"
                      >
                        <Select
                          name="animal_code"
                          required
                          defaultValue=""
                          aria-label={`Add animal to ${group.group_name}`}
                          className="min-w-56"
                        >
                          <option value="" disabled>
                            Add animal...
                          </option>
                          {availableAnimals.map((animal) => (
                            <option key={animal.animal_code} value={animal.animal_code}>
                              {animal.animal_name || animal.animal_code} (
                              {animal.animal_code})
                            </option>
                          ))}
                        </Select>
                        <Button
                          type="submit"
                          size="sm"
                          variant="secondary"
                          loading={groupActionPending}
                        >
                          Add
                        </Button>
                      </form>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      )}

      {tab === "access" && (
        <Card className="border border-line bg-surface p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-sm font-bold text-ink">
              <ShieldCheck className="size-4 text-brand-600" />
              {t("admin.farm.tab.access")}
            </h2>
            {userOptions.length > 0 && (
              <Button
                type="button"
                size="sm"
                onClick={() => setShowGrant((v) => !v)}
                className="bg-brand-600 text-white hover:bg-brand-700"
              >
                <Plus className="size-3.5" />
                <span>Grant Access</span>
              </Button>
            )}
          </div>

          {grantState && (
            <Alert tone={grantState.success ? "success" : "danger"}>
              {grantState.message}
            </Alert>
          )}

          {showGrant && (
            <form
              action={grantAction}
              className="grid gap-3 rounded-control border border-line bg-canvas/40 p-4 sm:grid-cols-3"
            >
              <FormField label="User" htmlFor="access_user_id" required>
                <Select id="access_user_id" name="user_id" required defaultValue="">
                  <option value="" disabled>
                    {t("admin.value.notSet")}
                  </option>
                  {userOptions.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name} ({u.mobile})
                    </option>
                  ))}
                </Select>
              </FormField>
              <FormField label="Relationship" htmlFor="access_rel" required>
                <Select id="access_rel" name="relationship" defaultValue="worker">
                  <option value="owner">Owner</option>
                  <option value="spouse">Spouse</option>
                  <option value="son">Son</option>
                  <option value="daughter">Daughter</option>
                  <option value="parent">Parent</option>
                  <option value="sibling">Sibling</option>
                  <option value="worker">Worker</option>
                  <option value="other">Other</option>
                </Select>
              </FormField>
              <FormField label="Access Level" htmlFor="access_lvl" required>
                <Select id="access_lvl" name="access_level" defaultValue="entry_only">
                  <option value="full">Full</option>
                  <option value="entry_only">Entry Only</option>
                  <option value="view_only">View Only</option>
                </Select>
              </FormField>
              <div className="sm:col-span-3 flex justify-end">
                <Button type="submit" size="sm" loading={grantPending}>
                  {t("common.save")}
                </Button>
              </div>
            </form>
          )}

          {accessList.length === 0 ? (
            <p className="text-sm text-muted">{t("admin.value.notSet")}</p>
          ) : (
            <div className="space-y-2">
              {accessList.map((item, idx) => {
                const accessId = Number(item.id ?? 0);
                const userObj = (item.user ?? null) as {
                  name?: string;
                  mobile?: string;
                } | null;
                const active = Boolean(item.is_active ?? true);
                const rel = String(item.relationship ?? item.access_role ?? "member");
                const lvl = String(item.access_level ?? "");
                return (
                  <div
                    key={accessId || idx}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-control border border-line px-4 py-2.5 text-sm"
                  >
                    <div>
                      <p className="font-semibold text-ink">
                        {userObj?.name ?? `User #${idx + 1}`}
                      </p>
                      <p className="text-xs capitalize text-muted">
                        {rel} {lvl ? `· ${lvl.replace("_", " ")}` : ""}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <RestronpStatusPill
                        label={active ? t("dash.userStatus.active") : "Revoked"}
                        tone={active ? "emerald" : "neutral"}
                      />
                      {active && accessId > 0 && rel !== "owner" && (
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          disabled={isPending}
                          onClick={() => handleRevoke(accessId)}
                        >
                          Revoke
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
    </div>
  );
}
