"use client";

import { Pencil, Plus } from "lucide-react";
import Link from "next/link";
import { useActionState, useState, useTransition } from "react";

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
import {
  RestronpSnCell,
  RestronpStatusPill,
  statusToneForValue,
} from "@/features/admin/restronp-ui";
import type { AdminActionResult } from "@/features/admin/types";
import { useTranslation } from "@/hooks/use-translation";
import { formatBusinessDate } from "@/lib/i18n/format";
import { cn } from "@/utils/cn";

import {
  createBenefitAction,
  createLoyaltyLevelAction,
  createRecognitionAction,
  setRecognitionStatusAction,
  updateBenefitAction,
  updateLoyaltyLevelAction,
} from "./actions";
import type {
  AdminBenefit,
  AdminLoyaltyLevel,
  AdminRecognition,
} from "./types";

const benefitAvailabilities = ["all", "feedax", "non_feedax"] as const;
const recognitionTypes = ["story", "photo", "testimonial", "award"] as const;

export function LoyaltyManagementView({
  levels,
  benefits,
  recognitions = [],
  selectedFarmerCode = "",
  initialTab = "levels",
  canManage = false,
}: {
  levels: AdminLoyaltyLevel[];
  benefits: AdminBenefit[];
  recognitions?: AdminRecognition[];
  selectedFarmerCode?: string;
  initialTab?: "levels" | "benefits" | "recognition";
  canManage?: boolean;
}) {
  const { t, locale } = useTranslation();
  const toast = useToast();
  const [tab, setTab] = useState<"levels" | "benefits" | "recognition">(initialTab);
  const [showCreate, setShowCreate] = useState(false);
  const [editingLevel, setEditingLevel] = useState<AdminLoyaltyLevel | null>(null);
  const [editingBenefit, setEditingBenefit] = useState<AdminBenefit | null>(null);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const wrap =
    (
      action: (
        prev: AdminActionResult | null,
        fd: FormData,
      ) => Promise<AdminActionResult>,
      done: () => void,
    ) =>
    async (prev: AdminActionResult | null, fd: FormData) => {
      const res = await action(prev, fd);
      if (res.success) {
        done();
        toast.success(res.message);
      } else {
        toast.error(res.message);
      }
      return res;
    };

  const [levelState, levelAction, levelPending] = useActionState(
    wrap(createLoyaltyLevelAction, () => setShowCreate(false)),
    null,
  );

  const [editLevelState, editLevelAction, editLevelPending] = useActionState(
    wrap(updateLoyaltyLevelAction.bind(null, editingLevel?.id ?? 0), () =>
      setEditingLevel(null),
    ),
    null,
  );

  const [benefitState, benefitAction, benefitPending] = useActionState(
    wrap(createBenefitAction, () => setShowCreate(false)),
    null,
  );

  const [editBenefitState, editBenefitAction, editBenefitPending] = useActionState(
    wrap(updateBenefitAction.bind(null, editingBenefit?.id ?? 0), () =>
      setEditingBenefit(null),
    ),
    null,
  );

  const [recognitionState, recognitionAction, recognitionPending] = useActionState<
    AdminActionResult | null,
    FormData
  >(async (prev, fd) => {
    const res = await createRecognitionAction(selectedFarmerCode, prev, fd);
    if (res.success) {
      toast.success(res.message);
    } else {
      toast.error(res.message);
    }
    return res;
  }, null);
  const [statusPending, startStatus] = useTransition();

  const handleRecognitionStatus = (
    recognitionId: number,
    status: "approved" | "published" | "withdrawn",
  ) => {
    setFeedback(null);
    startStatus(async () => {
      const res = await setRecognitionStatusAction(
        selectedFarmerCode,
        recognitionId,
        status,
      );
      setFeedback({ ok: res.success, text: res.message });
      if (res.success) {
        toast.success(res.message);
      } else {
        toast.error(res.message);
      }
    });
  };

  const levelColumns: DataTableColumn<AdminLoyaltyLevel>[] = [
    { key: "sn", header: "S.N", cell: (r) => <RestronpSnCell value={r.id} /> },
    {
      key: "code",
      header: t("admin.columns.code"),
      cell: (r) => <span className="font-mono text-xs">{r.level_code}</span>,
    },
    {
      key: "name",
      header: t("admin.columns.level"),
      cell: (r) => (
        <div>
          <p className="font-semibold text-ink">
            {locale === "ne" ? r.name_ne : r.name_en}
          </p>
          <p className="text-[11px] text-muted">{locale === "ne" ? r.name_en : r.name_ne}</p>
        </div>
      ),
    },
    { key: "rank", header: "Rank", cell: (r) => r.rank_order },
    {
      key: "status",
      header: t("admin.columns.status"),
      cell: (r) => (
        <RestronpStatusPill
          label={r.is_active ? t("dash.userStatus.active") : t("dash.userStatus.inactive")}
          tone={r.is_active ? "emerald" : "neutral"}
        />
      ),
    },
    ...(canManage
      ? [
          {
            key: "actions",
            header: t("admin.columns.actions"),
            cell: (r: AdminLoyaltyLevel) => (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => {
                  setEditingLevel(r);
                  setShowCreate(false);
                }}
                aria-label={`Edit ${r.level_code}`}
              >
                <Pencil className="size-3.5" />
              </Button>
            ),
          },
        ]
      : []),
  ];

  const benefitColumns: DataTableColumn<AdminBenefit>[] = [
    { key: "sn", header: "S.N", cell: (r) => <RestronpSnCell value={r.id} /> },
    {
      key: "name",
      header: t("admin.columns.name"),
      cell: (r) => (
        <div>
          <p className="font-semibold text-ink">
            {locale === "ne" ? r.name_ne : r.name_en}
          </p>
          <p className="text-[11px] text-muted">{r.benefit_type ?? ""}</p>
        </div>
      ),
    },
    {
      key: "for",
      header: "Available For",
      cell: (r) => <span className="capitalize">{r.available_for ?? "all"}</span>,
    },
    {
      key: "dates",
      header: "Window",
      cell: (r) =>
        r.start_date
          ? `${formatBusinessDate(r.start_date, locale)} – ${r.end_date ? formatBusinessDate(r.end_date, locale) : "∞"}`
          : t("admin.value.notSet"),
    },
    {
      key: "status",
      header: t("admin.columns.status"),
      cell: (r) => (
        <RestronpStatusPill
          label={r.is_active ? t("dash.userStatus.active") : t("dash.userStatus.inactive")}
          tone={r.is_active ? "emerald" : "neutral"}
        />
      ),
    },
    ...(canManage
      ? [
          {
            key: "actions",
            header: t("admin.columns.actions"),
            cell: (r: AdminBenefit) => (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => {
                  setEditingBenefit(r);
                  setShowCreate(false);
                }}
                aria-label={`Edit ${r.name_en}`}
              >
                <Pencil className="size-3.5" />
              </Button>
            ),
          },
        ]
      : []),
  ];

  return (
    <div className="space-y-4 font-['Nunito',sans-serif]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-ink">{t("admin.loyalty.title")}</h1>
          <p className="text-xs text-muted">{t("admin.loyalty.description")}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/admin/farmers"
            className="text-xs font-semibold text-brand-600 hover:underline"
          >
            {t("admin.farmers.title")} →
          </Link>
          {canManage && tab !== "recognition" && (
            <Button
              type="button"
              onClick={() => {
                setShowCreate((value) => !value);
                setEditingLevel(null);
                setEditingBenefit(null);
              }}
              className="bg-brand-600 text-white hover:bg-brand-700"
            >
              <Plus className="mr-1.5 size-4" />
              {tab === "levels" ? "New Level" : "New Benefit"}
            </Button>
          )}
        </div>
      </div>

      {feedback && (
        <Alert tone={feedback.ok ? "success" : "danger"}>{feedback.text}</Alert>
      )}

      <div className="flex flex-wrap gap-2 border-b border-line pb-2">
        {(
          [
            ["levels", `${t("admin.loyalty.tabLevels")} (${levels.length})`],
            ["benefits", `${t("admin.loyalty.tabBenefits")} (${benefits.length})`],
            ["recognition", `${t("admin.loyalty.tabRecognition")}`],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => {
              setTab(key);
              setShowCreate(false);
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

      {showCreate && tab === "levels" && (
        <Card className="border border-line bg-surface p-5">
          {levelState && (
            <Alert tone={levelState.success ? "success" : "danger"} className="mb-4">
              {levelState.message}
            </Alert>
          )}
          <form action={levelAction} className="grid gap-4 sm:grid-cols-3">
            <FormField label={t("admin.columns.code")} htmlFor="level_code" required>
              <Input id="level_code" name="level_code" required placeholder="gold" />
            </FormField>
            <FormField label="Name (NE)" htmlFor="level_name_ne" required>
              <Input id="level_name_ne" name="name_ne" required />
            </FormField>
            <FormField label="Name (EN)" htmlFor="level_name_en">
              <Input id="level_name_en" name="name_en" />
            </FormField>
            <FormField label="Rank" htmlFor="level_rank" required>
              <Input id="level_rank" name="rank_order" type="number" min={1} required />
            </FormField>
            <FormField label="Description (EN)" htmlFor="level_desc_en">
              <Input id="level_desc_en" name="description_en" />
            </FormField>
            <FormField label="Description (NE)" htmlFor="level_desc_ne">
              <Input id="level_desc_ne" name="description_ne" />
            </FormField>
            <label className="inline-flex items-center gap-2 text-sm text-ink">
              <input type="checkbox" name="is_active" value="1" defaultChecked />
              <span>Active level</span>
            </label>
            <div className="sm:col-span-3 flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={() => setShowCreate(false)}>
                {t("common.cancel")}
              </Button>
              <Button
                type="submit"
                loading={levelPending}
                className="bg-brand-600 text-white hover:bg-brand-700"
              >
                {t("common.save")}
              </Button>
            </div>
          </form>
        </Card>
      )}

      {editingLevel && canManage && (
        <Card className="border border-line bg-surface p-5">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="text-sm font-bold text-ink">Edit · {editingLevel.level_code}</h2>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => setEditingLevel(null)}
            >
              {t("common.cancel")}
            </Button>
          </div>
          {editLevelState && !editLevelState.success && (
            <Alert tone="danger" className="mb-4">
              {editLevelState.message}
            </Alert>
          )}
          <form
            key={editingLevel.id}
            action={editLevelAction}
            className="grid gap-4 sm:grid-cols-3"
          >
            <FormField label={t("admin.columns.code")} htmlFor="edit_level_code" required>
              <Input
                id="edit_level_code"
                name="level_code"
                required
                defaultValue={editingLevel.level_code}
              />
            </FormField>
            <FormField label="Name (NE)" htmlFor="edit_level_ne" required>
              <Input
                id="edit_level_ne"
                name="name_ne"
                required
                defaultValue={editingLevel.name_ne}
              />
            </FormField>
            <FormField label="Name (EN)" htmlFor="edit_level_en">
              <Input
                id="edit_level_en"
                name="name_en"
                defaultValue={editingLevel.name_en}
              />
            </FormField>
            <FormField label="Rank" htmlFor="edit_level_rank" required>
              <Input
                id="edit_level_rank"
                name="rank_order"
                type="number"
                min={1}
                required
                defaultValue={editingLevel.rank_order}
              />
            </FormField>
            <FormField label="Description (EN)" htmlFor="edit_level_desc_en">
              <Input
                id="edit_level_desc_en"
                name="description_en"
                defaultValue={editingLevel.description_en ?? ""}
              />
            </FormField>
            <FormField label="Description (NE)" htmlFor="edit_level_desc_ne">
              <Input
                id="edit_level_desc_ne"
                name="description_ne"
                defaultValue={editingLevel.description_ne ?? ""}
              />
            </FormField>
            <label className="inline-flex items-center gap-2 text-sm text-ink">
              <input
                type="checkbox"
                name="is_active"
                value="1"
                defaultChecked={editingLevel.is_active}
              />
              <span>Active level</span>
            </label>
            <div className="sm:col-span-3 flex justify-end">
              <Button
                type="submit"
                loading={editLevelPending}
                className="bg-brand-600 text-white hover:bg-brand-700"
              >
                {t("common.save")}
              </Button>
            </div>
          </form>
        </Card>
      )}

      {showCreate && tab === "benefits" && (
        <Card className="border border-line bg-surface p-5">
          {benefitState && (
            <Alert tone={benefitState.success ? "success" : "danger"} className="mb-4">
              {benefitState.message}
            </Alert>
          )}
          <form action={benefitAction} className="grid gap-4 sm:grid-cols-3">
            <FormField label="Name (NE)" htmlFor="benefit_name_ne" required>
              <Input id="benefit_name_ne" name="name_ne" required />
            </FormField>
            <FormField label="Name (EN)" htmlFor="benefit_name_en">
              <Input id="benefit_name_en" name="name_en" />
            </FormField>
            <FormField label={t("admin.columns.type")} htmlFor="benefit_type" required>
              <Input id="benefit_type" name="benefit_type" required placeholder="discount" />
            </FormField>
            <FormField label="Available For" htmlFor="benefit_available">
              <Select id="benefit_available" name="available_for" defaultValue="all">
                {benefitAvailabilities.map((value) => (
                  <option key={value} value={value}>
                    {value.replace(/_/g, " ")}
                  </option>
                ))}
              </Select>
            </FormField>
            <FormField label="Start Date" htmlFor="benefit_start">
              <Input id="benefit_start" name="start_date" type="date" />
            </FormField>
            <FormField label="End Date" htmlFor="benefit_end">
              <Input id="benefit_end" name="end_date" type="date" />
            </FormField>
            <FormField label="Description (EN)" htmlFor="benefit_desc_en">
              <Input id="benefit_desc_en" name="description_en" />
            </FormField>
            <FormField label="Description (NE)" htmlFor="benefit_desc_ne">
              <Input id="benefit_desc_ne" name="description_ne" />
            </FormField>
            <label className="inline-flex items-center gap-2 text-sm text-ink">
              <input type="checkbox" name="is_active" value="1" defaultChecked />
              <span>Active benefit</span>
            </label>
            <div className="sm:col-span-3 flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={() => setShowCreate(false)}>
                {t("common.cancel")}
              </Button>
              <Button
                type="submit"
                loading={benefitPending}
                className="bg-brand-600 text-white hover:bg-brand-700"
              >
                {t("common.save")}
              </Button>
            </div>
          </form>
        </Card>
      )}

      {editingBenefit && canManage && (
        <Card className="border border-line bg-surface p-5">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="text-sm font-bold text-ink">Edit · {editingBenefit.name_en}</h2>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => setEditingBenefit(null)}
            >
              {t("common.cancel")}
            </Button>
          </div>
          {editBenefitState && !editBenefitState.success && (
            <Alert tone="danger" className="mb-4">
              {editBenefitState.message}
            </Alert>
          )}
          <form
            key={editingBenefit.id}
            action={editBenefitAction}
            className="grid gap-4 sm:grid-cols-3"
          >
            <FormField label="Name (NE)" htmlFor="edit_benefit_ne" required>
              <Input
                id="edit_benefit_ne"
                name="name_ne"
                required
                defaultValue={editingBenefit.name_ne}
              />
            </FormField>
            <FormField label="Name (EN)" htmlFor="edit_benefit_en">
              <Input
                id="edit_benefit_en"
                name="name_en"
                defaultValue={editingBenefit.name_en}
              />
            </FormField>
            <FormField label={t("admin.columns.type")} htmlFor="edit_benefit_type" required>
              <Input
                id="edit_benefit_type"
                name="benefit_type"
                required
                defaultValue={editingBenefit.benefit_type ?? ""}
              />
            </FormField>
            <FormField label="Available For" htmlFor="edit_benefit_available">
              <Select
                id="edit_benefit_available"
                name="available_for"
                defaultValue={editingBenefit.available_for ?? "all"}
              >
                {benefitAvailabilities.map((value) => (
                  <option key={value} value={value}>
                    {value.replace(/_/g, " ")}
                  </option>
                ))}
              </Select>
            </FormField>
            <FormField label="Start Date" htmlFor="edit_benefit_start">
              <Input
                id="edit_benefit_start"
                name="start_date"
                type="date"
                defaultValue={editingBenefit.start_date ?? ""}
              />
            </FormField>
            <FormField label="End Date" htmlFor="edit_benefit_end">
              <Input
                id="edit_benefit_end"
                name="end_date"
                type="date"
                defaultValue={editingBenefit.end_date ?? ""}
              />
            </FormField>
            <FormField label="Description (EN)" htmlFor="edit_benefit_desc_en">
              <Input
                id="edit_benefit_desc_en"
                name="description_en"
                defaultValue={editingBenefit.description_en ?? ""}
              />
            </FormField>
            <FormField label="Description (NE)" htmlFor="edit_benefit_desc_ne">
              <Input
                id="edit_benefit_desc_ne"
                name="description_ne"
                defaultValue={editingBenefit.description_ne ?? ""}
              />
            </FormField>
            <label className="inline-flex items-center gap-2 text-sm text-ink">
              <input
                type="checkbox"
                name="is_active"
                value="1"
                defaultChecked={editingBenefit.is_active}
              />
              <span>Active benefit</span>
            </label>
            <div className="sm:col-span-3 flex justify-end">
              <Button
                type="submit"
                loading={editBenefitPending}
                className="bg-brand-600 text-white hover:bg-brand-700"
              >
                {t("common.save")}
              </Button>
            </div>
          </form>
        </Card>
      )}

      {tab === "levels" && !editingLevel && !showCreate && (
        <Card padded={false} className="overflow-hidden border border-line bg-surface">
          <DataTable
            columns={levelColumns}
            rows={levels}
            rowKey={(r) => String(r.id)}
            caption={t("admin.loyalty.tabLevels")}
            empty={<EmptyState compact title={t("admin.loyalty.empty")} />}
          />
        </Card>
      )}

      {tab === "benefits" && !editingBenefit && !showCreate && (
        <Card padded={false} className="overflow-hidden border border-line bg-surface">
          <DataTable
            columns={benefitColumns}
            rows={benefits}
            rowKey={(r) => String(r.id)}
            caption={t("admin.loyalty.tabBenefits")}
            empty={<EmptyState compact title={t("admin.loyalty.empty")} />}
          />
        </Card>
      )}

      {tab === "recognition" && (
        <div className="space-y-4">
          <form
            action="/admin/loyalty"
            method="get"
            className="flex flex-wrap items-end gap-2.5"
          >
            <input type="hidden" name="tab" value="recognition" />
            <FormField label={t("admin.columns.farmerCode")} htmlFor="recognition_farmer">
              <Input
                id="recognition_farmer"
                name="farmer"
                defaultValue={selectedFarmerCode}
                placeholder="FMR-0001"
              />
            </FormField>
            <Button type="submit" size="sm">
              {t("admin.filters.apply")}
            </Button>
          </form>

          {!selectedFarmerCode ? (
            <Alert tone="info" title={t("admin.loyalty.tabRecognition")}>
              {t("admin.loyalty.recognitionHint")}
            </Alert>
          ) : (
            <>
              {canManage && (
                <Card className="border border-line bg-surface p-5">
                  {recognitionState && !recognitionState.success && (
                    <Alert tone="danger" className="mb-4">
                      {recognitionState.message}
                    </Alert>
                  )}
                  <form action={recognitionAction} className="grid gap-4 sm:grid-cols-3">
                    <FormField
                      label={t("admin.columns.type")}
                      htmlFor="recognition_type"
                      required
                    >
                      <Select
                        id="recognition_type"
                        name="recognition_type"
                        defaultValue="story"
                      >
                        {recognitionTypes.map((value) => (
                          <option key={value} value={value}>
                            {value}
                          </option>
                        ))}
                      </Select>
                    </FormField>
                    <FormField
                      label={t("admin.columns.subject")}
                      htmlFor="recognition_title"
                      required
                    >
                      <Input id="recognition_title" name="title" required />
                    </FormField>
                    <FormField
                      label={t("admin.columns.message")}
                      htmlFor="recognition_description"
                    >
                      <Input id="recognition_description" name="description" />
                    </FormField>
                    <div className="sm:col-span-3 flex justify-end">
                      <Button
                        type="submit"
                        loading={recognitionPending}
                        className="bg-brand-600 text-white hover:bg-brand-700"
                      >
                        {t("common.save")}
                      </Button>
                    </div>
                  </form>
                </Card>
              )}

              {recognitions.length === 0 ? (
                <Card>
                  <EmptyState compact title={t("admin.loyalty.recognitionEmpty")} />
                </Card>
              ) : (
                <div className="space-y-3">
                  {recognitions.map((recognition) => (
                    <Card key={recognition.id} className="space-y-2">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-semibold text-ink">{recognition.title}</p>
                          <p className="text-[11px] capitalize text-muted">
                            {recognition.recognition_type.replace(/_/g, " ")}
                          </p>
                        </div>
                        <RestronpStatusPill
                          label={recognition.publication_status}
                          tone={statusToneForValue(recognition.publication_status)}
                        />
                      </div>
                      {recognition.description && (
                        <p className="text-xs text-muted">{recognition.description}</p>
                      )}
                      {canManage && recognition.publication_status !== "published" && (
                        <div className="flex flex-wrap gap-2 border-t border-line pt-2">
                          {recognition.publication_status === "draft" && (
                            <Button
                              type="button"
                              size="sm"
                              variant="secondary"
                              disabled={statusPending}
                              onClick={() =>
                                handleRecognitionStatus(recognition.id, "approved")
                              }
                            >
                              {t("admin.loyalty.approve")}
                            </Button>
                          )}
                          <Button
                            type="button"
                            size="sm"
                            disabled={statusPending}
                            onClick={() =>
                              handleRecognitionStatus(recognition.id, "published")
                            }
                            className="bg-brand-600 text-white hover:bg-brand-700"
                          >
                            {t("admin.loyalty.publish")}
                          </Button>
                        </div>
                      )}
                      {canManage && recognition.publication_status === "published" && (
                        <div className="border-t border-line pt-2">
                          <Button
                            type="button"
                            size="sm"
                            variant="danger"
                            disabled={statusPending}
                            onClick={() =>
                              handleRecognitionStatus(recognition.id, "withdrawn")
                            }
                          >
                            {t("admin.loyalty.withdraw")}
                          </Button>
                        </div>
                      )}
                    </Card>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
