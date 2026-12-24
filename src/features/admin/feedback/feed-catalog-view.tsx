"use client";

import { MoreVertical, Package, Pencil, Plus, Power, Search } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button, buttonStyles } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { DropdownMenu } from "@/components/ui/dropdown-menu";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/ui/page-header";
import { Pagination } from "@/components/ui/pagination";
import { Select } from "@/components/ui/select";
import { TabStrip } from "@/components/ui/tabs";
import type {
  AdminBrand,
  AdminFeedCategory,
  AdminFeedProduct,
} from "@/features/admin/feed/types";
import { financeRequest } from "@/features/finance/finance-api";
import { useTranslation } from "@/hooks/use-translation";

type CatalogTab = "products" | "categories" | "brands";

const TYPE_TO_DEFAULT_KIND: Record<"feed" | "supplement" | "forage", string> = {
  feed: "feed",
  supplement: "supplement",
  forage: "green_fodder",
};

export function FeedCatalogView({
  products,
  brands,
  categories,
  canManage = false,
  initialTab = "products",
  filters = { q: "", productType: "", categoryId: "", brandId: "", status: "" },
  page = 1,
  pageCount = 1,
  total = 0,
  pageSize = 15,
}: {
  products: AdminFeedProduct[];
  brands: AdminBrand[];
  categories: AdminFeedCategory[];
  canManage?: boolean;
  initialTab?: CatalogTab;
  filters?: {
    q: string;
    productType: string;
    categoryId: string;
    brandId: string;
    status: string;
  };
  page?: number;
  pageCount?: number;
  total?: number;
  pageSize?: number;
}) {
  const { locale } = useTranslation();
  const isNe = locale === "ne";
  const router = useRouter();

  const [tab, setTab] = useState<CatalogTab>(initialTab);
  const [searchText, setSearchText] = useState(filters.q);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ tone: "success" | "danger"; text: string } | null>(null);

  // Category modal state
  const [catModal, setCatModal] = useState<{ open: boolean; editing: AdminFeedCategory | null }>({
    open: false,
    editing: null,
  });
  const [catType, setCatType] = useState<"feed" | "supplement" | "forage">("feed");
  const [catNameNe, setCatNameNe] = useState("");
  const [catNameEn, setCatNameEn] = useState("");
  const [catDesc, setCatDesc] = useState("");
  const [catOrder, setCatOrder] = useState("0");
  const [catActive, setCatActive] = useState(true);

  // Brand modal state
  const [brandModal, setBrandModal] = useState<{ open: boolean; editing: AdminBrand | null }>({
    open: false,
    editing: null,
  });
  const [brandName, setBrandName] = useState("");
  const [brandType, setBrandType] = useState<"feedax" | "other" | "unbranded">("other");
  const [brandDesc, setBrandDesc] = useState("");
  const [brandCountries, setBrandCountries] = useState<string[]>(["NP", "IN"]);
  const [brandActive, setBrandActive] = useState(true);

  function pushProductFilters(patch: Partial<typeof filters> & { page?: number }) {
    const next = { ...filters, ...patch };
    const params = new URLSearchParams();
    if (next.q) params.set("q", next.q);
    if (next.productType) params.set("type", next.productType);
    if (next.categoryId) params.set("category", next.categoryId);
    if (next.brandId) params.set("brand", next.brandId);
    if (next.status) params.set("status", next.status);
    if (patch.page && patch.page > 1) params.set("page", String(patch.page));
    const qs = params.toString();
    router.push(qs ? `/admin/feed/catalog?${qs}` : "/admin/feed/catalog");
  }

  function openCategoryModal(existing?: AdminFeedCategory) {
    const resolvedType =
      existing?.product_type ??
      (existing?.kind === "supplement" || existing?.kind === "mineral"
        ? "supplement"
        : existing?.kind === "green_fodder" || existing?.kind === "dry_fodder"
          ? "forage"
          : "feed");
    setCatType(resolvedType);
    setCatNameNe(existing?.name_ne ?? "");
    setCatNameEn(existing?.name_en ?? "");
    setCatDesc(existing?.description ?? "");
    setCatOrder(String(existing?.display_order ?? 0));
    setCatActive(existing ? existing.is_active : true);
    setCatModal({ open: true, editing: existing ?? null });
  }

  async function saveCategory() {
    setBusy(true);
    setFeedback(null);
    try {
      const editing = catModal.editing;
      const res = await financeRequest(
        editing ? `/feed-categories/${editing.id}` : "/feed-categories",
        editing ? "PATCH" : "POST",
        {
          product_type: catType,
          kind: TYPE_TO_DEFAULT_KIND[catType],
          name_ne: catNameNe.trim(),
          name_en: catNameEn.trim() || null,
          description: catDesc.trim() || null,
          display_order: Number(catOrder) || 0,
          is_active: catActive,
        },
      );
      if (!res.success) {
        setFeedback({ tone: "danger", text: res.message });
        return;
      }
      setCatModal({ open: false, editing: null });
      setFeedback({ tone: "success", text: isNe ? "कोटी सुरक्षित भयो।" : "Category saved." });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  function openBrandModal(existing?: AdminBrand) {
    setBrandName(existing?.brand_name ?? "");
    setBrandType(
      existing?.brand_type === "feedax" || existing?.brand_type === "unbranded"
        ? existing.brand_type
        : "other",
    );
    setBrandDesc(existing?.description ?? "");
    setBrandCountries(existing?.country_codes?.length ? existing.country_codes : ["NP", "IN"]);
    setBrandActive(existing ? existing.is_active : true);
    setBrandModal({ open: true, editing: existing ?? null });
  }

  async function saveBrand() {
    setBusy(true);
    setFeedback(null);
    try {
      const editing = brandModal.editing;
      const res = await financeRequest(
        editing ? `/brands/${editing.id}` : "/brands",
        editing ? "PATCH" : "POST",
        {
          brand_name: brandName.trim(),
          brand_type: brandType,
          description: brandDesc.trim() || null,
          country_codes: brandCountries,
          is_active: brandActive,
        },
      );
      if (!res.success) {
        setFeedback({ tone: "danger", text: res.message });
        return;
      }
      setBrandModal({ open: false, editing: null });
      setFeedback({ tone: "success", text: isNe ? "ब्रान्ड सुरक्षित भयो।" : "Brand saved." });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function toggleStatus(endpoint: string, currentActive: boolean) {
    setBusy(true);
    try {
      const res = await financeRequest(endpoint, "PATCH", { is_active: !currentActive });
      if (!res.success) {
        setFeedback({ tone: "danger", text: res.message });
        return;
      }
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  const productTypeBadge = (p: AdminFeedProduct) => {
    const t =
      p.product_type ??
      (p.category?.kind === "supplement" || p.category?.kind === "mineral"
        ? "supplement"
        : p.category?.kind === "green_fodder" || p.category?.kind === "dry_fodder"
          ? "forage"
          : "feed");
    if (t === "supplement") {
      return <Badge tone="violet">{isNe ? "पूरक आहार" : "Supplement"}</Badge>;
    }
    if (t === "forage") {
      return <Badge tone="success">{isNe ? "घाँस तथा चारा" : "Forage"}</Badge>;
    }
    return <Badge tone="info">{isNe ? "दाना" : "Feed"}</Badge>;
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={isNe ? "दाना व्यवस्थापन" : "Feed Management"}
        title={isNe ? "उत्पादन क्याटलग" : "Product Catalog"}
        description={
          isNe
            ? "दाना, पूरक आहार र घाँस तथा चाराका लागि एकीकृत उत्पादन, कोटी र ब्रान्ड व्यवस्थापन।"
            : "Centralized catalog for Feed, Supplements, and Forage across FEEDAX, partner brands, and local feeds."
        }
        actions={
          canManage ? (
            tab === "products" ? (
              <Link href="/admin/feed/catalog/create" className={buttonStyles({ size: "sm" })}>
                <Plus className="size-4" />
                {isNe ? "नयाँ उत्पादन" : "Add Product"}
              </Link>
            ) : tab === "categories" ? (
              <Button size="sm" onClick={() => openCategoryModal()}>
                <Plus className="size-4" />
                {isNe ? "कोटी थप्नुहोस्" : "Add Category"}
              </Button>
            ) : (
              <Button size="sm" onClick={() => openBrandModal()}>
                <Plus className="size-4" />
                {isNe ? "ब्रान्ड थप्नुहोस्" : "Add Brand"}
              </Button>
            )
          ) : undefined
        }
      />

      {feedback && <Alert tone={feedback.tone}>{feedback.text}</Alert>}

      <TabStrip<CatalogTab>
        ariaLabel={isNe ? "क्याटलग खण्डहरू" : "Product Catalog sections"}
        value={tab}
        onChange={setTab}
        items={[
          { id: "products", label: `${isNe ? "उत्पादनहरू" : "Products"} (${total})` },
          { id: "categories", label: `${isNe ? "कोटीहरू" : "Categories"} (${categories.length})` },
          { id: "brands", label: `${isNe ? "ब्रान्डहरू" : "Brands"} (${brands.length})` },
        ]}
      />

      {/* TAB 1: PRODUCTS */}
      {tab === "products" && (
        <div className="space-y-4">
          <Card className="space-y-3 p-4">
            {/* Product-type filter pills */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    ["", isNe ? "सबै प्रकार" : "All Types"],
                    ["feed", isNe ? "दाना (Feed)" : "Feed"],
                    ["supplement", isNe ? "पूरक आहार (Supplements)" : "Supplements"],
                    ["forage", isNe ? "घाँस तथा चारा (Forage)" : "Forage"],
                  ] as const
                ).map(([typeVal, label]) => (
                  <Button
                    key={typeVal || "all"}
                    size="sm"
                    variant={filters.productType === typeVal ? "primary" : "secondary"}
                    onClick={() => pushProductFilters({ productType: typeVal, categoryId: "", page: 1 })}
                  >
                    {label}
                  </Button>
                ))}
              </div>
            </div>

            {/* Compact Search + Optional Category, Brand & Status Filters */}
            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
              <form
                className="relative lg:col-span-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  pushProductFilters({ q: searchText.trim(), page: 1 });
                }}
              >
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
                <Input
                  className="pl-9"
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  placeholder={isNe ? "उत्पादन वा कोड खोज्नुहोस्..." : "Search product name or code..."}
                />
              </form>

              <Select
                value={filters.categoryId}
                onChange={(e) => pushProductFilters({ categoryId: e.target.value, page: 1 })}
                aria-label={isNe ? "कोटी फिल्टर" : "Filter by category"}
              >
                <option value="">{isNe ? "सबै कोटी" : "All Categories"}</option>
                {categories
                  .filter((c) => !filters.productType || (c.product_type ?? "feed") === filters.productType)
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {isNe ? c.name_ne : c.name_en || c.name_ne}
                    </option>
                  ))}
              </Select>

              <Select
                value={filters.brandId}
                onChange={(e) => pushProductFilters({ brandId: e.target.value, page: 1 })}
                aria-label={isNe ? "ब्रान्ड फिल्टर" : "Filter by brand"}
              >
                <option value="">{isNe ? "सबै ब्रान्ड" : "All Brands"}</option>
                {brands.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.brand_name}
                  </option>
                ))}
              </Select>

              <Select
                value={filters.status}
                onChange={(e) => pushProductFilters({ status: e.target.value, page: 1 })}
                aria-label={isNe ? "स्थिति फिल्टर" : "Filter by status"}
              >
                <option value="">{isNe ? "सबै स्थिति" : "All Statuses"}</option>
                <option value="active">{isNe ? "सक्रिय" : "Active"}</option>
                <option value="inactive">{isNe ? "निष्क्रिय" : "Inactive"}</option>
              </Select>
            </div>
          </Card>

          <Card padded={false} className="overflow-hidden">
            {products.length === 0 ? (
              <p className="px-4 py-10 text-center text-sm text-muted">
                {isNe ? "चयन गरिएको फिल्टरमा कुनै उत्पादन भेटिएन।" : "No products match the current filters."}
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-line bg-canvas text-xs font-semibold uppercase text-muted">
                      <th className="px-4 py-2.5">{isNe ? "उत्पादन" : "Product"}</th>
                      <th className="px-3 py-2.5">{isNe ? "प्रकार" : "Type"}</th>
                      <th className="px-3 py-2.5">{isNe ? "कोटी / ब्रान्ड" : "Category & Brand"}</th>
                      <th className="px-3 py-2.5">{isNe ? "इकाई" : "Default Unit"}</th>
                      <th className="px-3 py-2.5">{isNe ? "देश" : "Countries"}</th>
                      <th className="px-3 py-2.5">{isNe ? "स्थिति" : "Status"}</th>
                      <th className="px-3 py-2.5 text-right">{isNe ? "कार्य" : "Actions"}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {products.map((product) => (
                      <tr key={product.id} className="hover:bg-canvas/50">
                        <td className="px-4 py-2.5">
                          <div className="flex items-center gap-3">
                            {product.image_path ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={`/api/feed-products/${product.id}/image`}
                                alt={product.product_name}
                                className="size-10 shrink-0 rounded-lg border border-line object-cover"
                              />
                            ) : (
                              <div className="grid size-10 shrink-0 place-items-center rounded-lg border border-line bg-canvas text-muted">
                                <Package className="size-4" />
                              </div>
                            )}
                            <div className="min-w-0">
                              <p className="truncate font-semibold text-ink">
                                {isNe
                                  ? product.product_name_ne || product.product_name
                                  : product.product_name}
                              </p>
                              <p className="truncate text-xs text-muted">
                                {isNe
                                  ? product.product_name !== product.product_name_ne
                                    ? product.product_name
                                    : ""
                                  : product.product_name_ne ?? ""}
                                {product.product_code ? ` · ${product.product_code}` : ""}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-2.5">{productTypeBadge(product)}</td>
                        <td className="px-3 py-2.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {product.brand ? (
                              <Badge tone={product.is_feedax_product ? "brand" : "neutral"}>
                                {product.brand.brand_name}
                              </Badge>
                            ) : null}
                            {product.category ? (
                              <span className="text-xs text-muted">
                                {isNe
                                  ? product.category.name_ne
                                  : product.category.name_en || product.category.name_ne}
                              </span>
                            ) : !product.brand ? (
                              <span className="text-xs text-muted">{isNe ? "स्थानीय" : "Local / Unbranded"}</span>
                            ) : null}
                          </div>
                        </td>
                        <td className="px-3 py-2.5">
                          <span className="font-medium text-ink">
                            {product.standard_unit?.unit_symbol ?? "—"}
                          </span>
                          {product.pack_size && product.pack_unit ? (
                            <span className="block text-xs text-muted">
                              {product.package_type ? `${product.package_type}: ` : ""}
                              {product.pack_size} {product.pack_unit.unit_symbol}
                            </span>
                          ) : null}
                        </td>
                        <td className="px-3 py-2.5 text-xs text-muted">
                          {product.country_codes && product.country_codes.length > 0
                            ? product.country_codes.join(", ")
                            : isNe
                              ? "सबै देश"
                              : "All"}
                        </td>
                        <td className="px-3 py-2.5">
                          <Badge tone={product.is_active ? "success" : "neutral"}>
                            {product.is_active
                              ? isNe
                                ? "सक्रिय"
                                : "Active"
                              : isNe
                                ? "निष्क्रिय"
                                : "Inactive"}
                          </Badge>
                        </td>
                        <td className="px-3 py-2.5 text-right">
                          {canManage && (
                            <DropdownMenu
                              iconOnly
                              variant="ghost"
                              size="sm"
                              triggerLabel={isNe ? "कार्यहरू" : "Product actions"}
                              triggerIcon={<MoreVertical className="size-4" />}
                              entries={[
                                {
                                  label: isNe ? "सम्पादन गर्नुहोस्" : "Edit Product",
                                  icon: <Pencil className="size-4" />,
                                  href: `/admin/feed/catalog/${product.id}/edit`,
                                },
                                {
                                  label: product.is_active
                                    ? isNe
                                      ? "निष्क्रिय गर्नुहोस्"
                                      : "Deactivate"
                                    : isNe
                                      ? "सक्रिय गर्नुहोस्"
                                      : "Activate",
                                  icon: <Power className="size-4" />,
                                  onSelect: () =>
                                    void toggleStatus(`/feed-products/${product.id}`, product.is_active),
                                },
                              ]}
                            />
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <div className="border-t border-line">
              <Pagination
                page={page}
                pageCount={pageCount}
                onPageChange={(nextPage) => {
                  if (nextPage >= 1 && nextPage <= pageCount) {
                    pushProductFilters({ page: nextPage });
                  }
                }}
                ariaLabel={isNe ? "उत्पादन पृष्ठ नेभिगेसन" : "Product pagination"}
                previousLabel={isNe ? "अघिल्लो" : "Previous"}
                nextLabel={isNe ? "अर्को" : "Next"}
              />
              <p className="border-t border-line px-4 py-2 text-xs text-muted">
                {isNe
                  ? `पृष्ठ ${page} / ${pageCount} · कुल ${total} उत्पादन · प्रति पृष्ठ ${pageSize}`
                  : `Page ${page} of ${pageCount} · ${total} products`}
              </p>
            </div>
          </Card>
        </div>
      )}

      {/* TAB 2: CATEGORIES */}
      {tab === "categories" && (
        <Card padded={false} className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-line bg-canvas text-xs font-semibold uppercase text-muted">
                  <th className="px-4 py-2.5">{isNe ? "नेपाली नाम" : "Nepali Name"}</th>
                  <th className="px-3 py-2.5">{isNe ? "अंग्रेजी नाम" : "English Name"}</th>
                  <th className="px-3 py-2.5">{isNe ? "लागू उत्पादन प्रकार" : "Product Type"}</th>
                  <th className="px-3 py-2.5">{isNe ? "क्रम" : "Order"}</th>
                  <th className="px-3 py-2.5">{isNe ? "स्थिति" : "Status"}</th>
                  <th className="px-3 py-2.5 text-right">{isNe ? "कार्य" : "Actions"}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {categories.map((cat) => (
                  <tr key={cat.id} className="hover:bg-canvas/50">
                    <td className="px-4 py-2.5 font-semibold text-ink">
                      {cat.name_ne}
                      {cat.description && (
                        <span className="block text-xs font-normal text-muted">{cat.description}</span>
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-muted">{cat.name_en || "—"}</td>
                    <td className="px-3 py-2.5 capitalize">
                      <Badge tone="neutral">{cat.product_type ?? cat.kind ?? "feed"}</Badge>
                    </td>
                    <td className="px-3 py-2.5">{cat.display_order ?? 0}</td>
                    <td className="px-3 py-2.5">
                      <Badge tone={cat.is_active ? "success" : "neutral"}>
                        {cat.is_active ? (isNe ? "सक्रिय" : "Active") : isNe ? "निष्क्रिय" : "Inactive"}
                      </Badge>
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      {canManage && (
                        <DropdownMenu
                          iconOnly
                          variant="ghost"
                          size="sm"
                          triggerLabel={isNe ? "कार्यहरू" : "Category actions"}
                          triggerIcon={<MoreVertical className="size-4" />}
                          entries={[
                            {
                              label: isNe ? "सम्पादन गर्नुहोस्" : "Edit Category",
                              icon: <Pencil className="size-4" />,
                              onSelect: () => openCategoryModal(cat),
                            },
                            {
                              label: cat.is_active
                                ? isNe
                                  ? "निष्क्रिय गर्नुहोस्"
                                  : "Deactivate"
                                : isNe
                                  ? "सक्रिय गर्नुहोस्"
                                  : "Activate",
                              icon: <Power className="size-4" />,
                              onSelect: () =>
                                void toggleStatus(`/feed-categories/${cat.id}`, cat.is_active),
                            },
                          ]}
                        />
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* TAB 3: BRANDS */}
      {tab === "brands" && (
        <Card padded={false} className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-line bg-canvas text-xs font-semibold uppercase text-muted">
                  <th className="px-4 py-2.5">{isNe ? "ब्रान्ड नाम" : "Brand Name"}</th>
                  <th className="px-3 py-2.5">{isNe ? "पहिचान" : "Brand Identity"}</th>
                  <th className="px-3 py-2.5">{isNe ? "देश" : "Countries"}</th>
                  <th className="px-3 py-2.5">{isNe ? "स्थिति" : "Status"}</th>
                  <th className="px-3 py-2.5 text-right">{isNe ? "कार्य" : "Actions"}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {brands.map((b) => (
                  <tr key={b.id} className="hover:bg-canvas/50">
                    <td className="px-4 py-2.5 font-semibold text-ink">
                      {b.brand_name}
                      {b.description && (
                        <span className="block text-xs font-normal text-muted">{b.description}</span>
                      )}
                    </td>
                    <td className="px-3 py-2.5">
                      <Badge tone={b.brand_type === "feedax" ? "brand" : "neutral"}>
                        {b.brand_type === "feedax"
                          ? isNe
                            ? "हाम्रो FEEDAX ब्रान्ड"
                            : "Our FEEDAX Brand"
                          : b.brand_type ?? "Other Brand"}
                      </Badge>
                    </td>
                    <td className="px-3 py-2.5 text-xs text-muted">
                      {b.country_codes && b.country_codes.length > 0
                        ? b.country_codes.join(", ")
                        : isNe
                          ? "सबै देश"
                          : "All"}
                    </td>
                    <td className="px-3 py-2.5">
                      <Badge tone={b.is_active ? "success" : "neutral"}>
                        {b.is_active ? (isNe ? "सक्रिय" : "Active") : isNe ? "निष्क्रिय" : "Inactive"}
                      </Badge>
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      {canManage && (
                        <DropdownMenu
                          iconOnly
                          variant="ghost"
                          size="sm"
                          triggerLabel={isNe ? "कार्यहरू" : "Brand actions"}
                          triggerIcon={<MoreVertical className="size-4" />}
                          entries={[
                            {
                              label: isNe ? "सम्पादन गर्नुहोस्" : "Edit Brand",
                              icon: <Pencil className="size-4" />,
                              onSelect: () => openBrandModal(b),
                            },
                            {
                              label: b.is_active
                                ? isNe
                                  ? "निष्क्रिय गर्नुहोस्"
                                  : "Deactivate"
                                : isNe
                                  ? "सक्रिय गर्नुहोस्"
                                  : "Activate",
                              icon: <Power className="size-4" />,
                              onSelect: () => void toggleStatus(`/brands/${b.id}`, b.is_active),
                            },
                          ]}
                        />
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Category Create / Edit Modal */}
      <Dialog
        open={catModal.open}
        onClose={() => setCatModal({ open: false, editing: null })}
        title={
          catModal.editing
            ? isNe
              ? "कोटी सम्पादन गर्नुहोस्"
              : "Edit Category"
            : isNe
              ? "नयाँ कोटी थप्नुहोस्"
              : "Add Category"
        }
      >
        <div className="space-y-3">
          <FormField label={isNe ? "लागू उत्पादन प्रकार" : "Applicable Product Type"} htmlFor="cat-ptype" required>
            <Select
              id="cat-ptype"
              value={catType}
              onChange={(e) => setCatType(e.target.value as "feed" | "supplement" | "forage")}
            >
              <option value="feed">{isNe ? "दाना (Feed)" : "Feed"}</option>
              <option value="supplement">{isNe ? "पूरक आहार (Supplement)" : "Supplement"}</option>
              <option value="forage">{isNe ? "घाँस तथा चारा (Forage)" : "Forage"}</option>
            </Select>
          </FormField>
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label={isNe ? "कोटी नाम (नेपाली)" : "Category Name (Nepali)"} htmlFor="cat-ne" required>
              <Input id="cat-ne" value={catNameNe} onChange={(e) => setCatNameNe(e.target.value)} required />
            </FormField>
            <FormField label={isNe ? "कोटी नाम (अंग्रेजी - ऐच्छिक)" : "Category Name (English - Optional)"} htmlFor="cat-en">
              <Input id="cat-en" value={catNameEn} onChange={(e) => setCatNameEn(e.target.value)} />
            </FormField>
          </div>
          <FormField label={isNe ? "विवरण (ऐच्छिक)" : "Description (Optional)"} htmlFor="cat-desc">
            <Input id="cat-desc" value={catDesc} onChange={(e) => setCatDesc(e.target.value)} />
          </FormField>
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label={isNe ? "क्रम" : "Display Order"} htmlFor="cat-order">
              <Input id="cat-order" type="number" min="0" value={catOrder} onChange={(e) => setCatOrder(e.target.value)} />
            </FormField>
            <FormField label={isNe ? "स्थिति" : "Status"} htmlFor="cat-active">
              <Select
                id="cat-active"
                value={catActive ? "1" : "0"}
                onChange={(e) => setCatActive(e.target.value === "1")}
              >
                <option value="1">{isNe ? "सक्रिय" : "Active"}</option>
                <option value="0">{isNe ? "निष्क्रिय" : "Inactive"}</option>
              </Select>
            </FormField>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setCatModal({ open: false, editing: null })}>
              {isNe ? "रद्द" : "Cancel"}
            </Button>
            <Button onClick={saveCategory} loading={busy}>
              {isNe ? "सुरक्षित गर्नुहोस्" : "Save Category"}
            </Button>
          </div>
        </div>
      </Dialog>

      {/* Brand Create / Edit Modal */}
      <Dialog
        open={brandModal.open}
        onClose={() => setBrandModal({ open: false, editing: null })}
        title={
          brandModal.editing
            ? isNe
              ? "ब्रान्ड सम्पादन गर्नुहोस्"
              : "Edit Brand"
            : isNe
              ? "नयाँ ब्रान्ड थप्नुहोस्"
              : "Add Brand"
        }
      >
        <div className="space-y-3">
          <FormField label={isNe ? "ब्रान्ड नाम" : "Brand Name"} htmlFor="br-name" required>
            <Input id="br-name" value={brandName} onChange={(e) => setBrandName(e.target.value)} required />
          </FormField>
          <FormField label={isNe ? "FEEDAX ब्रान्ड पहिचान" : "FEEDAX Brand Identification"} htmlFor="br-type">
            <Select
              id="br-type"
              value={brandType}
              onChange={(e) => setBrandType(e.target.value as "feedax" | "other" | "unbranded")}
            >
              <option value="other">{isNe ? "अन्य ब्रान्ड (Partner / Other Brand)" : "Partner / Other Brand"}</option>
              <option value="feedax">{isNe ? "हाम्रो FEEDAX ब्रान्ड (Our FEEDAX Brand)" : "Our FEEDAX Brand"}</option>
              <option value="unbranded">{isNe ? "ब्रान्डविहीन / स्थानीय" : "Unbranded / Local"}</option>
            </Select>
          </FormField>
          <FormField label={isNe ? "विवरण (ऐच्छिक)" : "Description (Optional)"} htmlFor="br-desc">
            <Input id="br-desc" value={brandDesc} onChange={(e) => setBrandDesc(e.target.value)} />
          </FormField>
          <div className="space-y-1">
            <p className="text-xs font-semibold text-ink">{isNe ? "देश उपलब्धता" : "Country Availability"}</p>
            <div className="flex gap-4 text-sm">
              {(["NP", "IN"] as const).map((code) => (
                <label key={code} className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={brandCountries.includes(code)}
                    onChange={(e) =>
                      setBrandCountries((prev) =>
                        e.target.checked ? [...prev, code] : prev.filter((c) => c !== code),
                      )
                    }
                    className="size-4 accent-brand-600"
                  />
                  <span>{code === "NP" ? "Nepal" : "India"}</span>
                </label>
              ))}
            </div>
          </div>
          <FormField label={isNe ? "स्थिति" : "Status"} htmlFor="br-active">
            <Select
              id="br-active"
              value={brandActive ? "1" : "0"}
              onChange={(e) => setBrandActive(e.target.value === "1")}
            >
              <option value="1">{isNe ? "सक्रिय" : "Active"}</option>
              <option value="0">{isNe ? "निष्क्रिय" : "Inactive"}</option>
            </Select>
          </FormField>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setBrandModal({ open: false, editing: null })}>
              {isNe ? "रद्द" : "Cancel"}
            </Button>
            <Button onClick={saveBrand} loading={busy}>
              {isNe ? "सुरक्षित गर्नुहोस्" : "Save Brand"}
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
