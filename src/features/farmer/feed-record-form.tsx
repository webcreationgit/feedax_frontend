"use client";

import { ChevronDown, ChevronUp, Leaf, Pill, Wheat } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useMemo, useRef, useState } from "react";

import { FarmerFarmAnimalPicker } from "@/components/common/farmer-farm-animal-picker";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button, buttonStyles } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/ui/page-header";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toast";
import type { AdminAnimalGroup } from "@/features/admin/animals/types";
import { createFeedRecordAction } from "@/features/admin/feed/actions";
import type {
  AdminFeedCategory,
  AdminFeedProduct,
  AdminMeasurementUnit,
} from "@/features/admin/feed/types";
import type { LivestockPickerOptions } from "@/features/admin/picker-data";
import type { DisplayRuntimeSettings } from "@/features/admin/settings/types";
import type { AdminActionResult } from "@/features/admin/types";
import { submitFarmerAction } from "@/features/farmer/farmer-action-form";
import {
  savePreferredFarmerFarm,
  usePreferredFarmerFarm,
} from "@/features/farmer/labels";
import { useTranslation } from "@/hooks/use-translation";
import { formatNumber } from "@/lib/i18n/format";

export type FeedCategoryGroup = "feed" | "supplement" | "forage";
type FeedScope = "farm" | "animal" | "group";

const CATEGORY_KINDS: Record<FeedCategoryGroup, readonly string[]> = {
  feed: ["feed", "concentrate", "traditional", "other"],
  supplement: ["supplement", "mineral"],
  forage: ["green_fodder", "dry_fodder"],
};

function categoryMatches(kind: string | null | undefined, group: FeedCategoryGroup): boolean {
  if (group === "feed") {
    return !kind || CATEGORY_KINDS.feed.includes(kind);
  }
  return CATEGORY_KINDS[group].includes(kind ?? "");
}

