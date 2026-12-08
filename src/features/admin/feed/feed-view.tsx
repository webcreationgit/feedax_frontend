"use client";

import { Eye, Pencil, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useActionState, useState, useTransition } from "react";

import { FarmerFarmAnimalPicker } from "@/components/common/farmer-farm-animal-picker";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import type { DataTableColumn } from "@/components/ui/data-table";
import { DataTable } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { SearchInput } from "@/components/ui/search-input";
import { Select } from "@/components/ui/select";
import { useToast } from "@/components/ui/toast";
import { InfoHint, ShortTerm, Tooltip } from "@/components/ui/tooltip";
import {
  AdminFilterField,
  AdminFilters,
  AdminPager,
  adminSelectClassName,
  useSoftFilterNavigation,
} from "@/features/admin/admin-ui";
import type { AdminAnimalGroup } from "@/features/admin/animals/types";
import type { LivestockPickerOptions } from "@/features/admin/picker-data";
import { RestronpSnCell, RestronpStatusPill } from "@/features/admin/restronp-ui";
import type { DisplayRuntimeSettings } from "@/features/admin/settings/types";
import type { AdminActionResult, AdminListResult } from "@/features/admin/types";
import { useTranslation } from "@/hooks/use-translation";
import { formatBusinessDate, formatNumber } from "@/lib/i18n/format";
import { cn } from "@/utils/cn";

import {
  createBrandAction,
  createFeedCategoryAction,
  createFeedProductAction,
  createFeedRecordAction,
  deleteFeedRecordAction,
  endFeedRecordAction,
  updateBrandAction,
  updateFeedCategoryAction,
  updateFeedProductAction,
  updateFeedRecordAction,
} from "./actions";
import type {
  AdminBrand,
  AdminFeedCategory,
  AdminFeedFilters,
  AdminFeedOverviewSummary,
  AdminFeedProduct,
  AdminFeedRecord,
  AdminMeasurementUnit,
} from "./types";

const categoryKinds = [
  "concentrate",
  "mineral",
  "supplement",
  "green_fodder",
  "dry_fodder",
  "traditional",
  "other",
] as const;

type FeedTabKey =
  | "dashboard"
  | "records"
  | "add"
  | "history"
  | "products"
  | "categories"
  | "brands"
  | "units";

