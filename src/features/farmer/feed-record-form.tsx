"use client";

import { ChevronDown, ChevronUp, Plus, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useMemo, useState } from "react";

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
type ProductLine = { id: number; productId: string; unitId: string };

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
  const [useCustomFeed, setUseCustomFeed] = useState<boolean>(feedProducts.length === 0);
  const [customCategoryId, setCustomCategoryId] = useState<string>("");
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
  const [productLines, setProductLines] = useState<ProductLine[]>(() => [{ id: 0, productId: "", unitId: selectedUnitId }]);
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

  const selectedUnit = measurementUnits.find((unit) => String(unit.id) === selectedUnitId);
  const activeCategories = feedCategories.filter((category) => category.is_active !== false);
  const customCategoryValue = customCategoryId || String(
    activeCategories.find((category) => categoryMatches(category.kind, initialCategoryGroup))?.id ??
    activeCategories[0]?.id ?? "",
  );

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

    return feedProducts.filter(
      (product) => product.is_active !== false && matchesSpecies(product.applicable_species),
    ).sort((a, b) =>
      Number(categoryMatches(b.category?.kind, initialCategoryGroup)) -
      Number(categoryMatches(a.category?.kind, initialCategoryGroup)),
    );
  }, [feedProducts, initialCategoryGroup, selectedAnimalSpecies]);

  const showCustomForm = allowCustomFeed && (useCustomFeed || visibleProducts.length === 0);

  const dailyPreview = useMemo(() => {
    const q = Number.parseFloat(quantityInput);
    if (!Number.isFinite(q) || q <= 0) return null;
    const mult =
      quantityPeriod === "per_feeding"
        ? Math.max(1, Number.parseInt(feedsPerDay || "1", 10) || 1)
        : 1;
    return q * mult;
  }, [quantityInput, quantityPeriod, feedsPerDay]);

  const handleFarmChange = (nextFarm: string) => {
    setManualFarmCode(nextFarm);
    if (mode === "farmer") {
      savePreferredFarmerFarm(nextFarm);
    }
    setFormAnimalCode("");
  };

  function updateProductLine(id: number, changes: Partial<Omit<ProductLine, "id">>) {
    setProductLines((lines) => lines.map((line) => line.id === id ? { ...line, ...changes } : line));
  }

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
          <Alert tone="danger" title={createState.message}>
            {Object.values(createState.errors ?? {}).flat().map((error, index) => <p key={index}>{error}</p>)}
          </Alert>
        )}

        <form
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

          <fieldset className="space-y-3">
            <legend className="text-sm font-semibold text-ink">{isNe ? "दाना उत्पादन" : "Feed products"}</legend>
            {showCustomForm ? (
              <div className="grid gap-3 sm:grid-cols-2">
                <input type="hidden" name="feed_source" value="local_traditional" />
                <FormField label={t("farmer.panel.feed.customName")} htmlFor="ff-custom" required>
                  <Input id="ff-custom" name="feed_name" required maxLength={200} />
                </FormField>
                <FormField label={t("admin.columns.category")} htmlFor="ff-category" required>
                  <Select id="ff-category" name="category_id" value={customCategoryValue} onChange={(event) => setCustomCategoryId(event.target.value)} required>
                    <option value="">{isNe ? "कोटी छान्नुहोस्" : "Select category"}</option>
                    {activeCategories.map((category) => (
                      <option key={category.id} value={category.id}>
                        {isNe ? category.name_ne : category.name_en}
                      </option>
                    ))}
                  </Select>
                </FormField>
                <FormField label={isNe ? "परिमाण" : "Quantity"} htmlFor="ff-custom-quantity" required>
                  <Input id="ff-custom-quantity" name="quantity" type="number" inputMode="decimal" min="0.001" step="0.001" value={quantityInput} onChange={(event) => setQuantityInput(event.target.value)} required />
                </FormField>
                <FormField label={isNe ? "इकाई" : "Unit"} htmlFor="ff-custom-unit" required>
                  <Select id="ff-custom-unit" name="measurement_unit_id" value={selectedUnitId} onChange={(event) => setSelectedUnitId(event.target.value)} required>
                    <option value="">{isNe ? "इकाई छान्नुहोस्" : "Select unit"}</option>
                    {measurementUnits.map((unit) => (
                      <option key={unit.id} value={unit.id}>
                        {isNe ? unit.unit_name_ne : unit.unit_name_en} ({unit.unit_symbol})
                      </option>
                    ))}
                  </Select>
                </FormField>
              </div>
            ) : visibleProducts.length === 0 ? (
              <Alert tone="warning">{isNe ? "छान्न मिल्ने उत्पादन छैन।" : "No matching products are available."}</Alert>
            ) : (
              <>
                {productLines.map((line) => {
                  const product = visibleProducts.find((item) => String(item.id) === line.productId);
                  return (
                    <div key={line.id} className="space-y-2 rounded-control border border-line p-3">
                      <div className="grid items-start gap-3 sm:grid-cols-[2fr_1fr_1fr_auto]">
                        <FormField label={isNe ? "उत्पादन" : "Product"} htmlFor={`ff-product-${line.id}`} required>
                          <Select
                            id={`ff-product-${line.id}`}
                            name="record_product_id"
                            value={product ? line.productId : ""}
                            onChange={(event) => {
                              const item = visibleProducts.find((option) => String(option.id) === event.target.value);
                              updateProductLine(line.id, {
                                productId: event.target.value,
                                unitId: item?.standard_unit ? String(item.standard_unit.id) : line.unitId,
                              });
                            }}
                            required
                          >
                            <option value="">{isNe ? "उत्पादन छान्नुहोस्" : "Select product"}</option>
                            {visibleProducts.map((item) => (
                              <option key={item.id} value={item.id} disabled={productLines.some((other) => other.id !== line.id && other.productId === String(item.id))}>
                                {isNe && item.product_name_ne ? item.product_name_ne : item.product_name}
                                {item.brand?.brand_name ? ` · ${item.brand.brand_name}` : ""}
                              </option>
                            ))}
                          </Select>
                        </FormField>
                        <FormField label={isNe ? "परिमाण" : "Quantity"} htmlFor={`ff-quantity-${line.id}`} required>
                          <Input id={`ff-quantity-${line.id}`} name="record_product_quantity" type="number" inputMode="decimal" min="0.001" step="0.001" required />
                        </FormField>
                        <FormField label={isNe ? "इकाई" : "Unit"} htmlFor={`ff-unit-${line.id}`} required>
                          <Select id={`ff-unit-${line.id}`} name="record_product_unit_id" value={line.unitId} onChange={(event) => updateProductLine(line.id, { unitId: event.target.value })} required>
                            <option value="">{isNe ? "इकाई छान्नुहोस्" : "Select unit"}</option>
                            {measurementUnits.map((unit) => (
                              <option key={unit.id} value={unit.id}>
                                {isNe ? unit.unit_name_ne : unit.unit_name_en} ({unit.unit_symbol})
                              </option>
                            ))}
                          </Select>
                        </FormField>
                        {productLines.length > 1 && (
                          <Button type="button" variant="ghost" size="sm" className="self-end" onClick={() => setProductLines((lines) => lines.filter((item) => item.id !== line.id))}>
                            <X aria-hidden="true" />
                            {isNe ? "हटाउनुहोस्" : "Remove"}
                          </Button>
                        )}
                      </div>
                      {product?.category && (
                        <p className="text-xs text-muted">{isNe ? product.category.name_ne : product.category.name_en}</p>
                      )}
                    </div>
                  );
                })}
                {productLines.length < Math.min(visibleProducts.length, 10) && (
                  <Button type="button" size="sm" variant="secondary" onClick={() => setProductLines((lines) => [
                    ...lines, { id: (lines.at(-1)?.id ?? 0) + 1, productId: "", unitId: selectedUnitId },
                  ])}>
                    <Plus aria-hidden="true" />
                    {isNe ? "अर्को उत्पादन थप्नुहोस्" : "Add another product"}
                  </Button>
                )}
              </>
            )}
            {allowCustomFeed && visibleProducts.length > 0 && (
              <Button type="button" size="sm" variant="ghost" onClick={() => setUseCustomFeed(!showCustomForm)}>
                {showCustomForm
                  ? isNe ? "सूचीबाट छान्नुहोस्" : "Choose from catalogue"
                  : isNe ? "स्थानीय दाना लेख्नुहोस्" : "Enter a local feed"}
              </Button>
            )}
          </fieldset>

          <FormField label={isNe ? "दाना दिने मिति" : "Feeding date"} htmlFor="ff-start" required>
            <Input id="ff-start" name="start_date" type="date" defaultValue={todayIso} max={todayIso} required />
          </FormField>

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
                    {showCustomForm && <div className="sm:col-span-2">
                      <FormField label="Ingredients (Comma-separated)" htmlFor="ff-ing">
                        <Input
                          id="ff-ing"
                          name="ingredients_list"
                          placeholder="Maize, Mustard cake, Bran"
                        />
                      </FormField>
                    </div>}
                  </>
                )}
              </div>
            )}
          </div>

          {showCustomForm && dailyPreview !== null && (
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
              disabled={isCreating || (!showCustomForm && visibleProducts.length === 0)}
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