export function FeedRecordForm({
  mode,
  backHref,
  pickerOptions,
  farmGroupsMap,
  feedProducts,
  feedCategories,
  measurementUnits,
  displaySettings,
  initialFarmerCode = "",
  initialFarmCode = "",
  initialAnimalCode = "",
  initialCategoryGroup = "feed",
}: {
  mode: "farmer" | "admin";
  backHref: string;
  pickerOptions: LivestockPickerOptions;
  farmGroupsMap: Record<string, AdminAnimalGroup[]>;
  feedProducts: AdminFeedProduct[];
  feedCategories: AdminFeedCategory[];
  measurementUnits: AdminMeasurementUnit[];
  displaySettings: DisplayRuntimeSettings | null;
  initialFarmerCode?: string;
  initialFarmCode?: string;
  initialAnimalCode?: string;
  initialCategoryGroup?: FeedCategoryGroup;
}) {
  const { t, locale } = useTranslation();
  const isNe = locale === "ne";
  const router = useRouter();
  const toast = useToast();
  const formRef = useRef<HTMLFormElement>(null);

  const preferredFarm = usePreferredFarmerFarm();
  const [selectedFarmerCode, setSelectedFarmerCode] = useState<string>(initialFarmerCode);
  const [manualFarmCode, setManualFarmCode] = useState<string | null>(
    initialFarmCode ? initialFarmCode : null,
  );
  const formFarmCode =
    manualFarmCode ??
    (mode === "farmer"
      ? initialFarmCode || preferredFarm || pickerOptions.farms[0]?.farm_code || ""
      : initialFarmCode);

  const [scope, setScope] = useState<FeedScope>(initialAnimalCode ? "animal" : "farm");
  const [formAnimalCode, setFormAnimalCode] = useState<string>(initialAnimalCode);
  const [feedCategory, setFeedCategory] = useState<FeedCategoryGroup>(initialCategoryGroup);
  const [feedSource, setFeedSource] = useState<string>("our_feeds");
  const [useCustomFeed, setUseCustomFeed] = useState<boolean>(feedProducts.length === 0);
  const [customCategoryId, setCustomCategoryId] = useState<string>("");
  const [selectedProductId, setSelectedProductId] = useState<string>("");
  const [quantityInput, setQuantityInput] = useState<string>("");
  const [selectedUnitId, setSelectedUnitId] = useState<string>(() => {
    if (displaySettings?.feed_default_unit_id) {
      return String(displaySettings.feed_default_unit_id);
    }
    const nonVolume = measurementUnits.find((u) => u.unit_type !== "volume");
    return nonVolume
      ? String(nonVolume.id)
      : measurementUnits[0]
        ? String(measurementUnits[0].id)
        : "";
  });
  const [quantityPeriod, setQuantityPeriod] = useState<"per_day" | "per_feeding">(
    displaySettings?.feed_default_period ?? "per_day",
  );
  const [feedsPerDay, setFeedsPerDay] = useState<string>(
    String(displaySettings?.feed_default_meals_per_day ?? 2),
  );
  const [showScheduleAdvanced, setShowScheduleAdvanced] = useState<boolean>(false);
  const [todayIso] = useState(() => new Date().toISOString().slice(0, 10));

  const [createState, createAction, isCreating] = useActionState(
    async (prev: AdminActionResult | null, fd: FormData) => {
      const res = await createFeedRecordAction(prev, fd);
      if (res.success) {
        toast.success(res.message);
        router.push(backHref);
        router.refresh();
      } else {
        toast.error(res.message);
      }
      return res;
    },
    null,
  );

  const allowCustomFeed = displaySettings?.feed_allow_custom_local ?? true;

  const farmAnimals = useMemo(() => {
    if (!formFarmCode) return pickerOptions.animals;
    return pickerOptions.animals.filter((a) => a.farm_code === formFarmCode);
  }, [formFarmCode, pickerOptions.animals]);

  const farmGroups = useMemo(() => {
    return formFarmCode ? (farmGroupsMap[formFarmCode] ?? []) : [];
  }, [formFarmCode, farmGroupsMap]);

  const availableUnits = useMemo(() => {
    return measurementUnits.filter(
      (unit) => feedCategory === "supplement" || unit.unit_type !== "volume",
    );
  }, [measurementUnits, feedCategory]);

  const selectedUnit = useMemo(() => {
    return (
      availableUnits.find((u) => String(u.id) === selectedUnitId) ??
      availableUnits[0] ??
      null
    );
  }, [availableUnits, selectedUnitId]);

  const selectedAnimalSpecies = useMemo(() => {
    if (scope !== "animal" || !formAnimalCode) return null;
    const matched = pickerOptions.animals.find((a) => a.animal_code === formAnimalCode);
    return matched?.animal_type ? matched.animal_type.toLowerCase() : null;
  }, [scope, formAnimalCode, pickerOptions.animals]);

  const visibleProducts = useMemo(() => {
    const matchesSpecies = (applicable?: string[] | null): boolean => {
      if (!selectedAnimalSpecies || !Array.isArray(applicable) || applicable.length === 0) {
        return true;
      }
      const norm = applicable.map((s) => s.toLowerCase());
      if (selectedAnimalSpecies === "cow" || selectedAnimalSpecies === "cattle") {
        return norm.includes("cow") || norm.includes("cattle");
      }
      return norm.includes(selectedAnimalSpecies);
    };

    const active = feedProducts.filter(
      (p) => p.is_active !== false && matchesSpecies(p.applicable_species),
    );
    const inCategory = active.filter((p) => categoryMatches(p.category?.kind, feedCategory));
    if (feedSource === "our_feeds") {
      return inCategory.filter((p) => p.is_feedax_product);
    }
    if (feedSource === "other_brand") {
      return inCategory.filter((p) => !p.is_feedax_product);
    }
    return [];
  }, [feedProducts, feedCategory, feedSource, selectedAnimalSpecies]);

  const customCategories = useMemo(
    () => feedCategories.filter((c) => categoryMatches(c.kind, feedCategory)),
    [feedCategories, feedCategory],
  );

  const customCategoryValue =
    customCategoryId || (customCategories[0] ? String(customCategories[0].id) : "");

  const showCustomForm =
    useCustomFeed || feedSource === "local_traditional" || visibleProducts.length === 0;

  const selectedProduct = useMemo(
    () => feedProducts.find((p) => String(p.id) === selectedProductId) ?? null,
    [feedProducts, selectedProductId],
  );

  const dailyPreview = useMemo(() => {
    const q = Number.parseFloat(quantityInput);
    if (!Number.isFinite(q) || q <= 0) return null;
    const mult =
      quantityPeriod === "per_feeding"
        ? Math.max(1, Number.parseInt(feedsPerDay || "1", 10) || 1)
        : 1;
    return q * mult;
  }, [quantityInput, quantityPeriod, feedsPerDay]);

  const sourceLabelFor = (source: "our_feeds" | "other_brand" | "local_traditional"): string => {
    if (source === "other_brand") return isNe ? "अन्य ब्रान्ड" : "Other brands";
    if (source === "local_traditional") {
      return isNe ? "स्थानीय / अन्य उत्पादन" : "Local / Other products";
    }
    if (feedCategory === "supplement") {
      return isNe ? "हाम्रा सप्लिमेन्ट (FEEDAX)" : "Our Supplements (FEEDAX)";
    }
    if (feedCategory === "forage") {
      return isNe ? "हाम्रो फोरेज (FEEDAX)" : "Our Forage (FEEDAX)";
    }
    return isNe ? "हाम्रो दाना (FEEDAX)" : "Our Feed (FEEDAX)";
  };

  const handleFarmChange = (nextFarm: string) => {
    setManualFarmCode(nextFarm);
    if (mode === "farmer") {
      savePreferredFarmerFarm(nextFarm);
    }
    setFormAnimalCode("");
  };

  const handleCategoryChange = (next: FeedCategoryGroup) => {
    setFeedCategory(next);
    setFeedSource("our_feeds");
    setSelectedProductId("");
    setUseCustomFeed(false);
    setCustomCategoryId("");
    if (next !== "supplement") {
      const current = measurementUnits.find((u) => String(u.id) === selectedUnitId);
      if (current?.unit_type === "volume") {
        const fallback = measurementUnits.find((u) => u.unit_type !== "volume");
        if (fallback) setSelectedUnitId(String(fallback.id));
      }
    }
  };

  const handleFeedSourceChange = (nextSource: string) => {
    setFeedSource(nextSource);
    setSelectedProductId("");
    setUseCustomFeed(nextSource === "local_traditional");
  };

  const handleProductChange = (productId: string) => {
    setSelectedProductId(productId);
    const matched = feedProducts.find((p) => String(p.id) === productId);
    if (matched?.standard_unit?.id) {
      setSelectedUnitId(String(matched.standard_unit.id));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={isNe ? "दाना अभिलेख थप्नुहोस्" : "Add Feeding Record"}
        description={
          isNe
            ? "दाना, पोषण सप्लिमेन्ट वा फोरेज प्रयोगको अभिलेख राख्नुहोस्।"
            : "Record feed, nutritional supplement, or forage usage for your farm or animals."
        }
        back={{
          href: backHref,
          label: isNe ? "दाना अभिलेखमा फर्कनुहोस्" : "Back to feed records",
        }}
      />

      <Card className="w-full space-y-5">
        {mode === "farmer" && pickerOptions.farms.length === 1 && (
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted">
              {isNe ? "छानिएको फार्म" : "Selected farm"}
            </span>
            <Badge tone="neutral">{pickerOptions.farms[0].farm_name}</Badge>
          </div>
        )}

        {createState && !createState.success && (
          <Alert tone="danger" title={createState.message} />
        )}

        <form
          ref={formRef}
          onSubmit={(event) => submitFarmerAction(event, createAction)}
          className="space-y-5"
        >
          {/* Farm context */}
          {mode === "farmer" ? (
            pickerOptions.farms.length === 1 ? (
              <input type="hidden" name="farm_code" value={pickerOptions.farms[0].farm_code} />
            ) : (
              <FormField label={t("farmer.panel.selectFarm")} htmlFor="ff-farm" required>
                <Select
                  id="ff-farm"
                  name="farm_code"
                  value={formFarmCode}
                  onChange={(e) => handleFarmChange(e.target.value)}
                  required
                >
                  <option value="">{t("farmer.panel.selectFarm")}</option>
                  {pickerOptions.farms.map((farm) => (
                    <option key={farm.farm_code} value={farm.farm_code}>
                      {farm.farm_name} ({farm.farm_code})
                    </option>
                  ))}
                </Select>
              </FormField>
            )
          ) : (
            <FarmerFarmAnimalPicker
              farmers={pickerOptions.farmers}
              farms={pickerOptions.farms}
              animals={pickerOptions.animals}
              farmerCode={selectedFarmerCode}
              farmCode={formFarmCode}
              animalCode={formAnimalCode}
              onChange={(next) => {
                setSelectedFarmerCode(next.farmerCode);
                setManualFarmCode(next.farmCode);
                setFormAnimalCode(next.animalCode);
              }}
              showAnimal={false}
              requiredFarm
              farmEmptyLabel="Select farm..."
            />
          )}

          {/* 1. Product category: Feed / Supplements / Forage */}
          <div className="space-y-2">
            <p className="text-sm font-semibold text-ink">
              {isNe ? "उत्पादन कोटी" : "Product category"}
            </p>
            <div className="grid grid-cols-3 gap-2.5">
              {(
                [
                  { id: "feed", label: isNe ? "दाना" : "Feed", Icon: Wheat },
                  { id: "supplement", label: isNe ? "सप्लिमेन्ट" : "Supplements", Icon: Pill },
                  { id: "forage", label: isNe ? "फोरेज" : "Forage", Icon: Leaf },
                ] as const
              ).map(({ id, label, Icon }) => {
                const active = feedCategory === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => handleCategoryChange(id)}
                    aria-pressed={active}
                    className={`flex flex-col items-center justify-center gap-1.5 rounded-xl border-2 px-2 py-4 text-sm font-bold transition-colors ${
                      active
                        ? "border-brand-700 bg-brand-900 text-white shadow-card"
                        : "border-line-strong bg-surface text-ink hover:border-brand-700 hover:bg-brand-50"
                    }`}
                  >
                    <Icon
                      className={`size-5 ${active ? "text-brand-300" : "text-brand-800"}`}
                      aria-hidden="true"
                    />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Product source */}
          <fieldset className="space-y-2">
            <legend className="text-sm font-semibold text-ink">
              {isNe ? "उत्पादन स्रोत" : "Product source"}
            </legend>
            <div className="flex flex-col gap-1 sm:flex-row sm:flex-wrap sm:gap-5">
              {(
                [
                  { id: "our_feeds", label: sourceLabelFor("our_feeds") },
                  { id: "other_brand", label: sourceLabelFor("other_brand") },
                  { id: "local_traditional", label: sourceLabelFor("local_traditional") },
                ] as const
              ).map((item) => (
                <label
                  key={item.id}
                  className="flex cursor-pointer items-center gap-2.5 rounded-lg px-1 py-1.5 text-sm font-medium text-ink"
                >
                  <input
                    type="radio"
                    name="feed_source"
                    value={item.id}
                    checked={feedSource === item.id}
                    onChange={() => handleFeedSourceChange(item.id)}
                    className="size-4 accent-brand-800"
                  />
                  {item.label}
                </label>
              ))}
            </div>
          </fieldset>

          {/* 3. Select product (or custom name) */}
          <div className="space-y-3">
            {!showCustomForm ? (
              <FormField
                label={isNe ? "उत्पादन छान्नुहोस्" : "Select product"}
                htmlFor="ff-prod"
                required
              >
                <Select
                  id="ff-prod"
                  name="feed_product_id"
                  value={selectedProductId}
                  onChange={(e) => handleProductChange(e.target.value)}
                  required
                >
                  <option value="">
                    {feedCategory === "supplement"
                      ? isNe ? "सप्लिमेन्ट छान्नुहोस्" : "Select supplement"
                      : feedCategory === "forage"
                        ? isNe ? "फोरेज छान्नुहोस्" : "Select forage"
                        : isNe ? "दाना छान्नुहोस्" : "Select feed"}
                  </option>
                  {visibleProducts.map((p) => (
                    <option key={p.id} value={p.id}>
                      {isNe && p.product_name_ne ? p.product_name_ne : p.product_name}
                      {p.brand?.brand_name ? ` (${p.brand.brand_name})` : ""}
                    </option>
                  ))}
                </Select>
              </FormField>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                <FormField
                  label={t("farmer.panel.feed.customName")}
                  htmlFor="ff-custom"
                  required
                >
                  <Input
                    id="ff-custom"
                    name="feed_name"
                    type="text"
                    placeholder={t("farmer.panel.feed.customPlaceholder")}
                    required
                  />
                </FormField>
                {(customCategories.length > 0 || feedCategories.length > 0) && (
                  <FormField label={t("admin.columns.category")} htmlFor="ff-cat" required>
                    <Select
                      id="ff-cat"
                      name="category_id"
                      value={
                        customCategoryValue ||
                        (feedCategories[0] ? String(feedCategories[0].id) : "")
                      }
                      onChange={(e) => setCustomCategoryId(e.target.value)}
                      required
                    >
                      {(customCategories.length > 0 ? customCategories : feedCategories).map(
                        (cat) => (
                          <option key={cat.id} value={cat.id}>
                            {isNe ? cat.name_ne : cat.name_en}
                          </option>
                        ),
                      )}
                    </Select>
                  </FormField>
                )}
              </div>
            )}

            {selectedProduct && (
              <div className="flex items-start gap-3 rounded-lg border border-line bg-surface p-2.5 text-xs text-muted">
                {selectedProduct.image_path && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={`/api/feed-products/${selectedProduct.id}/image`}
                    alt={selectedProduct.product_name}
                    className="size-12 shrink-0 rounded-lg border border-line object-cover"
                  />
                )}
                <div className="min-w-0">
                  <p className="font-semibold text-ink">
                    {isNe && selectedProduct.product_name_ne
                      ? selectedProduct.product_name_ne
                      : selectedProduct.product_name}
                    {selectedProduct.product_code ? ` · ${selectedProduct.product_code}` : ""}
                  </p>
                  {selectedProduct.packaging_info && (
                    <p>{isNe ? "प्याकेजिङ" : "Packaging"}: {selectedProduct.packaging_info}</p>
                  )}
                  {selectedProduct.approved_usage && (
                    <p>{isNe ? "स्वीकृत प्रयोग" : "Approved usage"}: {selectedProduct.approved_usage}</p>
                  )}
                </div>
              </div>
            )}

            {allowCustomFeed && feedSource !== "local_traditional" && visibleProducts.length > 0 && (
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-brand-800">
                <input
                  type="checkbox"
                  checked={useCustomFeed}
                  onChange={(e) => {
                    setUseCustomFeed(e.target.checked);
                    if (e.target.checked) setSelectedProductId("");
                  }}
                  className="size-4 accent-brand-800"
                />
                {isNe ? "सूचीमा नभए आफ्नै नाम लेख्नुहोस्" : "Not listed? Enter a custom name"}
              </label>
            )}
          </div>

          {/* 4. Quantity + Unit + Feeding date */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <FormField
              label={isNe ? "परिमाण" : "Quantity"}
              htmlFor="ff-qty"
              required
            >
              <Input
                id="ff-qty"
                name="quantity"
                type="number"
                inputMode="decimal"
                min="0.01"
                step="0.01"
                placeholder={isNe ? "परिमाण लेख्नुहोस्" : "Enter quantity"}
                value={quantityInput}
                onChange={(e) => setQuantityInput(e.target.value)}
                required
              />
            </FormField>

            <FormField label={isNe ? "इकाई" : "Unit"} htmlFor="ff-unit" required>
              <Select
                id="ff-unit"
                name="measurement_unit_id"
                value={selectedUnitId}
                onChange={(e) => setSelectedUnitId(e.target.value)}
                required
              >
                <option value="">{isNe ? "इकाई छान्नुहोस्" : "Select unit"}</option>
                {availableUnits.map((unit) => (
                  <option key={unit.id} value={unit.id}>
                    {isNe ? unit.unit_name_ne : unit.unit_name_en} ({unit.unit_symbol})
                  </option>
                ))}
              </Select>
            </FormField>

            <FormField
              label={isNe ? "दाना दिने मिति" : "Feeding date"}
              htmlFor="ff-start"
              required
            >
              <Input
                id="ff-start"
                name="start_date"
                type="date"
                defaultValue={todayIso}
                max={todayIso}
                required
              />
            </FormField>
          </div>

          {!showScheduleAdvanced && (
            <input type="hidden" name="quantity_period" value={quantityPeriod} />
          )}
          {!showScheduleAdvanced && quantityPeriod === "per_feeding" && (
            <input type="hidden" name="feeds_per_day" value={feedsPerDay} />
          )}

          {/* 6. Applicable to */}
          <fieldset className="space-y-2">
            <legend className="text-sm font-semibold text-ink">
              {isNe ? "कसलाई लागू हुने?" : "Applicable to"}
            </legend>
            <div className="flex flex-col gap-1 sm:flex-row sm:flex-wrap sm:gap-5">
              {(
                [
                  { id: "farm" as const, label: isNe ? "सम्पूर्ण फार्म" : "Entire farm" },
                  { id: "animal" as const, label: isNe ? "व्यक्तिगत पशु" : "Individual animal" },
                  ...(mode === "admin" || farmGroups.length > 0
                    ? [{ id: "group" as const, label: t("farmer.panel.scope.animalGroup") }]
                    : []),
                ]
              ).map((item) => (
                <label
                  key={item.id}
                  className="flex cursor-pointer items-center gap-2.5 rounded-lg px-1 py-1.5 text-sm font-medium text-ink"
                >
                  <input
                    type="radio"
                    name="feeding_scope"
                    value={item.id}
                    checked={scope === item.id}
                    onChange={() => setScope(item.id)}
                    className="size-4 accent-brand-800"
                  />
                  {item.label}
                </label>
              ))}
            </div>
          </fieldset>

          {scope === "animal" && (
            <FormField
              label={t("farmer.panel.selectAnimal")}
              htmlFor="ff-animal"
              required
            >
              <Select
                id="ff-animal"
                name="animal_code"
                value={formAnimalCode}
                onChange={(e) => setFormAnimalCode(e.target.value)}
                required
              >
                <option value="">{t("farmer.panel.selectAnimal")}</option>
                {farmAnimals.map((animal) => (
                  <option key={animal.animal_code} value={animal.animal_code}>
                    {animal.animal_name || animal.animal_code}
                    {animal.ear_tag_number ? ` · ${animal.ear_tag_number}` : ""}
                  </option>
                ))}
              </Select>
            </FormField>
          )}

          {scope === "group" && (
            <FormField
              label={t("farmer.panel.scope.animalGroup")}
              htmlFor="ff-group"
              required
            >
              <Select id="ff-group" name="animal_group_id" required defaultValue="">
                <option value="" disabled>
                  {farmGroups.length === 0
                    ? isNe
                      ? "पहिले फार्म छान्नुहोस् वा समूह बनाउनुहोस्"
                      : "Select a farm with an active animal group"
                    : t("farmer.panel.scope.animalGroup")}
                </option>
                {farmGroups.map((grp) => (
                  <option key={grp.id} value={grp.id}>
                    {grp.group_name} ({grp.members.filter((m) => m.is_active).length})
                  </option>
                ))}
              </Select>
            </FormField>
          )}

          {/* 7. Notes (optional) */}
          <FormField
            label={isNe ? "कैफियत (वैकल्पिक)" : "Notes (optional)"}
            htmlFor="ff-notes"
          >
            <Textarea
              id="ff-notes"
              name="notes"
              rows={2}
              placeholder={isNe ? "थप जानकारी" : "Additional information"}
            />
          </FormField>

          {/* Optional schedule / ration details */}
          <div>
            <button
              type="button"
              onClick={() => setShowScheduleAdvanced((v) => !v)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-800 hover:underline"
            >
              {showScheduleAdvanced ? (
                <ChevronUp className="size-3.5" aria-hidden="true" />
              ) : (
                <ChevronDown className="size-3.5" aria-hidden="true" />
              )}
              {isNe
                ? "तालिका विकल्प (पटक / अन्त्य मिति)"
                : "Schedule options (meals per day / end date)"}
            </button>

            {showScheduleAdvanced && (
              <div className="mt-3 grid gap-4 rounded-control border border-line bg-canvas/50 p-3.5 sm:grid-cols-2">
                <FormField
                  label={t("farmer.panel.feed.period")}
                  htmlFor="ff-period"
                  required
                >
                  <Select
                    id="ff-period"
                    name="quantity_period"
                    value={quantityPeriod}
                    onChange={(e) =>
                      setQuantityPeriod(e.target.value as "per_day" | "per_feeding")
                    }
                  >
                    <option value="per_day">{t("farmer.panel.feed.period.per_day")}</option>
                    <option value="per_feeding">
                      {t("farmer.panel.feed.period.per_feeding")}
                    </option>
                  </Select>
                </FormField>

                {quantityPeriod === "per_feeding" && (
                  <FormField
                    label={t("farmer.panel.feed.feedsPerDay")}
                    htmlFor="ff-fpd"
                    required
                  >
                    <Input
                      id="ff-fpd"
                      name="feeds_per_day"
                      type="number"
                      min="1"
                      max="10"
                      value={feedsPerDay}
                      onChange={(e) => setFeedsPerDay(e.target.value)}
                      required
                    />
                  </FormField>
                )}

                <FormField label={t("farmer.panel.feed.endDate")} htmlFor="ff-end">
                  <Input id="ff-end" name="end_date" type="date" max={todayIso} />
                </FormField>

                {mode === "admin" && (
                  <>
                    <FormField label="Animals Covered" htmlFor="ff-cov">
                      <Input id="ff-cov" name="animals_covered" type="number" min={1} />
                    </FormField>
                    <div className="sm:col-span-2">
                      <FormField label="Ingredients (Comma-separated)" htmlFor="ff-ing">
                        <Input
                          id="ff-ing"
                          name="ingredients_list"
                          placeholder="Maize, Mustard cake, Bran"
                        />
                      </FormField>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>

          {dailyPreview !== null && (
            <div className="flex items-center justify-between rounded-control border border-brand-200 bg-brand-50 px-4 py-2.5">
              <span className="text-xs font-semibold text-brand-800">
                {t("farmer.panel.feed.dailyPreview")}
              </span>
              <span className="text-base font-extrabold text-brand-900">
                {formatNumber(dailyPreview, locale, { maximumFractionDigits: 2 })}{" "}
                {selectedUnit?.unit_symbol ?? ""} / {t("dash.farm.perDay")}
              </span>
            </div>
          )}

          {/* 8. Save Record primary action */}
          <div className="flex flex-col-reverse gap-2 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-end">
            <Link
              href={backHref}
              className={buttonStyles({ variant: "secondary", className: "w-full sm:w-auto" })}
            >
              {t("farmer.panel.cancel")}
            </Link>
            <Button
              type="submit"
              disabled={isCreating}
              className="w-full bg-brand-800 text-white hover:bg-brand-900 sm:w-auto sm:min-w-44"
            >
              {isCreating
                ? t("farmer.panel.saving")
                : isNe
                  ? "अभिलेख सुरक्षित गर्नुहोस्"
                  : "Save Record"}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
