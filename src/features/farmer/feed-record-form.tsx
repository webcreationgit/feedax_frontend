"use client";

import { Check, Copy, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";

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
import type {
  AdminFeedCategory,
  AdminFeedProduct,
  AdminMeasurementUnit,
} from "@/features/admin/feed/types";
import type { LivestockPickerOptions } from "@/features/admin/picker-data";
import type { DisplayRuntimeSettings } from "@/features/admin/settings/types";
import {
  savePreferredFarmerFarm,
  usePreferredFarmerFarm,
} from "@/features/farmer/labels";
import {
  InlineFeedProductPicker,
  type ProductTypeTab,
  type SelectedFeedProduct,
} from "@/features/finance/feed-product-selector";
import { financeRequest } from "@/features/finance/finance-api";
import { useTranslation } from "@/hooks/use-translation";

export type FeedCategoryGroup = "feed" | "supplement" | "forage";
type RecordingScope = "farm" | "selected_animals" | "group" | "animal";

interface ProductQuantityRow extends SelectedFeedProduct {
  quantity: string;
  measurement_unit_id: string;
  quantity_basis: "total" | "per_animal";
  notes: string;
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
      : initialFarmCode ||
        (pickerOptions.farms.length === 1 ? pickerOptions.farms[0]?.farm_code ?? "" : ""));

  const [todayIso] = useState(() => new Date().toISOString().slice(0, 10));
  const [feedingDate, setFeedingDate] = useState<string>(todayIso);
  const [sessionSlot, setSessionSlot] = useState<"morning" | "afternoon" | "evening" | "custom">("morning");
  const [scope, setScope] = useState<RecordingScope>(initialAnimalCode ? "animal" : "farm");
  const [formAnimalCode, setFormAnimalCode] = useState<string>(initialAnimalCode);
  const [selectedAnimalCodes, setSelectedAnimalCodes] = useState<string[]>([]);
  const [groupId, setGroupId] = useState<string>("");
  const [generalNotes, setGeneralNotes] = useState<string>("");

  const fallbackUnitId = useMemo(() => {
    if (displaySettings?.feed_default_unit_id) {
      return String(displaySettings.feed_default_unit_id);
    }
    const kgUnit = measurementUnits.find((u) => u.unit_symbol.toLowerCase() === "kg");
    if (kgUnit) return String(kgUnit.id);
    const weightUnit = measurementUnits.find((u) => u.unit_type === "weight");
    return weightUnit ? String(weightUnit.id) : String(measurementUnits[0]?.id ?? "");
  }, [displaySettings?.feed_default_unit_id, measurementUnits]);

  const [rows, setRows] = useState<ProductQuantityRow[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);

  const farmAnimals = useMemo(() => {
    if (!formFarmCode) return [];
    return pickerOptions.animals.filter(
      (a) => a.farm_code === formFarmCode && (a.animal_status === "active" || !a.animal_status),
    );
  }, [formFarmCode, pickerOptions.animals]);

  const farmGroups = useMemo(
    () => (formFarmCode ? (farmGroupsMap[formFarmCode] ?? []) : []),
    [formFarmCode, farmGroupsMap],
  );

  function handleSelectionChange(nextSelected: SelectedFeedProduct[]) {
    setRows((prev) =>
      nextSelected.map((item) => {
        const existing = prev.find((r) => r.key === item.key);
        if (existing) return existing;
        return {
          ...item,
          quantity: "",
          measurement_unit_id: item.default_unit_id
            ? String(item.default_unit_id)
            : fallbackUnitId,
          quantity_basis: "total",
          notes: "",
        };
      }),
    );
  }

  function updateRow(key: string, patch: Partial<ProductQuantityRow>) {
    setRows((prev) => prev.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  }

  async function handleCopyPrevious() {
    if (!formFarmCode) {
      setErrorText(isNe ? "पहिले फार्म छान्नुहोस्।" : "Select a farm first.");
      return;
    }
    const previous = new Date(`${feedingDate}T00:00:00`);
    previous.setDate(previous.getDate() - 1);
    const previousDate = previous.toISOString().slice(0, 10);
    const res = await financeRequest<{
      sessions: Array<{
        feed_product_id: number | null;
        product_name: string;
        planned_quantity: number;
        actual_quantity: number | null;
        measurement_unit_id: number;
      }>;
    }>(`/farms/${encodeURIComponent(formFarmCode)}/feeding-sessions?date=${previousDate}`);
    if (!res.success || !res.data || res.data.sessions.length === 0) {
      toast.error(
        isNe ? "अघिल्लो दिनको दाना अभिलेख भेटिएन।" : "No feeding records found for the previous day.",
      );
      return;
    }
    const loaded: ProductQuantityRow[] = res.data.sessions.map((s, idx) => ({
      key: s.feed_product_id ? `p:${s.feed_product_id}` : `c:${s.product_name}:${idx}`,
      feed_product_id: s.feed_product_id ?? undefined,
      product_name: s.product_name,
      product_type: "feed",
      is_custom: !s.feed_product_id,
      quantity: String(s.actual_quantity ?? s.planned_quantity),
      measurement_unit_id: String(s.measurement_unit_id),
      quantity_basis: "total",
      notes: "",
    }));
    setRows(loaded);
    toast.success(isNe ? "तालिकाबाट उत्पादनहरू लोड गरियो।" : "Loaded products from feeding schedule.");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorText(null);

    if (!formFarmCode) {
      setErrorText(isNe ? "कृपया फार्म छान्नुहोस्।" : "Please select a farm.");
      return;
    }
    if (rows.length === 0) {
      setErrorText(
        isNe ? "कम्तीमा एउटा उत्पादन छान्नुहोस्।" : "Select at least one product before saving.",
      );
      return;
    }
    for (const r of rows) {
      if (!r.quantity || Number(r.quantity) <= 0 || !r.measurement_unit_id) {
        setErrorText(
          isNe
            ? `"${r.product_name}" को परिमाण र एकाइ भर्नुहोस्।`
            : `Enter a valid quantity and unit for "${r.product_name}".`,
        );
        return;
      }
    }

    setSubmitting(true);
    try {
      // Submit each selected product through the centralized adhoc confirmed feeding session endpoint
      // so both DailyFeedingSession, FeedRecord, stock deduction, and FarmFinanceEntry consumption cost sync atomically!
      for (const r of rows) {
        const res = await financeRequest(
          `/farms/${encodeURIComponent(formFarmCode)}/feeding-sessions/adhoc`,
          "POST",
          {
            session_key: crypto.randomUUID(),
            session_date: feedingDate,
            session_slot: sessionSlot,
            scope,
            animal_code: scope === "animal" ? formAnimalCode : undefined,
            animal_group_id: scope === "group" && groupId ? Number(groupId) : undefined,
            selected_animal_codes:
              scope === "selected_animals" ? selectedAnimalCodes : undefined,
            feed_product_id: r.feed_product_id,
            feed_name: r.is_custom ? r.product_name : undefined,
            category_id: r.category_id,
            quantity: Number(r.quantity),
            measurement_unit_id: Number(r.measurement_unit_id),
            quantity_basis: r.quantity_basis,
            notes: [r.notes, generalNotes].filter(Boolean).join(" · ") || undefined,
          },
        );

        if (!res.success) {
          setErrorText(res.message);
          return;
        }
      }

      toast.success(
        isNe ? "दाना उपभोग अभिलेख सुरक्षित भयो।" : "Feeding consumption record saved.",
      );
      router.push(backHref);
      router.refresh();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={isNe ? "दाना व्यवस्थापन" : "Feed Management"}
        title={isNe ? "दाना अभिलेख थप्नुहोस्" : "Add Feeding Record"}
        description={
          isNe
            ? "१. प्रकार छान्नुहोस् → २. उत्पादनहरूमा टिक लगाउनुहोस् → ३. परिमाण भर्नुहोस् → सुरक्षित गर्नुहोस्।"
            : "Select Product Type → Select one or more products → Enter quantities → Save."
        }
        back={{
          href: backHref,
          label: isNe ? "दाना अभिलेखमा फर्कनुहोस्" : "Back to Feeding Records",
        }}
        actions={
          <Button type="button" size="sm" variant="secondary" onClick={handleCopyPrevious}>
            <Copy className="size-4" />
            {isNe ? "अघिल्लो दिनको अभिलेख कपी" : "Copy previous record"}
          </Button>
        }
      />

      {errorText && <Alert tone="danger">{errorText}</Alert>}

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Section 1: Basic Information */}
        <Card className="space-y-4 p-5">
          <h2 className="border-b border-line pb-1.5 text-sm font-bold text-ink">
            {isNe ? "१. आधारभूत जानकारी" : "1. Basic Information"}
          </h2>

          {mode === "farmer" ? (
            pickerOptions.farms.length > 1 ? (
              <FormField label={t("farmer.panel.selectFarm")} htmlFor="fr-farm" required>
                <Select
                  id="fr-farm"
                  value={formFarmCode}
                  onChange={(e) => {
                    setManualFarmCode(e.target.value);
                    savePreferredFarmerFarm(e.target.value);
                    setFormAnimalCode("");
                    setSelectedAnimalCodes([]);
                  }}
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
            ) : null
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
                setSelectedAnimalCodes([]);
              }}
              showAnimal={false}
              requiredFarm
              farmEmptyLabel={isNe ? "फार्म छान्नुहोस्..." : "Select farm..."}
            />
          )}

          <div className="grid gap-4 sm:grid-cols-3">
            <FormField label={isNe ? "दाना खुवाएको मिति" : "Feeding Date"} htmlFor="fr-date" required>
              <Input
                id="fr-date"
                type="date"
                max={todayIso}
                value={feedingDate}
                onChange={(e) => setFeedingDate(e.target.value)}
                required
              />
            </FormField>

            <FormField label={isNe ? "दाना सत्र" : "Feeding Session"} htmlFor="fr-slot" required>
              <Select
                id="fr-slot"
                value={sessionSlot}
                onChange={(e) =>
                  setSessionSlot(e.target.value as "morning" | "afternoon" | "evening" | "custom")
                }
              >
                <option value="morning">{isNe ? "बिहान" : "Morning"}</option>
                <option value="evening">{isNe ? "बेलुका" : "Evening"}</option>
                <option value="afternoon">{isNe ? "दिउँसो" : "Afternoon"}</option>
                <option value="custom">{isNe ? "अन्य" : "Custom"}</option>
              </Select>
            </FormField>

            <FormField label={isNe ? "लागू हुने स्तर" : "Recording Level"} htmlFor="fr-scope" required>
              <Select
                id="fr-scope"
                value={scope}
                onChange={(e) => setScope(e.target.value as RecordingScope)}
              >
                <option value="farm">{isNe ? "सम्पूर्ण फार्म" : "Entire Farm"}</option>
                <option value="selected_animals">{isNe ? "छानिएका पशुहरू" : "Selected Animals"}</option>
                <option value="animal">{isNe ? "एकल पशु" : "Individual Animal"}</option>
                {farmGroups.length > 0 && (
                  <option value="group">{isNe ? "पशु समूह" : "Animal Group"}</option>
                )}
              </Select>
            </FormField>
          </div>

          {scope === "animal" && (
            <FormField label={isNe ? "पशु छान्नुहोस्" : "Select Animal"} htmlFor="fr-animal" required>
              <Select
                id="fr-animal"
                value={formAnimalCode}
                onChange={(e) => setFormAnimalCode(e.target.value)}
                required
              >
                <option value="">{isNe ? "पशु छान्नुहोस्..." : "Select animal..."}</option>
                {farmAnimals.map((a) => (
                  <option key={a.animal_code} value={a.animal_code}>
                    {a.animal_name || a.animal_code} ({a.animal_code})
                  </option>
                ))}
              </Select>
            </FormField>
          )}

          {scope === "selected_animals" && (
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-ink">
                {isNe ? "पशुहरू छान्नुहोस्" : "Select Applicable Animals"} ({selectedAnimalCodes.length})
              </p>
              <div className="grid max-h-36 gap-1.5 overflow-y-auto rounded-xl border border-line bg-canvas p-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {farmAnimals.map((a) => {
                  const checked = selectedAnimalCodes.includes(a.animal_code);
                  return (
                    <label key={a.animal_code} className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) =>
                          setSelectedAnimalCodes((prev) =>
                            e.target.checked
                              ? [...prev, a.animal_code]
                              : prev.filter((c) => c !== a.animal_code),
                          )
                        }
                        className="size-4 accent-brand-600"
                      />
                      <span className="truncate">
                        {a.animal_name || a.animal_code} ({a.animal_code})
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          {scope === "group" && farmGroups.length > 0 && (
            <FormField label={isNe ? "पशु समूह" : "Animal Group"} htmlFor="fr-group" required>
              <Select id="fr-group" value={groupId} onChange={(e) => setGroupId(e.target.value)} required>
                <option value="">{isNe ? "समूह छान्नुहोस्..." : "Select group..."}</option>
                {farmGroups.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.group_name}
                  </option>
                ))}
              </Select>
            </FormField>
          )}
        </Card>

        {/* Section 2: Select Product Type -> Select Multiple Products */}
        <Card className="space-y-4 p-5">
          <h2 className="border-b border-line pb-1.5 text-sm font-bold text-ink">
            {isNe
              ? "२. उत्पादन प्रकार छान्नुहोस् र उत्पादनहरूमा टिक लगाउनुहोस्"
              : "2. Select Product Type & Choose Products"}
          </h2>

          <InlineFeedProductPicker
            products={feedProducts}
            categories={feedCategories}
            selected={rows}
            onChange={handleSelectionChange}
            initialType={initialCategoryGroup as ProductTypeTab}
            allowCustom={displaySettings?.feed_allow_custom_local ?? true}
          />
        </Card>

        {/* Section 3: Enter Quantities for Selected Products */}
        <Card className="space-y-4 p-5">
          <h2 className="border-b border-line pb-1.5 text-sm font-bold text-ink">
            {isNe
              ? `३. छानिएका उत्पादनहरूको परिमाण भर्नुहोस् (${rows.length})`
              : `3. Enter Quantities for Selected Products (${rows.length})`}
          </h2>

          {rows.length === 0 ? (
            <p className="py-4 text-center text-sm text-muted">
              {isNe
                ? "माथिको सूचीबाट दाना, पूरक आहार वा घाँस उत्पादनमा टिक लगाउनुहोस्।"
                : "Tick one or more Feed, Supplement, or Forage products above to enter quantities."}
            </p>
          ) : (
            <div className="space-y-3">
              {rows.map((row) => (
                <div
                  key={row.key}
                  className="grid items-end gap-3 rounded-xl border border-line bg-canvas p-3.5 sm:grid-cols-12"
                >
                  <div className="sm:col-span-4">
                    <p className="font-semibold text-ink">{row.product_name}</p>
                    <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-muted">
                      <Badge tone="neutral">{row.product_type}</Badge>
                      {row.brand_name && (
                        <Badge tone={row.is_feedax ? "brand" : "neutral"}>
                          {row.brand_name}
                        </Badge>
                      )}
                      {row.category_name && <span>{row.category_name}</span>}
                    </div>
                  </div>

                  <div className="sm:col-span-2">
                    <FormField label={isNe ? "परिमाण" : "Quantity"} htmlFor={`qty-${row.key}`} required>
                      <Input
                        id={`qty-${row.key}`}
                        type="number"
                        step="0.01"
                        min="0.01"
                        placeholder="0.00"
                        value={row.quantity}
                        onChange={(e) => updateRow(row.key, { quantity: e.target.value })}
                        required
                      />
                    </FormField>
                  </div>

                  <div className="sm:col-span-3">
                    <FormField label={isNe ? "मापन एकाइ" : "Unit"} htmlFor={`unit-${row.key}`} required>
                      <Select
                        id={`unit-${row.key}`}
                        value={row.measurement_unit_id}
                        onChange={(e) => updateRow(row.key, { measurement_unit_id: e.target.value })}
                        required
                      >
                        <option value="">{isNe ? "छान्नुहोस्" : "Select unit"}</option>
                        {measurementUnits
                          .filter((u) => u.is_active !== false)
                          .map((u) => (
                            <option key={u.id} value={u.id}>
                              {u.unit_symbol} ({isNe ? u.unit_name_ne : u.unit_name_en})
                            </option>
                          ))}
                      </Select>
                    </FormField>
                  </div>

                  <div className="sm:col-span-2">
                    <FormField label={isNe ? "आधार" : "Basis"} htmlFor={`basis-${row.key}`}>
                      <Select
                        id={`basis-${row.key}`}
                        value={row.quantity_basis}
                        onChange={(e) =>
                          updateRow(row.key, {
                            quantity_basis: e.target.value as "total" | "per_animal",
                          })
                        }
                      >
                        <option value="total">{isNe ? "जम्मा" : "Total"}</option>
                        <option value="per_animal">{isNe ? "प्रति पशु" : "Per Animal"}</option>
                      </Select>
                    </FormField>
                  </div>

                  <div className="flex justify-end sm:col-span-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setRows((prev) => prev.filter((x) => x.key !== row.key))}
                      aria-label={`Remove ${row.product_name}`}
                    >
                      <Trash2 className="size-4 text-danger-600" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <FormField label={isNe ? "कैफियत (ऐच्छिक)" : "Notes (Optional)"} htmlFor="fr-notes">
            <Textarea
              id="fr-notes"
              rows={2}
              value={generalNotes}
              onChange={(e) => setGeneralNotes(e.target.value)}
            />
          </FormField>

          <div className="flex items-center justify-end gap-2 border-t border-line pt-4">
            <Link href={backHref} className={buttonStyles({ variant: "secondary" })}>
              {isNe ? "रद्द" : "Cancel"}
            </Link>
            <Button type="submit" loading={submitting} disabled={rows.length === 0}>
              <Check className="size-4" />
              {isNe ? "दाना अभिलेख सुरक्षित गर्नुहोस्" : "Save Feeding Record"}
            </Button>
          </div>
        </Card>
      </form>
    </div>
  );
}
