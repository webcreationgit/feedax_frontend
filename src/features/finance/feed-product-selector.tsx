"use client";

import { Package, Plus, Search, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { TabStrip } from "@/components/ui/tabs";
import type {
  AdminFeedCategory,
  AdminFeedProduct,
} from "@/features/admin/feed/types";
import { useTranslation } from "@/hooks/use-translation";

export type ProductTypeTab = "feed" | "supplement" | "forage";

export interface SelectedFeedProduct {
  key: string;
  feed_product_id?: number;
  category_id?: number;
  product_name: string;
  product_type: ProductTypeTab;
  brand_name?: string | null;
  category_name?: string | null;
  default_unit_id?: number | null;
  default_unit_symbol?: string | null;
  is_feedax?: boolean;
  is_custom?: boolean;
}

export function classifyProductType(
  productType?: string | null,
  categoryKind?: string | null,
): ProductTypeTab {
  if (productType === "supplement" || productType === "forage" || productType === "feed") {
    return productType;
  }
  if (categoryKind === "supplement" || categoryKind === "mineral") return "supplement";
  if (categoryKind === "green_fodder" || categoryKind === "dry_fodder") return "forage";
  return "feed";
}

export function InlineFeedProductPicker({
  products,
  categories,
  selected,
  onChange,
  initialType = "feed",
  allowCustom = true,
}: {
  products: AdminFeedProduct[];
  categories: AdminFeedCategory[];
  selected: SelectedFeedProduct[];
  onChange: (next: SelectedFeedProduct[]) => void;
  initialType?: ProductTypeTab;
  allowCustom?: boolean;
}) {
  const { locale } = useTranslation();
  const isNe = locale === "ne";

  const [typeTab, setTypeTab] = useState<ProductTypeTab>(initialType);
  const [sourceFilter, setSourceFilter] = useState<"all" | "feedax" | "other">("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("");
  const [brandFilter, setBrandFilter] = useState<string>("");
  const [search, setSearch] = useState("");
  const [showCustomAdd, setShowCustomAdd] = useState(false);
  const [customName, setCustomName] = useState("");
  const [customCategoryId, setCustomCategoryId] = useState("");

  const categoryById = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories],
  );

  const relevantCategories = useMemo(
    () =>
      categories.filter((c) => {
        if (c.is_active === false) return false;
        return classifyProductType(c.product_type, c.kind) === typeTab;
      }),
    [categories, typeTab],
  );

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (p.is_active === false) return false;
      const cat = p.category?.id ? categoryById.get(p.category.id) : undefined;
      const pType = classifyProductType(p.product_type, cat?.kind ?? p.category?.kind ?? null);
      if (pType !== typeTab) return false;
      if (sourceFilter === "feedax" && !p.is_feedax_product) return false;
      if (sourceFilter === "other" && p.is_feedax_product) return false;
      if (categoryFilter && String(p.category?.id ?? "") !== categoryFilter) return false;
      if (brandFilter === "none" && p.brand) return false;
      if (brandFilter && brandFilter !== "none" && String(p.brand?.id ?? "") !== brandFilter) return false;
      if (!q) return true;
      const haystack = [
        p.product_name,
        p.product_name_ne,
        p.brand?.brand_name,
        cat?.name_en,
        cat?.name_ne,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [products, categoryById, typeTab, sourceFilter, categoryFilter, brandFilter, search]);

  const brandOptions = useMemo(() => {
    const map = new Map<number, string>();
    for (const p of products) {
      if (p.brand?.id) map.set(p.brand.id, p.brand.brand_name);
    }
    return [...map.entries()].sort((a, b) => a[1].localeCompare(b[1]));
  }, [products]);

  function toggleProduct(p: AdminFeedProduct) {
    const key = `p:${p.id}`;
    if (selected.some((item) => item.key === key)) {
      onChange(selected.filter((item) => item.key !== key));
      return;
    }
    const cat = p.category?.id ? categoryById.get(p.category.id) : undefined;
    onChange([
      ...selected,
      {
        key,
        feed_product_id: p.id,
        category_id: p.category?.id,
        product_name: isNe ? p.product_name_ne || p.product_name : p.product_name,
        product_type: classifyProductType(p.product_type, cat?.kind ?? p.category?.kind ?? null),
        brand_name: p.brand?.brand_name ?? null,
        category_name: cat
          ? isNe
            ? cat.name_ne
            : cat.name_en || cat.name_ne
          : p.category
            ? isNe
              ? p.category.name_ne
              : p.category.name_en || p.category.name_ne
            : null,
        default_unit_id: p.standard_unit?.id ?? null,
        default_unit_symbol: p.standard_unit?.unit_symbol ?? null,
        is_feedax: Boolean(p.is_feedax_product),
      },
    ]);
  }

  function addCustomProduct() {
    const trimmed = customName.trim();
    if (!trimmed) return;
    const catId = customCategoryId ? Number(customCategoryId) : undefined;
    const cat = catId ? categoryById.get(catId) : undefined;
    const key = `c:${trimmed.toLowerCase()}:${typeTab}`;
    if (!selected.some((d) => d.key === key)) {
      onChange([
        ...selected,
        {
          key,
          category_id: catId,
          product_name: trimmed,
          product_type: typeTab,
          category_name: cat ? (isNe ? cat.name_ne : cat.name_en || cat.name_ne) : null,
          is_custom: true,
        },
      ]);
    }
    setCustomName("");
    setShowCustomAdd(false);
  }

  return (
    <div className="space-y-3">
      {/* Step 1: Select Product Type */}
      <TabStrip<ProductTypeTab>
        ariaLabel={isNe ? "उत्पादन प्रकार" : "Product Type"}
        value={typeTab}
        onChange={(next) => {
          setTypeTab(next);
          setCategoryFilter("");
        }}
        items={[
          { id: "feed", label: isNe ? "दाना" : "Feed" },
          { id: "supplement", label: isNe ? "पूरक आहार" : "Supplements" },
          { id: "forage", label: isNe ? "घाँस तथा चारा" : "Forage" },
        ]}
      />

      {/* Search + Source Filter + Optional Category Filter */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
          <Input
            className="pl-9"
            placeholder={
              isNe
                ? "उत्पादन, ब्रान्ड वा कोटी खोज्नुहोस्..."
                : "Search by product name, brand, or category..."
            }
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="flex flex-wrap gap-1">
          {(
            [
              ["all", isNe ? "सबै उत्पादन" : "All Products"],
              ["feedax", isNe ? "हाम्रो FEEDAX" : "Our FEEDAX"],
              ["other", isNe ? "अन्य" : "Others"],
            ] as const
          ).map(([id, label]) => (
            <Button
              key={id}
              type="button"
              size="sm"
              variant={sourceFilter === id ? "primary" : "secondary"}
              onClick={() => setSourceFilter(id)}
            >
              {label}
            </Button>
          ))}
        </div>
        {relevantCategories.length > 0 && (
          <div className="w-44">
            <Select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label={isNe ? "कोटी फिल्टर" : "Category filter"}
            >
              <option value="">{isNe ? "सबै कोटी" : "All Categories"}</option>
              {relevantCategories.map((c) => (
                <option key={c.id} value={c.id}>
                  {isNe ? c.name_ne : c.name_en || c.name_ne}
                </option>
              ))}
            </Select>
          </div>
        )}
        <div className="w-44">
          <Select
            value={brandFilter}
            onChange={(e) => setBrandFilter(e.target.value)}
            aria-label={isNe ? "ब्रान्ड फिल्टर" : "Brand filter"}
          >
            <option value="">{isNe ? "सबै ब्रान्ड" : "All Brands"}</option>
            <option value="none">{isNe ? "ब्रान्ड नभएका" : "Unbranded"}</option>
            {brandOptions.map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </Select>
        </div>
      </div>

      {/* Selected Summary Pills (preserved across all 3 tabs!) */}
      {selected.length > 0 && (
        <div className="rounded-xl border border-brand-200 bg-brand-50/50 p-2.5">
          <p className="mb-1.5 text-xs font-bold text-brand-800">
            {isNe ? `छानिएका उत्पादन (${selected.length})` : `Selected Products (${selected.length})`}
          </p>
          <div className="flex flex-wrap gap-1.5">
            {selected.map((item) => (
              <span
                key={item.key}
                className="inline-flex items-center gap-1.5 rounded-full border border-brand-200 bg-surface px-2.5 py-1 text-xs font-semibold text-ink"
              >
                <span>{item.product_name}</span>
                <button
                  type="button"
                  onClick={() => onChange(selected.filter((x) => x.key !== item.key))}
                  className="text-muted hover:text-danger-600"
                  aria-label={`Remove ${item.product_name}`}
                >
                  <X className="size-3.5" />
                </button>
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Multi-Select Product Rows */}
      <div className="max-h-60 divide-y divide-line overflow-y-auto rounded-xl border border-line bg-surface">
        {filteredProducts.length === 0 ? (
          <p className="p-5 text-center text-sm text-muted">
            {isNe
              ? "यस प्रकारमा कुनै क्याटलग उत्पादन भेटिएन।"
              : "No catalog products match this filter."}
          </p>
        ) : (
          filteredProducts.map((p) => {
            const checked = selected.some((item) => item.key === `p:${p.id}`);
            const cat = p.category?.id ? categoryById.get(p.category.id) : undefined;
            const catLabel = cat
              ? isNe
                ? cat.name_ne
                : cat.name_en || cat.name_ne
              : p.category
                ? isNe
                  ? p.category.name_ne
                  : p.category.name_en || p.category.name_ne
                : null;

            return (
              <label
                key={p.id}
                className={`flex cursor-pointer items-center justify-between gap-3 px-3.5 py-2.5 text-sm transition-colors ${
                  checked ? "bg-brand-50/70" : "hover:bg-canvas"
                }`}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleProduct(p)}
                    className="size-4 shrink-0 accent-brand-600"
                  />
                  {p.image_path ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={`/api/feed-products/${p.id}/image`}
                      alt=""
                      className="size-8 shrink-0 rounded-md border border-line object-cover"
                    />
                  ) : (
                    <div className="grid size-8 shrink-0 place-items-center rounded-md border border-line bg-canvas text-muted">
                      <Package className="size-3.5" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-ink">
                      {isNe ? p.product_name_ne || p.product_name : p.product_name}
                    </p>
                    {(p.brand?.brand_name || catLabel) && (
                      <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-muted">
                        {p.brand?.brand_name && (
                          <Badge tone={p.is_feedax_product ? "brand" : "neutral"}>
                            {p.brand.brand_name}
                          </Badge>
                        )}
                        {catLabel && <span>{catLabel}</span>}
                      </div>
                    )}
                  </div>
                </div>
                {p.standard_unit?.unit_symbol && (
                  <span className="shrink-0 rounded-md bg-canvas px-2 py-0.5 text-xs font-semibold text-muted">
                    {p.standard_unit.unit_symbol}
                  </span>
                )}
              </label>
            );
          })
        )}
      </div>

      {/* Progressive disclosure for Local / Custom Product */}
      {allowCustom && (
        <div>
          {!showCustomAdd ? (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => setShowCustomAdd(true)}
            >
              <Plus className="size-4" />
              {isNe ? "स्थानीय / अन्य उत्पादन थप्नुहोस्" : "Add Local / Custom Product"}
            </Button>
          ) : (
            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-dashed border-line bg-canvas p-3">
              <div className="min-w-[180px] flex-1">
                <Input
                  placeholder={isNe ? "स्थानीय दाना वा घाँसको नाम..." : "Local feed or forage name..."}
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                />
              </div>
              {relevantCategories.length > 0 && (
                <div className="w-44">
                  <Select
                    value={customCategoryId}
                    onChange={(e) => setCustomCategoryId(e.target.value)}
                  >
                    <option value="">{isNe ? "कोटी (ऐच्छिक)" : "Category (Optional)"}</option>
                    {relevantCategories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {isNe ? c.name_ne : c.name_en || c.name_ne}
                      </option>
                    ))}
                  </Select>
                </div>
              )}
              <Button type="button" size="sm" onClick={addCustomProduct}>
                {isNe ? "थप्नुहोस्" : "Add"}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => setShowCustomAdd(false)}
              >
                {isNe ? "रद्द" : "Cancel"}
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function FeedProductSelector({
  open,
  onClose,
  products,
  categories,
  selected,
  onConfirm,
}: {
  open: boolean;
  onClose: () => void;
  products: AdminFeedProduct[];
  categories: AdminFeedCategory[];
  selected: SelectedFeedProduct[];
  onConfirm: (items: SelectedFeedProduct[]) => void;
}) {
  const { locale } = useTranslation();
  const isNe = locale === "ne";
  const [draft, setDraft] = useState<SelectedFeedProduct[]>(selected);

  useEffect(() => {
    if (open) setDraft(selected);
  }, [open, selected]);

  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="lg"
      title={isNe ? "उत्पादनहरू छान्नुहोस्" : "Select Products"}
      description={
        isNe
          ? "प्रकार छान्नुहोस् → एक वा धेरै उत्पादनमा टिक लगाउनुहोस्।"
          : "Select Product Type → Tick one or more products across Feed, Supplements, and Forage."
      }
    >
      <div className="space-y-4">
        <InlineFeedProductPicker
          products={products}
          categories={categories}
          selected={draft}
          onChange={setDraft}
        />
        <div className="flex justify-end gap-2 border-t border-line pt-3">
          <Button type="button" variant="secondary" onClick={onClose}>
            {isNe ? "रद्द" : "Cancel"}
          </Button>
          <Button
            type="button"
            onClick={() => {
              onConfirm(draft);
              onClose();
            }}
          >
            {isNe ? `छनोट लागू (${draft.length})` : `Confirm Selection (${draft.length})`}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