export function FeedManagementView({
  productsResult,
  categories,
  brands = [],
  units,
  pickerOptions,
  farmGroups = [],
  selectedFarmerCode = "",
  selectedFarmCode = "",
  selectedAnimalCode = "",
  ongoingFilter = "",
  initialTab = "",
  overviewSummary = null,
  recordsResult = null,
  filters,
  query,
  basePath = "/admin/feed",
  allowCatalogManage = true,
  canWrite = true,
  displaySettings = null,
}: {
  productsResult: AdminListResult<AdminFeedProduct>;
  categories: AdminFeedCategory[];
  brands?: AdminBrand[];
  units: AdminMeasurementUnit[];
  pickerOptions: LivestockPickerOptions;
  farmGroups?: AdminAnimalGroup[];
  selectedFarmerCode?: string;
  selectedFarmCode?: string;
  selectedAnimalCode?: string;
  ongoingFilter?: string;
  initialTab?: string;
  overviewSummary?: AdminFeedOverviewSummary | null;
  recordsResult?: AdminListResult<AdminFeedRecord> | null;
  filters: AdminFeedFilters;
  query: Record<string, string>;
  basePath?: string;
  allowCatalogManage?: boolean;
  /** Recording, correcting and deleting feed is a write; false keeps it read-only. */
  canWrite?: boolean;
  displaySettings?: DisplayRuntimeSettings | null;
}) {
  const { t, locale } = useTranslation();
  const toast = useToast();
  const {
    isPending: navPending,
    handleSubmit,
  } = useSoftFilterNavigation(basePath);

  const allowCustomLocalFeed = displaySettings?.feed_allow_custom_local ?? true;
  const defaultUnitId =
    displaySettings?.feed_default_unit_id &&
    units.some((u) => u.id === displaySettings.feed_default_unit_id)
      ? String(displaySettings.feed_default_unit_id)
      : units[0]
        ? String(units[0].id)
        : "";
  const defaultPeriod = displaySettings?.feed_default_period ?? "per_feeding";
  const defaultMealsPerDay = String(displaySettings?.feed_default_meals_per_day ?? 2);

  const hasRecordFilter = Boolean(
    selectedFarmerCode || selectedFarmCode || selectedAnimalCode || ongoingFilter,
  );
  const resolvedInitialTab: FeedTabKey =
    initialTab === "history"
      ? "history"
      : initialTab === "add"
        ? "add"
        : initialTab === "records" || hasRecordFilter
          ? "records"
          : "dashboard";

  const [tab, setTab] = useState<FeedTabKey>(resolvedInitialTab);
  const [showCreate, setShowCreate] = useState(false);
  const [usageScope, setUsageScope] = useState<"farm" | "animal" | "group">(
    selectedAnimalCode ? "animal" : "animal",
  );
  const [selectedProductId, setSelectedProductId] = useState(
    !allowCustomLocalFeed && productsResult.status === "ok" && productsResult.rows[0]
      ? String(productsResult.rows[0].id)
      : "",
  );
  const [qtyInput, setQtyInput] = useState("2");
  const [qtyPeriod, setQtyPeriod] = useState<"per_day" | "per_feeding">(defaultPeriod);
  const [feedsPerDayInput, setFeedsPerDayInput] = useState(defaultMealsPerDay);
  const [selectedUnitId, setSelectedUnitId] = useState(defaultUnitId);
  const [viewingRecord, setViewingRecord] = useState<AdminFeedRecord | null>(null);
  const [editingProduct, setEditingProduct] = useState<AdminFeedProduct | null>(null);
  const [editingCategory, setEditingCategory] = useState<AdminFeedCategory | null>(null);
  const [editingBrand, setEditingBrand] = useState<AdminBrand | null>(null);
  const [editingRecord, setEditingRecord] = useState<AdminFeedRecord | null>(null);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [endingPending, startEndTransition] = useTransition();

  const wrapCreateAction =
    (
      action: (
        prev: AdminActionResult | null,
        fd: FormData,
      ) => Promise<AdminActionResult>,
    ) =>
    async (prev: AdminActionResult | null, fd: FormData): Promise<AdminActionResult> => {
      const res = await action(prev, fd);
      if (res.success) {
        setShowCreate(false);
        toast.success(res.message);
      } else {
        toast.error(res.message);
      }
      return res;
    };

  const [productState, productAction, productPending] = useActionState(
    wrapCreateAction(createFeedProductAction),
    null,
  );

  const [categoryState, categoryAction, categoryPending] = useActionState(
    wrapCreateAction(createFeedCategoryAction),
    null,
  );

  const [brandState, brandAction, brandPending] = useActionState(
    wrapCreateAction(createBrandAction),
    null,
  );

  const [recordState, recordAction, recordPending] = useActionState(
    wrapCreateAction(createFeedRecordAction),
    null,
  );

  const [editCategoryState, editCategoryAction, editCategoryPending] = useActionState(
    async (prev: AdminActionResult | null, fd: FormData): Promise<AdminActionResult> => {
      if (!editingCategory) {
        return { success: false, message: "Select a category to edit." };
      }

      const res = await updateFeedCategoryAction(editingCategory.id, prev, fd);
      if (res.success) {
        setEditingCategory(null);
        toast.success(res.message);
      } else {
        toast.error(res.message);
      }
      return res;
    },
    null,
  );

  const [editBrandState, editBrandAction, editBrandPending] = useActionState(
    async (prev: AdminActionResult | null, fd: FormData): Promise<AdminActionResult> => {
      if (!editingBrand) {
        return { success: false, message: "Select a brand to edit." };
      }

      const res = await updateBrandAction(editingBrand.id, prev, fd);
      if (res.success) {
        setEditingBrand(null);
        toast.success(res.message);
      } else {
        toast.error(res.message);
      }
      return res;
    },
    null,
  );

  const [editRecordState, editRecordAction, editRecordPending] = useActionState(
    async (prev: AdminActionResult | null, fd: FormData): Promise<AdminActionResult> => {
      if (!editingRecord?.farm_code) {
        return { success: false, message: "Select a record to correct." };
      }

      const res = await updateFeedRecordAction(
        editingRecord.farm_code,
        editingRecord.id,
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

  const [editProductState, editProductAction, editProductPending] = useActionState(
    async (prev: AdminActionResult | null, fd: FormData): Promise<AdminActionResult> => {
      if (!editingProduct) {
        return { success: false, message: "Select a product to edit." };
      }

      const res = await updateFeedProductAction(editingProduct.id, prev, fd);
      if (res.success) {
        setEditingProduct(null);
        toast.success(res.message);
      } else {
        toast.error(res.message);
      }
      return res;
    },
    null,
  );

  const handleEndRecord = (farmCode: string, recordId: number) => {
    setFeedback(null);
    startEndTransition(async () => {
      const res = await endFeedRecordAction(farmCode, recordId);
      setFeedback({ ok: res.success, text: res.message });
      if (res.success) {
        toast.success(res.message);
      } else {
        toast.error(res.message);
      }
    });
  };

  const [pendingFeedDelete, setPendingFeedDelete] = useState<{ farmCode: string; recordId: number } | null>(null);

  const confirmDeleteFeedRecord = () => {
    if (!pendingFeedDelete) return;
    const { farmCode, recordId } = pendingFeedDelete;
    setFeedback(null);
    startEndTransition(async () => {
      const res = await deleteFeedRecordAction(farmCode, recordId);
      setFeedback({ ok: res.success, text: res.message });
      if (res.success) {
        if (editingRecord?.id === recordId) setEditingRecord(null);
        if (viewingRecord?.id === recordId) setViewingRecord(null);
        toast.success(res.message);
      } else {
        toast.error(res.message);
      }
      setPendingFeedDelete(null);
    });
  };

  const todayStr = new Date().toISOString().slice(0, 10);
  const parsedQty = Number(qtyInput) || 0;
  const parsedFreq = Number(feedsPerDayInput) || 1;
  const previewDailyTotal =
    qtyPeriod === "per_feeding" ? parsedQty * parsedFreq : parsedQty;
  const pickedUnit = units.find((u) => String(u.id) === selectedUnitId);
  const feedRows = recordsResult?.status === "ok" ? recordsResult.rows : [];
  const historyComparisonMap = new Map<
    string,
    { feedName: string; count: number; totalDaily: number; unit: string }
  >();
  for (const row of feedRows) {
    const key = row.product?.product_name ?? row.feed_name_snapshot;
    const prev = historyComparisonMap.get(key) ?? {
      feedName: key,
      count: 0,
      totalDaily: 0,
      unit: row.base_unit ?? row.measurement_unit?.unit_symbol ?? "",
    };
    prev.count += 1;
    prev.totalDaily += Number(row.quantity_per_day_base ?? row.quantity ?? 0);
    historyComparisonMap.set(key, prev);
  }
  const historyComparisonRows = Array.from(historyComparisonMap.values()).sort(
    (a, b) => b.totalDaily - a.totalDaily,
  );

  const usageColumns: DataTableColumn<AdminFeedRecord>[] = [
    {
      key: "farmer_farm",
      header: "Farmer & Farm",
      cell: (r) => (
        <div>
          <p className="font-semibold text-ink">
            {r.farm_name ?? r.farm_code ?? t("admin.value.notSet")}
          </p>
          <p className="text-[11px] text-muted">
            {r.farmer ? `${r.farmer.full_name} (${r.farmer.farmer_code})` : "—"}
          </p>
        </div>
      ),
    },
    {
      key: "target",
      header: "Animal / Group",
      cell: (r) => (
        <div>
          {r.animal ? (
            <Link
              href={`${basePath.replace(/\/feed$/, "")}/animals/${encodeURIComponent(r.animal.animal_code)}`}
              className="font-medium text-brand-600 hover:underline"
            >
              {r.animal.animal_name || r.animal.animal_code} ({r.animal.animal_code})
            </Link>
          ) : r.animal_group ? (
            <span className="font-medium text-ink">
              Group: {r.animal_group.group_name}
            </span>
          ) : (
            <span className="capitalize text-muted">Whole Farm</span>
          )}
        </div>
      ),
    },
    {
      key: "feed",
      header: "Feed Product & Category",
      cell: (r) => (
        <div>
          <p className="font-semibold text-ink">
            {r.product?.product_name ?? r.feed_name_snapshot}
          </p>
          <p className="text-[11px] text-muted">
            {r.category
              ? locale === "ne"
                ? r.category.name_ne
                : r.category.name_en
              : "Custom"}
            {r.brand ? ` · ${r.brand.brand_name}` : ""}
          </p>
        </div>
      ),
    },
    {
      key: "qty",
      header: (
        <span>
          <ShortTerm text="Qty" meaning="Quantity given per meal or day" position="bottom" />{" "}
          / Meals / Daily
        </span>
      ),
      cell: (r) => (
        <div>
          <p className="font-medium text-ink">
            {formatNumber(r.quantity, locale)} {r.measurement_unit?.unit_symbol ?? ""}{" "}
            {r.feeds_per_day ? `(${r.feeds_per_day} meals/day)` : ""}
          </p>
          <p className="text-[11px] font-medium text-brand-600">
            {r.quantity_per_day_base !== null
              ? `Daily: ${formatNumber(r.quantity_per_day_base, locale)} ${r.base_unit ?? r.measurement_unit?.unit_symbol ?? ""}`
              : r.quantity_period?.replace(/_/g, " ")}
          </p>
        </div>
      ),
    },
    {
      key: "dates",
      header: "Start / End Date",
      cell: (r) => (
        <div className="text-xs text-muted">
          <div>{r.start_date ? formatBusinessDate(r.start_date, locale) : "—"}</div>
          <div>
            {r.end_date ? (
              formatBusinessDate(r.end_date, locale)
            ) : (
              <span className="font-medium text-brand-600">Ongoing</span>
            )}
          </div>
        </div>
      ),
    },
    {
      key: "recorded_by",
      header: "Recorded By",
      cell: (r) => <span className="text-xs text-muted">{r.recorded_by ?? "—"}</span>,
    },
    {
      key: "actions",
      header: t("admin.columns.actions"),
      cell: (r) => (
        <div className="flex items-center gap-1">
          <Tooltip content="View full feed details">
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => setViewingRecord(viewingRecord?.id === r.id ? null : r)}
              aria-label={`View record ${r.id}`}
            >
              <Eye className="size-3.5" />
            </Button>
          </Tooltip>
          {canWrite && (
            <Tooltip content="Edit this feed record">
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => setEditingRecord(r)}
                aria-label={`Edit record ${r.id}`}
              >
                <Pencil className="size-3.5" />
              </Button>
            </Tooltip>
          )}
          {canWrite && !r.end_date && (r.farm_code || selectedFarmCode) && (
            <Tooltip content="Stop this feed plan today">
              <Button
                type="button"
                size="sm"
                variant="ghost"
                disabled={endingPending}
                onClick={() => handleEndRecord(r.farm_code ?? selectedFarmCode, r.id)}
              >
                Stop
              </Button>
            </Tooltip>
          )}
          {canWrite && (r.farm_code || selectedFarmCode) && (
            <Tooltip content="Delete this feed record">
              <Button
                type="button"
                size="sm"
                variant="ghost"
                disabled={endingPending}
                onClick={() => setPendingFeedDelete({ farmCode: r.farm_code ?? selectedFarmCode, recordId: r.id })}
                aria-label={`Delete record ${r.id}`}
                className="text-rose-600 hover:text-rose-700"
              >
                <Trash2 className="size-3.5" />
              </Button>
            </Tooltip>
          )}
        </div>
      ),
    },
  ];

  const productColumns: DataTableColumn<AdminFeedProduct>[] = [
    { key: "sn", header: "S.N", cell: (r) => <RestronpSnCell value={r.id} /> },
    {
      key: "name",
      header: t("admin.columns.product"),
      cell: (r) => (
        <div>
          <p className="font-semibold text-ink">
            {locale === "ne" && r.product_name_ne ? r.product_name_ne : r.product_name}
          </p>
          {r.is_feedax_product && (
            <span className="mt-0.5 inline-block rounded border border-emerald-300 bg-emerald-50 px-1.5 py-0.5 text-[10px] font-medium text-emerald-700">
              FEEDAX
            </span>
          )}
        </div>
      ),
    },
    {
      key: "brand",
      header: t("admin.columns.brand"),
      cell: (r) => r.brand?.brand_name ?? t("admin.value.notSet"),
    },
    {
      key: "category",
      header: t("admin.columns.category"),
      cell: (r) =>
        r.category
          ? locale === "ne"
            ? r.category.name_ne
            : r.category.name_en
          : t("admin.value.notSet"),
    },
    {
      key: "unit",
      header: t("admin.columns.unit"),
      cell: (r) => r.standard_unit?.unit_symbol ?? t("admin.value.notSet"),
    },
    {
      key: "status",
      header: t("admin.columns.status"),
      cell: (r) => (
        <RestronpStatusPill
          label={
            r.is_active ? t("dash.userStatus.active") : t("dash.userStatus.inactive")
          }
          tone={r.is_active ? "emerald" : "neutral"}
        />
      ),
    },
    {
      key: "actions",
      header: t("admin.columns.actions"),
      cell: (r) => (
        <Button
          type="button"
          size="sm"
          variant="ghost"
          onClick={() => setEditingProduct(r)}
          aria-label={`Edit ${r.product_name}`}
        >
          <Pencil className="size-3.5" />
        </Button>
      ),
    },
  ];

  const editCategoryColumn: DataTableColumn<AdminFeedCategory> = {
    key: "actions",
    header: t("admin.columns.actions"),
    cell: (r) => (
      <Button
        type="button"
        size="sm"
        variant="ghost"
        onClick={() => {
          setEditingCategory(r);
          setShowCreate(false);
        }}
        aria-label={`Edit category ${r.name_en}`}
      >
        <Pencil className="size-3.5" />
      </Button>
    ),
  };

  const editBrandColumn: DataTableColumn<AdminBrand> = {
    key: "actions",
    header: t("admin.columns.actions"),
    cell: (r) => (
      <Button
        type="button"
        size="sm"
        variant="ghost"
        onClick={() => {
          setEditingBrand(r);
          setShowCreate(false);
        }}
        aria-label={`Edit brand ${r.brand_name}`}
      >
        <Pencil className="size-3.5" />
      </Button>
    ),
  };

  const categoryColumns: DataTableColumn<AdminFeedCategory>[] = [
    { key: "sn", header: "S.N", cell: (r) => <RestronpSnCell value={r.id} /> },
    {
      key: "name",
      header: t("admin.columns.name"),
      cell: (r) => (
        <div>
          <p className="font-semibold text-ink">
            {locale === "ne" ? r.name_ne : r.name_en}
          </p>
          <p className="text-[11px] text-muted">
            {locale === "ne" ? r.name_en : r.name_ne}
          </p>
        </div>
      ),
    },
    {
      key: "kind",
      header: t("admin.columns.type"),
      cell: (r) => (
        <span className="capitalize">
          {r.kind?.replace(/_/g, " ") ?? t("admin.value.notSet")}
        </span>
      ),
    },
    {
      key: "status",
      header: t("admin.columns.status"),
      cell: (r) => (
        <RestronpStatusPill
          label={
            r.is_active ? t("dash.userStatus.active") : t("dash.userStatus.inactive")
          }
          tone={r.is_active ? "emerald" : "neutral"}
        />
      ),
    },
  ];

  const brandColumns: DataTableColumn<AdminBrand>[] = [
    { key: "sn", header: "S.N", cell: (r) => <RestronpSnCell value={r.id} /> },
    { key: "name", header: t("admin.columns.brand"), cell: (r) => r.brand_name },
    {
      key: "type",
      header: t("admin.columns.type"),
      cell: (r) => <span className="capitalize">{r.brand_type ?? "other"}</span>,
    },
    {
      key: "status",
      header: t("admin.columns.status"),
      cell: (r) => (
        <RestronpStatusPill
          label={
            r.is_active ? t("dash.userStatus.active") : t("dash.userStatus.inactive")
          }
          tone={r.is_active ? "emerald" : "neutral"}
        />
      ),
    },
  ];

  const categoryTableColumns = allowCatalogManage
    ? [...categoryColumns, editCategoryColumn]
    : categoryColumns;
  const brandTableColumns = allowCatalogManage
    ? [...brandColumns, editBrandColumn]
    : brandColumns;

  const unitColumns: DataTableColumn<AdminMeasurementUnit>[] = [
    { key: "sn", header: "S.N", cell: (r) => <RestronpSnCell value={r.id} /> },
    {
      key: "name",
      header: t("admin.columns.name"),
      cell: (r) => (locale === "ne" ? r.unit_name_ne : r.unit_name_en),
    },
    {
      key: "symbol",
      header: t("admin.columns.abbreviation"),
      cell: (r) => <span className="font-mono font-semibold">{r.unit_symbol}</span>,
    },
    {
      key: "type",
      header: t("admin.columns.type"),
      cell: (r) => r.unit_type ?? t("admin.value.notSet"),
    },
    {
      key: "base",
      header: t("admin.columns.baseUnit"),
      cell: (r) => r.base_unit?.unit_symbol ?? t("admin.value.notSet"),
    },
    {
      key: "conv",
      header: t("admin.columns.conversionFactor"),
      cell: (r) =>
        r.conversion_to_base !== null
          ? formatNumber(r.conversion_to_base, locale)
          : t("admin.value.notSet"),
    },
  ];

  const feedTabs: ReadonlyArray<readonly [FeedTabKey, string]> = canWrite
    ? [
        ["dashboard", "Feed Dashboard"],
        ["records", "Feed Records"],
        ["add", "Add Feed Record"],
        ["history", "Feed History"],
      ]
    : [
        ["dashboard", "Feed Dashboard"],
        ["records", "Feed Records"],
        ["history", "Feed History"],
      ];

  const tabItems = allowCatalogManage
    ? ([
        ...feedTabs,
        ["products", t("admin.feed.tabProducts")],
        ["products", t("admin.feed.tabProducts")],
        ["categories", `${t("admin.feed.tabCategories")} (${categories.length})`],
        ["brands", `Brands (${brands.length})`],
        ["units", `${t("admin.feed.tabUnits")} (${units.length})`],
      ] as const)
          : ([...feedTabs, ["products", t("admin.feed.tabProducts")]] as const);

  return (
    <div className="space-y-4 font-['Nunito',sans-serif]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-1.5">
            <h1 className="text-xl font-bold text-ink">{t("admin.feed.title")}</h1>
            <InfoHint
              text="Daily overview and easy tracking of feed given to animals, groups, and farms"
              position="bottom"
            />
          </div>
          <p className="text-xs text-muted">{t("admin.feed.description")}</p>
        </div>

        {((canWrite &&
          (tab === "dashboard" || tab === "records" || tab === "history")) ||
          (allowCatalogManage &&
            tab !== "units" &&
            tab !== "add" &&
            tab !== "dashboard" &&
            tab !== "records" &&
            tab !== "history")) && (
          <Tooltip content="Add a new daily feeding record">
            <Button
              type="button"
              onClick={() => {
                if (tab === "dashboard" || tab === "records" || tab === "history") {
                  setTab("add");
                } else {
                  setShowCreate((prev) => !prev);
                }
              }}
              className="bg-brand-600 text-white hover:bg-brand-700"
            >
              <Plus className="mr-1.5 size-4" />
              {tab === "dashboard" || tab === "records" || tab === "history"
                ? "Add Feed Record"
                : tab === "products"
                  ? t("admin.feed.newProduct")
                  : tab === "categories"
                    ? t("admin.feed.newCategory")
                    : "New Brand"}
            </Button>
          </Tooltip>
        )}
      </div>

      {feedback && (
        <Alert tone={feedback.ok ? "success" : "danger"}>{feedback.text}</Alert>
      )}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="border border-line bg-surface p-4">
          <div className="flex items-center gap-1.5">
            <p className="text-xs text-muted">Animals Fed Today</p>
            <InfoHint text="Animals currently receiving an active feed plan" />
          </div>
          <p className="mt-1 text-lg font-bold text-brand-600">
            {formatNumber(overviewSummary?.animals_receiving_feed ?? 0, locale)}
          </p>
        </Card>
        <Card className="border border-line bg-surface p-4">
          <div className="flex items-center gap-1.5">
            <p className="text-xs text-muted">Total Feed Plans</p>
            <InfoHint text="All current and past feed records saved across farms" />
          </div>
          <p className="mt-1 text-lg font-bold text-ink">
            {formatNumber(overviewSummary?.total_records ?? 0, locale)}
          </p>
        </Card>
        <Card className="border border-line bg-surface p-4">
          <div className="flex items-center gap-1.5">
            <p className="text-xs text-muted">Active Feed Plans</p>
            <InfoHint text="Feed schedules running right now (no end date yet)" />
          </div>
          <p className="mt-1 text-lg font-bold text-ink">
            {formatNumber(overviewSummary?.ongoing_records ?? 0, locale)}
          </p>
        </Card>
        <Card className="border border-line bg-surface p-4">
          <div className="flex items-center gap-1.5">
            <p className="text-xs text-muted">Farms Feeding</p>
            <InfoHint text="Farms that currently have active feeding schedules" />
          </div>
          <p className="mt-1 text-lg font-bold text-ink">
            {formatNumber(overviewSummary?.farms_using_feed ?? 0, locale)}
          </p>
        </Card>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-line pb-2">
        {tabItems.map(([key, label]) => (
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

      {tab === "dashboard" && (
        <div className="grid gap-5 lg:grid-cols-3">
          <Card className="border border-line bg-surface p-5 space-y-3">
            <h2 className="text-sm font-bold text-ink">Feed Product Usage</h2>
            {(overviewSummary?.product_usage ?? []).length === 0 ? (
              <p className="text-sm text-muted">No product usage logged yet.</p>
            ) : (
              <div className="space-y-2.5">
                {overviewSummary?.product_usage.map((item) => (
                  <div
                    key={item.feed_name}
                    className="flex items-center justify-between gap-2 rounded-control border border-line px-3 py-2 text-sm"
                  >
                    <div>
                      <p className="font-semibold text-ink">{item.feed_name}</p>
                      <p className="text-xs text-muted">{item.record_count} schedules</p>
                    </div>
                    <span className="font-mono text-xs font-semibold text-brand-600">
                      {formatNumber(item.total_daily, locale)}/day
                    </span>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card className="border border-line bg-surface p-5 space-y-3 lg:col-span-2">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-ink">Recent Feed Activities</h2>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={() => setTab("records")}
              >
                View All Records
              </Button>
            </div>
            {feedRows.length === 0 ? (
              <p className="text-sm text-muted">No recent feed activities recorded yet.</p>
            ) : (
              <div className="space-y-2">
                {feedRows.slice(0, 8).map((r) => (
                  <div
                    key={r.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-control border border-line px-3 py-2.5 text-sm"
                  >
                    <div>
                      <p className="font-semibold text-ink">
                        {r.product?.product_name ?? r.feed_name_snapshot} ·{" "}
                        {formatNumber(r.quantity, locale)}{" "}
                        {r.measurement_unit?.unit_symbol ?? ""}
                      </p>
                      <p className="text-xs text-muted">
                        {r.farmer ? `${r.farmer.full_name} → ` : ""}
                        {r.farm_name ?? r.farm_code}
                        {r.animal
                          ? ` → ${r.animal.animal_name || r.animal.animal_code} (${r.animal.animal_code})`
                          : r.animal_group
                            ? ` → Group: ${r.animal_group.group_name}`
                            : " (Farm ration)"}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-muted">
                      <span>{r.end_date ? "Stopped" : "Active"}</span>
                      <span>
                        {r.start_date ? formatBusinessDate(r.start_date, locale) : ""}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      {tab === "add" && canWrite && (
        <Card className="border border-line bg-surface p-5 space-y-4">
          <h2 className="text-sm font-bold text-ink">Add Feed Record</h2>
          {recordState && (
            <Alert tone={recordState.success ? "success" : "danger"}>
              {recordState.message}
            </Alert>
          )}
          <form
            action={async (fd) => {
              await recordAction(fd);
            }}
            className="space-y-4"
          >
            <FarmerFarmAnimalPicker
              farmers={pickerOptions.farmers}
              farms={pickerOptions.farms}
              animals={pickerOptions.animals}
              initialFarmerCode={selectedFarmerCode}
              initialFarmCode={selectedFarmCode}
              initialAnimalCode={selectedAnimalCode}
              showAnimal={usageScope === "animal"}
              requiredFarm
              requiredAnimal={usageScope === "animal"}
              farmEmptyLabel="Select farm..."
              animalEmptyLabel="Select animal..."
            />

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <FormField label="Feed Given To" htmlFor="feeding_scope" required>
                <Select
                  id="feeding_scope"
                  name="feeding_scope"
                  value={usageScope}
                  onChange={(e) =>
                    setUsageScope(e.target.value as "farm" | "animal" | "group")
                  }
                >
                  <option value="animal">One Animal</option>
                  <option value="group">Animal Group</option>
                  <option value="farm">Whole Farm</option>
                </Select>
              </FormField>

              {usageScope === "group" && (
                <FormField label="Animal Group" htmlFor="rec_animal_group_id" required>
                  <Select
                    id="rec_animal_group_id"
                    name="animal_group_id"
                    required
                    defaultValue=""
                  >
                    <option value="" disabled>
                      {farmGroups.length === 0
                        ? "Apply a farm filter in Records first to load groups"
                        : "Select animal group..."}
                    </option>
                    {farmGroups.map((group) => (
                      <option key={group.id} value={group.id}>
                        {group.group_name} (
                        {group.members.filter((member) => member.is_active).length} active)
                      </option>
                    ))}
                  </Select>
                </FormField>
              )}

              <FormField
                label={
                  allowCustomLocalFeed
                    ? "Feed Product (Optional for local feed)"
                    : "Feed Product"
                }
                htmlFor="rec_prod"
                required={!allowCustomLocalFeed}
              >
                <Select
                  id="rec_prod"
                  name="feed_product_id"
                  required={!allowCustomLocalFeed}
                  value={selectedProductId}
                  onChange={(e) => setSelectedProductId(e.target.value)}
                >
                  {allowCustomLocalFeed ? (
                    <option value="">Custom / Local Feed</option>
                  ) : (
                    <option value="" disabled>
                      {t("admin.value.notSet")}
                    </option>
                  )}
                  {productsResult.status === "ok" &&
                    productsResult.rows.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.product_name}
                      </option>
                    ))}
                </Select>
              </FormField>

              {allowCustomLocalFeed && !selectedProductId && (
                <>
                  <FormField label="Local / Feed Name" htmlFor="rec_feed_name" required>
                    <Input
                      id="rec_feed_name"
                      name="feed_name"
                      required
                      placeholder="e.g. Green Napier / Paral"
                    />
                  </FormField>
                  <FormField
                    label={t("admin.columns.category")}
                    htmlFor="rec_cat_id"
                    required
                  >
                    <Select id="rec_cat_id" name="category_id" required defaultValue="">
                      <option value="" disabled>
                        {t("admin.value.notSet")}
                      </option>
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {locale === "ne" ? c.name_ne : c.name_en}
                        </option>
                      ))}
                    </Select>
                  </FormField>
                </>
              )}

              <FormField label="Quantity" htmlFor="rec_qty" required>
                <Input
                  id="rec_qty"
                  name="quantity"
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={qtyInput}
                  onChange={(e) => setQtyInput(e.target.value)}
                />
              </FormField>

              <FormField label={t("admin.columns.unit")} htmlFor="rec_unit" required>
                <Select
                  id="rec_unit"
                  name="measurement_unit_id"
                  required
                  value={selectedUnitId}
                  onChange={(e) => setSelectedUnitId(e.target.value)}
                >
                  <option value="" disabled>
                    {t("admin.value.notSet")}
                  </option>
                  {units.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.unit_name_en} ({u.unit_symbol})
                    </option>
                  ))}
                </Select>
              </FormField>

              <FormField label="Measured As" htmlFor="rec_period" required>
                <Select
                  id="rec_period"
                  name="quantity_period"
                  value={qtyPeriod}
                  onChange={(e) =>
                    setQtyPeriod(e.target.value as "per_day" | "per_feeding")
                  }
                >
                  <option value="per_feeding">Each Meal</option>
                  <option value="per_day">Daily Total</option>
                </Select>
              </FormField>

              {qtyPeriod === "per_feeding" && (
                <FormField label="Meals Per Day" htmlFor="rec_fpd" required>
                  <Input
                    id="rec_fpd"
                    name="feeds_per_day"
                    type="number"
                    min={1}
                    max={10}
                    required
                    value={feedsPerDayInput}
                    onChange={(e) => setFeedsPerDayInput(e.target.value)}
                  />
                </FormField>
              )}

              <FormField label="Start Date" htmlFor="rec_start" required>
                <Input
                  id="rec_start"
                  name="start_date"
                  type="date"
                  required
                  defaultValue={todayStr}
                />
              </FormField>

              <FormField label="End Date (Optional)" htmlFor="rec_end">
                <Input id="rec_end" name="end_date" type="date" />
              </FormField>

              <FormField label="Animals Covered" htmlFor="rec_cov">
                <Input id="rec_cov" name="animals_covered" type="number" min={1} />
              </FormField>

              <FormField label="Ingredients (Comma-separated)" htmlFor="rec_ing">
                <Input
                  id="rec_ing"
                  name="ingredients_list"
                  placeholder="Maize, Mustard cake, Bran"
                />
              </FormField>

              <FormField label="Remarks / Notes" htmlFor="rec_notes">
                <Input id="rec_notes" name="notes" placeholder="Optional remarks" />
              </FormField>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-control border border-emerald-200 bg-emerald-50/60 px-4 py-3 text-sm">
              <div>
                <span className="text-muted">Total daily quantity preview: </span>
                <span className="font-bold text-brand-600">
                  {formatNumber(previewDailyTotal, locale)} {pickedUnit?.unit_symbol ?? ""}/day
                </span>
              </div>
              <div className="flex gap-2">
                <Button type="button" variant="ghost" onClick={() => setTab("records")}>
                  {t("common.cancel")}
                </Button>
                <Button
                  type="submit"
                  loading={recordPending}
                  className="bg-brand-600 text-white hover:bg-brand-700"
                >
                  Save Feed Record
                </Button>
              </div>
            </div>
          </form>
        </Card>
      )}

      {showCreate && tab === "products" && (
        <Card className="border border-line bg-surface p-5">
          {productState && (
            <Alert tone={productState.success ? "success" : "danger"} className="mb-4">
              {productState.message}
            </Alert>
          )}
          <form action={productAction} className="grid gap-4 sm:grid-cols-2">
            <FormField label={t("admin.columns.product")} htmlFor="product_name" required>
              <Input id="product_name" name="product_name" required />
            </FormField>
            <FormField label="Product Name (NE)" htmlFor="product_name_ne">
              <Input id="product_name_ne" name="product_name_ne" />
            </FormField>
            <FormField label={t("admin.columns.brand")} htmlFor="prod_brand_id">
              <Select id="prod_brand_id" name="brand_id" defaultValue="">
                <option value="">{t("admin.value.notSet")}</option>
                {brands.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.brand_name} ({b.brand_type})
                  </option>
                ))}
              </Select>
            </FormField>
            <FormField label={t("admin.columns.category")} htmlFor="category_id" required>
              <Select id="category_id" name="category_id" required defaultValue="">
                <option value="" disabled>
                  {t("admin.value.notSet")}
                </option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {locale === "ne" ? c.name_ne : c.name_en}
                  </option>
                ))}
              </Select>
            </FormField>
            <FormField
              label={t("admin.columns.unit")}
              htmlFor="standard_unit_id"
              required
            >
              <Select
                id="standard_unit_id"
                name="standard_unit_id"
                required
                defaultValue=""
              >
                <option value="" disabled>
                  {t("admin.value.notSet")}
                </option>
                {units.map((u) => (
                  <option key={u.id} value={u.id}>
                    {locale === "ne" ? u.unit_name_ne : u.unit_name_en} ({u.unit_symbol})
                  </option>
                ))}
              </Select>
            </FormField>
            <FormField label="Pack Size (Optional)" htmlFor="pack_size">
              <Input
                id="pack_size"
                name="pack_size"
                type="number"
                step="0.01"
                min="0.01"
                placeholder="e.g. 50"
              />
            </FormField>
            <FormField label="Pack Unit" htmlFor="pack_unit_id">
              <Select id="pack_unit_id" name="pack_unit_id" defaultValue="">
                <option value="">Same as measurement unit</option>
                {units.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.unit_name_en} ({u.unit_symbol})
                  </option>
                ))}
              </Select>
            </FormField>
            <FormField label="Description & Ingredients (EN)" htmlFor="description_en">
              <Input
                id="description_en"
                name="description_en"
                placeholder="Feed details or ingredient composition"
              />
            </FormField>
            <FormField label="Description & Ingredients (NE)" htmlFor="description_ne">
              <Input id="description_ne" name="description_ne" />
            </FormField>
            <div className="sm:col-span-2 flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={() => setShowCreate(false)}>
                {t("common.cancel")}
              </Button>
              <Button
                type="submit"
                loading={productPending}
                className="bg-brand-600 text-white hover:bg-brand-700"
              >
                {t("common.save")}
              </Button>
            </div>
          </form>
        </Card>
      )}

      {showCreate && tab === "categories" && (
        <Card className="border border-line bg-surface p-5">
          {categoryState && (
            <Alert tone={categoryState.success ? "success" : "danger"} className="mb-4">
              {categoryState.message}
            </Alert>
          )}
          <form action={categoryAction} className="grid gap-4 sm:grid-cols-3">
            <FormField label="Name (EN)" htmlFor="name_en" required>
              <Input id="name_en" name="name_en" required />
            </FormField>
            <FormField label="Name (NE)" htmlFor="name_ne" required>
              <Input id="name_ne" name="name_ne" required />
            </FormField>
            <FormField label={t("admin.columns.type")} htmlFor="kind">
              <Select id="kind" name="kind" defaultValue="concentrate">
                {categoryKinds.map((k) => (
                  <option key={k} value={k}>
                    {k.replace(/_/g, " ")}
                  </option>
                ))}
              </Select>
            </FormField>
            <div className="sm:col-span-3 flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={() => setShowCreate(false)}>
                {t("common.cancel")}
              </Button>
              <Button
                type="submit"
                loading={categoryPending}
                className="bg-brand-600 text-white hover:bg-brand-700"
              >
                {t("common.save")}
              </Button>
            </div>
          </form>
        </Card>
      )}

      {showCreate && tab === "brands" && (
        <Card className="border border-line bg-surface p-5">
          {brandState && (
            <Alert tone={brandState.success ? "success" : "danger"} className="mb-4">
              {brandState.message}
            </Alert>
          )}
          <form action={brandAction} className="grid gap-4 sm:grid-cols-2">
            <FormField label="Brand Name" htmlFor="brand_name" required>
              <Input id="brand_name" name="brand_name" required />
            </FormField>
            <FormField label="Brand Type" htmlFor="brand_type" required>
              <Select id="brand_type" name="brand_type" defaultValue="other">
                <option value="feedax">Feedax</option>
                <option value="other">Other Commercial</option>
                <option value="unbranded">Local / Unbranded</option>
              </Select>
            </FormField>
            <div className="sm:col-span-2 flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={() => setShowCreate(false)}>
                {t("common.cancel")}
              </Button>
              <Button
                type="submit"
                loading={brandPending}
                className="bg-brand-600 text-white hover:bg-brand-700"
              >
                {t("common.save")}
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
              initialFarmerCode={selectedFarmerCode}
              initialFarmCode={selectedFarmCode}
              initialAnimalCode={selectedAnimalCode}
              showSearch={false}
              columns={3}
            />
            <div className="flex flex-wrap items-end gap-3">
              <AdminFilterField label="Search" htmlFor="feed-search">
                <Input
                  id="feed-search"
                  name="q"
                  defaultValue={filters.q}
                  placeholder="Feed name, animal ID, farm..."
                />
              </AdminFilterField>
              <AdminFilterField label="Status" htmlFor="feed-ongoing">
                <select
                  id="feed-ongoing"
                  name="ongoing"
                  defaultValue={tab === "history" && !ongoingFilter ? "0" : ongoingFilter}
                  className={adminSelectClassName}
                >
                  <option value="">All schedules</option>
                  <option value="1">Ongoing</option>
                  <option value="0">Previous / Ended</option>
                </select>
              </AdminFilterField>
              <Button type="submit" size="sm" loading={navPending}>
                {t("admin.filters.apply")}
              </Button>
              {hasRecordFilter && (
                <Link
                  href={`${basePath}?tab=${tab}`}
                  className="rounded-control border border-line px-3 py-2 text-xs text-muted hover:text-ink"
                >
                  Clear filters
                </Link>
              )}
            </div>
          </form>

          {viewingRecord && (
            <Card className="border border-line bg-surface p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-ink">
                  Feed Record #{viewingRecord.id} ·{" "}
                  {viewingRecord.product?.product_name ?? viewingRecord.feed_name_snapshot}
                </h2>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => setViewingRecord(null)}
                >
                  Close
                </Button>
              </div>
              <dl className="grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <dt className="text-xs text-muted">Farmer</dt>
                  <dd className="font-medium">
                    {viewingRecord.farmer
                      ? `${viewingRecord.farmer.full_name} (${viewingRecord.farmer.farmer_code})`
                      : "—"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted">Farm</dt>
                  <dd className="font-medium">
                    {viewingRecord.farm_name ?? viewingRecord.farm_code ?? "—"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted">Animal / Group</dt>
                  <dd className="font-medium">
                    {viewingRecord.animal
                      ? `${viewingRecord.animal.animal_name || viewingRecord.animal.animal_code} (${viewingRecord.animal.animal_code})`
                      : viewingRecord.animal_group
                        ? `Group: ${viewingRecord.animal_group.group_name}`
                        : "Whole Farm"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted">Daily Total</dt>
                  <dd className="font-medium text-brand-600">
                    {viewingRecord.quantity_per_day_base !== null
                      ? `${viewingRecord.quantity_per_day_base} ${viewingRecord.base_unit ?? ""}/day`
                      : `${viewingRecord.quantity} ${viewingRecord.measurement_unit?.unit_symbol ?? ""}`}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted">Quantity & Frequency</dt>
                  <dd>
                    {viewingRecord.quantity}{" "}
                    {viewingRecord.measurement_unit?.unit_symbol ?? ""}{" "}
                    {viewingRecord.feeds_per_day
                      ? `(${viewingRecord.feeds_per_day}x/day)`
                      : ""}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted">Duration</dt>
                  <dd>
                    {viewingRecord.start_date
                      ? formatBusinessDate(viewingRecord.start_date, locale)
                      : "—"}{" "}
                    →{" "}
                    {viewingRecord.end_date
                      ? formatBusinessDate(viewingRecord.end_date, locale)
                      : "Ongoing"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted">Recorded By</dt>
                  <dd>{viewingRecord.recorded_by ?? "—"}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted">Remarks</dt>
                  <dd>{viewingRecord.notes ?? "—"}</dd>
                </div>
              </dl>
            </Card>
          )}

          {editingRecord && (
            <Card className="border border-line bg-surface p-5">
              <div className="mb-4 flex items-center justify-between gap-3">
                <h2 className="text-sm font-bold text-ink">
                  Correct record #{editingRecord.id} · {editingRecord.feed_name_snapshot}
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
              {editRecordState && !editRecordState.success && (
                <Alert tone="danger" className="mb-4">
                  {editRecordState.message}
                </Alert>
              )}
              <p className="mb-3 text-xs text-muted">
                Scope targets (farm / animal / group) cannot be changed after logging; other
                ration fields can be corrected.
              </p>
              <form
                key={editingRecord.id}
                action={editRecordAction}
                className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
              >
                <FormField label="Quantity" htmlFor="edit_rec_qty" required>
                  <Input
                    id="edit_rec_qty"
                    name="quantity"
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    defaultValue={editingRecord.quantity}
                  />
                </FormField>
                <FormField label={t("admin.columns.unit")} htmlFor="edit_rec_unit" required>
                  <Select
                    id="edit_rec_unit"
                    name="measurement_unit_id"
                    required
                    defaultValue={editingRecord.measurement_unit?.id ?? ""}
                  >
                    {units.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.unit_name_en} ({u.unit_symbol})
                      </option>
                    ))}
                  </Select>
                </FormField>
                <FormField label="Quantity Period" htmlFor="edit_rec_period" required>
                  <Select
                    id="edit_rec_period"
                    name="quantity_period"
                    required
                    defaultValue={editingRecord.quantity_period ?? "per_day"}
                  >
                    <option value="per_day">Total per day</option>
                    <option value="per_feeding">Per feeding</option>
                  </Select>
                </FormField>
                <FormField label="Feeds Per Day" htmlFor="edit_rec_fpd">
                  <Input
                    id="edit_rec_fpd"
                    name="feeds_per_day"
                    type="number"
                    min={1}
                    max={10}
                    defaultValue={editingRecord.feeds_per_day ?? ""}
                  />
                </FormField>
                <FormField label="Animals Covered" htmlFor="edit_rec_cov">
                  <Input
                    id="edit_rec_cov"
                    name="animals_covered"
                    type="number"
                    min={1}
                    defaultValue={editingRecord.animals_covered ?? ""}
                  />
                </FormField>
                <FormField label="Start Date" htmlFor="edit_rec_start" required>
                  <Input
                    id="edit_rec_start"
                    name="start_date"
                    type="date"
                    required
                    defaultValue={editingRecord.start_date ?? ""}
                  />
                </FormField>
                <FormField label="End Date" htmlFor="edit_rec_end">
                  <Input
                    id="edit_rec_end"
                    name="end_date"
                    type="date"
                    defaultValue={editingRecord.end_date ?? ""}
                  />
                </FormField>
                <FormField label="Change Reason" htmlFor="edit_rec_reason">
                  <Input
                    id="edit_rec_reason"
                    name="change_reason"
                    defaultValue={editingRecord.change_reason ?? ""}
                  />
                </FormField>
                <FormField label="Notes" htmlFor="edit_rec_notes">
                  <Input
                    id="edit_rec_notes"
                    name="notes"
                    defaultValue={editingRecord.notes ?? ""}
                  />
                </FormField>
                <div className="sm:col-span-2 lg:col-span-3 flex justify-end gap-2">
                  <Button type="button" variant="ghost" onClick={() => setEditingRecord(null)}>
                    {t("common.cancel")}
                  </Button>
                  <Button
                    type="submit"
                    loading={editRecordPending}
                    className="bg-brand-600 text-white hover:bg-brand-700"
                  >
                    {t("common.save")}
                  </Button>
                </div>
              </form>
            </Card>
          )}

          {tab === "history" && historyComparisonRows.length > 0 && (
            <Card className="border border-line bg-surface p-5 space-y-3">
              <h2 className="text-sm font-bold text-ink">
                Feed Usage Comparison (Current View)
              </h2>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {historyComparisonRows.map((item) => (
                  <div
                    key={item.feedName}
                    className="rounded-control border border-line px-3 py-2.5 text-sm"
                  >
                    <p className="font-semibold text-ink">{item.feedName}</p>
                    <p className="text-xs text-muted">
                      {item.count} records · {formatNumber(item.totalDaily, locale)}{" "}
                      {item.unit}/day combined
                    </p>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {recordsResult?.status === "ok" && (
            <Card padded={false} className="overflow-hidden border border-line bg-surface">
              <DataTable
                columns={usageColumns}
                rows={recordsResult.rows}
                rowKey={(r) => String(r.id)}
                caption={tab === "history" ? "Feed History" : "Feed Records"}
                empty={
                  <EmptyState
                    compact
                    title="No feed records match the selected filters."
                  />
                }
              />
              <AdminPager
                basePath={basePath}
                query={{ ...query, tab }}
                page={recordsResult.page}
                lastPage={recordsResult.lastPage}
                total={recordsResult.total}
              />
            </Card>
          )}
        </div>
      )}

      {tab === "products" && (
        <>
          {editingProduct && (
            <Card className="border border-line bg-surface p-5">
              <div className="mb-4 flex items-center justify-between gap-3">
                <h2 className="text-sm font-bold text-ink">
                  Edit product · {editingProduct.product_name}
                </h2>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => setEditingProduct(null)}
                >
                  {t("common.cancel")}
                </Button>
              </div>
              {editProductState && !editProductState.success && (
                <Alert tone="danger" className="mb-4">
                  {editProductState.message}
                </Alert>
              )}
              <form action={editProductAction} className="grid gap-4 sm:grid-cols-2">
                <FormField
                  label={t("admin.columns.product")}
                  htmlFor="edit_product_name"
                  required
                >
                  <Input
                    id="edit_product_name"
                    name="product_name"
                    defaultValue={editingProduct.product_name}
                    required
                  />
                </FormField>
                <FormField label="Product Name (NE)" htmlFor="edit_product_name_ne">
                  <Input
                    id="edit_product_name_ne"
                    name="product_name_ne"
                    defaultValue={editingProduct.product_name_ne ?? ""}
                  />
                </FormField>
                <FormField label={t("admin.columns.brand")} htmlFor="edit_brand_id">
                  <Select
                    id="edit_brand_id"
                    name="brand_id"
                    defaultValue={editingProduct.brand?.id ?? ""}
                  >
                    <option value="">{t("admin.value.notSet")}</option>
                    {brands.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.brand_name} ({b.brand_type})
                      </option>
                    ))}
                  </Select>
                </FormField>
                <FormField
                  label={t("admin.columns.category")}
                  htmlFor="edit_category_id"
                  required
                >
                  <Select
                    id="edit_category_id"
                    name="category_id"
                    defaultValue={editingProduct.category?.id ?? ""}
                    required
                  >
                    <option value="" disabled>
                      {t("admin.value.notSet")}
                    </option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {locale === "ne" ? c.name_ne : c.name_en}
                      </option>
                    ))}
                  </Select>
                </FormField>
                <FormField
                  label={t("admin.columns.unit")}
                  htmlFor="edit_standard_unit_id"
                  required
                >
                  <Select
                    id="edit_standard_unit_id"
                    name="standard_unit_id"
                    defaultValue={editingProduct.standard_unit?.id ?? ""}
                    required
                  >
                    <option value="" disabled>
                      {t("admin.value.notSet")}
                    </option>
                    {units.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.unit_name_en} ({u.unit_symbol})
                      </option>
                    ))}
                  </Select>
                </FormField>
                <FormField label="Pack Size" htmlFor="edit_pack_size">
                  <Input
                    id="edit_pack_size"
                    name="pack_size"
                    type="number"
                    step="0.01"
                    min="0.01"
                    defaultValue={editingProduct.pack_size ?? ""}
                  />
                </FormField>
                <FormField label="Pack Unit" htmlFor="edit_pack_unit_id">
                  <Select
                    id="edit_pack_unit_id"
                    name="pack_unit_id"
                    defaultValue={editingProduct.pack_unit?.id ?? ""}
                  >
                    <option value="">Same as measurement unit</option>
                    {units.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.unit_name_en} ({u.unit_symbol})
                      </option>
                    ))}
                  </Select>
                </FormField>
                <FormField label="Description (EN)" htmlFor="edit_description_en">
                  <Input
                    id="edit_description_en"
                    name="description_en"
                    defaultValue={editingProduct.description_en ?? ""}
                  />
                </FormField>
                <FormField label="Description (NE)" htmlFor="edit_description_ne">
                  <Input
                    id="edit_description_ne"
                    name="description_ne"
                    defaultValue={editingProduct.description_ne ?? ""}
                  />
                </FormField>
                <label className="inline-flex items-center gap-2 text-sm text-ink">
                  <input
                    type="checkbox"
                    name="is_active"
                    value="1"
                    defaultChecked={editingProduct.is_active}
                  />
                  <span>Active product</span>
                </label>
                <div className="sm:col-span-2 flex justify-end">
                  <Button
                    type="submit"
                    size="sm"
                    loading={editProductPending}
                    className="bg-brand-600 text-white hover:bg-brand-700"
                  >
                    {t("common.save")}
                  </Button>
                </div>
              </form>
            </Card>
          )}
          <AdminFilters action={basePath} resetHref={basePath}>
            <SearchInput
              label={t("admin.filters.search")}
              name="q"
              defaultValue={filters.q}
              placeholder={t("admin.columns.product")}
              className="sm:w-80 lg:w-96"
            />
          </AdminFilters>
          {productsResult.status === "ok" && (
            <Card
              padded={false}
              className="overflow-hidden border border-line bg-surface"
            >
              <DataTable
                columns={productColumns}
                rows={productsResult.rows}
                rowKey={(r) => String(r.id)}
                caption={t("admin.feed.title")}
                empty={<EmptyState compact title={t("admin.feed.empty")} />}
              />
              <AdminPager
                basePath={basePath}
                query={query}
                page={productsResult.page}
                lastPage={productsResult.lastPage}
                total={productsResult.total}
              />
            </Card>
          )}
        </>
      )}

      {tab === "categories" && (
        <>
          {editingCategory && allowCatalogManage && (
            <Card className="mb-4 border border-line bg-surface p-5">
              <div className="mb-4 flex items-center justify-between gap-3">
                <h2 className="text-sm font-bold text-ink">
                  Edit category · {editingCategory.name_en}
                </h2>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => setEditingCategory(null)}
                >
                  {t("common.cancel")}
                </Button>
              </div>
              {editCategoryState && !editCategoryState.success && (
                <Alert tone="danger" className="mb-4">
                  {editCategoryState.message}
                </Alert>
              )}
              <form
                key={editingCategory.id}
                action={editCategoryAction}
                className="grid gap-4 sm:grid-cols-3"
              >
                <FormField label="Name (EN)" htmlFor="edit_cat_en" required>
                  <Input
                    id="edit_cat_en"
                    name="name_en"
                    required
                    defaultValue={editingCategory.name_en}
                  />
                </FormField>
                <FormField label="Name (NE)" htmlFor="edit_cat_ne" required>
                  <Input
                    id="edit_cat_ne"
                    name="name_ne"
                    required
                    defaultValue={editingCategory.name_ne}
                  />
                </FormField>
                <FormField label={t("admin.columns.type")} htmlFor="edit_cat_kind">
                  <Select
                    id="edit_cat_kind"
                    name="kind"
                    defaultValue={editingCategory.kind ?? "concentrate"}
                  >
                    {categoryKinds.map((k) => (
                      <option key={k} value={k}>
                        {k.replace(/_/g, " ")}
                      </option>
                    ))}
                  </Select>
                </FormField>
                <label className="inline-flex items-center gap-2 text-sm text-ink">
                  <input
                    type="checkbox"
                    name="is_active"
                    value="1"
                    defaultChecked={editingCategory.is_active}
                  />
                  <span>Active category</span>
                </label>
                <div className="sm:col-span-3 flex justify-end">
                  <Button
                    type="submit"
                    size="sm"
                    loading={editCategoryPending}
                    className="bg-brand-600 text-white hover:bg-brand-700"
                  >
                    {t("common.save")}
                  </Button>
                </div>
              </form>
            </Card>
          )}
          <Card padded={false} className="overflow-hidden border border-line bg-surface">
            <DataTable
              columns={categoryTableColumns}
              rows={categories}
              rowKey={(r) => String(r.id)}
              caption={t("admin.feed.tabCategories")}
              empty={<EmptyState compact title={t("admin.feed.empty")} />}
            />
          </Card>
        </>
      )}

      {tab === "brands" && (
        <>
          {editingBrand && allowCatalogManage && (
            <Card className="mb-4 border border-line bg-surface p-5">
              <div className="mb-4 flex items-center justify-between gap-3">
                <h2 className="text-sm font-bold text-ink">
                  Edit brand · {editingBrand.brand_name}
                </h2>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => setEditingBrand(null)}
                >
                  {t("common.cancel")}
                </Button>
              </div>
              {editBrandState && !editBrandState.success && (
                <Alert tone="danger" className="mb-4">
                  {editBrandState.message}
                </Alert>
              )}
              <form
                key={editingBrand.id}
                action={editBrandAction}
                className="grid gap-4 sm:grid-cols-2"
              >
                <FormField label="Brand Name" htmlFor="edit_brand_name" required>
                  <Input
                    id="edit_brand_name"
                    name="brand_name"
                    required
                    defaultValue={editingBrand.brand_name}
                  />
                </FormField>
                <FormField label="Brand Type" htmlFor="edit_brand_type" required>
                  <Select
                    id="edit_brand_type"
                    name="brand_type"
                    defaultValue={editingBrand.brand_type ?? "other"}
                  >
                    <option value="feedax">Feedax</option>
                    <option value="other">Other Commercial</option>
                    <option value="unbranded">Local / Unbranded</option>
                  </Select>
                </FormField>
                <label className="inline-flex items-center gap-2 text-sm text-ink">
                  <input
                    type="checkbox"
                    name="is_active"
                    value="1"
                    defaultChecked={editingBrand.is_active}
                  />
                  <span>Active brand</span>
                </label>
                <div className="sm:col-span-2 flex justify-end">
                  <Button
                    type="submit"
                    size="sm"
                    loading={editBrandPending}
                    className="bg-brand-600 text-white hover:bg-brand-700"
                  >
                    {t("common.save")}
                  </Button>
                </div>
              </form>
            </Card>
          )}
          <Card padded={false} className="overflow-hidden border border-line bg-surface">
            <DataTable
              columns={brandTableColumns}
              rows={brands}
              rowKey={(r) => String(r.id)}
              caption="Feed Brands"
              empty={<EmptyState compact title="No brands registered." />}
            />
          </Card>
        </>
      )}

      <ConfirmDialog
        open={pendingFeedDelete !== null}
        title="Delete this feed record?"
        description="This permanently removes the feeding record. This cannot be undone."
        confirmLabel="Delete record"
        loading={endingPending}
        onCancel={() => {
          if (!endingPending) setPendingFeedDelete(null);
        }}
        onConfirm={confirmDeleteFeedRecord}
      />

      {tab === "units" && (
        <Card padded={false} className="overflow-hidden border border-line bg-surface">
          <DataTable
            columns={unitColumns}
            rows={units}
            rowKey={(r) => String(r.id)}
            caption={t("admin.feed.tabUnits")}
            empty={<EmptyState compact title={t("admin.feed.empty")} />}
          />
        </Card>
      )}
    </div>
  );
}
