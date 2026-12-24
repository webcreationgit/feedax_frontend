"use client";

import { ArrowLeft, Check, Plus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useState } from "react";

import { Alert } from "@/components/ui/alert";
import { Button, buttonStyles } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { FileUpload } from "@/components/ui/file-upload";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toast";
import type {
  AdminBrand,
  AdminFeedCategory,
  AdminFeedProduct,
  AdminMeasurementUnit,
} from "@/features/admin/feed/types";
import type { AdminActionResult } from "@/features/admin/types";
import { useTranslation } from "@/hooks/use-translation";

import {
  saveFeedBrandAction,
  saveFeedCategoryAction,
  saveFeedaxProductAction,
} from "./actions";

const speciesOptions = ["cow", "buffalo", "goat", "sheep", "poultry", "swine", "fish", "pet", "other"];
const brandTypeOptions = ["feedax", "other", "unbranded"] as const;
const categoryKindOptions = [
  "feed",
  "concentrate",
  "mineral",
  "supplement",
  "green_fodder",
  "dry_fodder",
  "traditional",
  "other",
] as const;
const optionLabel = (value: string) => value.replace(/_/g, " ");

function FormHeader({
  title,
  subtitle,
  backHref,
}: {
  title: string;
  subtitle: string;
  backHref: string;
}) {
  const { t } = useTranslation();

  return (
    <div className="flex items-center gap-3">
      <Link
        href={backHref}
        aria-label={t("common.back")}
        className={buttonStyles({
          variant: "ghost",
          size: "icon",
          className: "size-9 border border-line bg-surface text-muted hover:text-ink",
        })}
      >
        <ArrowLeft className="size-4" />
      </Link>
      <div>
        <h1 className="text-xl font-bold tracking-tight text-ink">{title}</h1>
        <p className="text-xs text-muted">{subtitle}</p>
      </div>
    </div>
  );
}

export function FeedProductForm({
  product,
  brands,
  categories,
  units,
}: {
  product?: AdminFeedProduct;
  brands: AdminBrand[];
  categories: AdminFeedCategory[];
  units: AdminMeasurementUnit[];
}) {
  const { locale } = useTranslation();
  const isNe = locale === "ne";
  const router = useRouter();
  const toast = useToast();
  const [state, action, pending] = useActionState<
    AdminActionResult | null,
    FormData
  >(async (prev, formData) => {
    const res = await saveFeedaxProductAction(prev, formData);
    if (res.success) {
      toast.queueSuccess(res.message);
      router.push("/admin/feed/catalog");
      router.refresh();
    } else {
      toast.error(res.message);
    }
    return res;
  }, null);

  const inferType = (): "feed" | "supplement" | "forage" => {
    if (product?.product_type) return product.product_type;
    const kind = product?.category?.kind;
    if (kind === "supplement" || kind === "mineral") return "supplement";
    if (kind === "green_fodder" || kind === "dry_fodder") return "forage";
    return "feed";
  };

  const [productType, setProductType] = useState<"feed" | "supplement" | "forage">(inferType);
  const [brandList, setBrandList] = useState(brands);
  const [categoryList, setCategoryList] = useState(categories);
  const [brandId, setBrandId] = useState(
    product?.brand?.id ? String(product.brand.id) : "",
  );
  const [categoryId, setCategoryId] = useState(
    product?.category?.id ? String(product.category.id) : "",
  );
  const [quickAdd, setQuickAdd] = useState<"brand" | "category" | null>(null);
  const [countryNp, setCountryNp] = useState(
    product ? !product.country_codes?.length || product.country_codes.includes("NP") : true,
  );
  const [countryIn, setCountryIn] = useState(
    product ? !product.country_codes?.length || product.country_codes.includes("IN") : false,
  );

  const filteredCategories = categoryList.filter((c) => {
    if (!c.is_active) return false;
    if (c.product_type) return c.product_type === productType;
    if (productType === "supplement") return c.kind === "supplement" || c.kind === "mineral";
    if (productType === "forage") return c.kind === "green_fodder" || c.kind === "dry_fodder";
    return !["supplement", "mineral", "green_fodder", "dry_fodder"].includes(c.kind ?? "");
  });
  const [compatibleUnitIds, setCompatibleUnitIds] = useState<number[]>(
    product?.compatible_unit_ids?.length
      ? product.compatible_unit_ids
      : product?.standard_unit?.id
        ? [product.standard_unit.id]
        : [],
  );

  function handleBrandCreated(brand: AdminBrand) {
    setBrandList((current) =>
      [...current.filter((item) => item.id !== brand.id), brand].sort((a, b) =>
        a.brand_name.localeCompare(b.brand_name),
      ),
    );
    setBrandId(String(brand.id));
    setQuickAdd(null);
    router.refresh();
  }

  function handleCategoryCreated(category: AdminFeedCategory) {
    setCategoryList((current) =>
      [...current.filter((item) => item.id !== category.id), category].sort((a, b) =>
        a.name_ne.localeCompare(b.name_ne),
      ),
    );
    setCategoryId(String(category.id));
    setQuickAdd(null);
    router.refresh();
  }

  const refPrices = product?.reference_prices ?? {};

  return (
    <div className="space-y-5">
      <FormHeader
        title={
          product
            ? isNe
              ? `उत्पादन सम्पादन: ${product.product_name}`
              : `Edit Product: ${product.product_name}`
            : isNe
              ? "नयाँ उत्पादन थप्नुहोस्"
              : "Add Product"
        }
        subtitle={
          isNe
            ? "FEEDAX, अन्य ब्रान्ड वा स्थानीय दाना, पूरक आहार र घाँस उत्पादन दर्ता गर्नुहोस्।"
            : "Centralized catalog for FEEDAX, other brands, and local Feed, Supplement, and Forage products."
        }
        backHref="/admin/feed/catalog"
      />

      {state && !state.success && (
        <Alert tone="danger" title={isNe ? "त्रुटि" : "Error"}>
          {state.message}
        </Alert>
      )}

      <Card>
        <form action={action} className="space-y-6">
          {product && <input type="hidden" name="id" value={product.id} />}

          {/* Section 1: Product Type */}
          <section className="space-y-3">
            <h2 className="border-b border-line pb-1.5 text-sm font-bold text-ink">
              {isNe ? "१. उत्पादन प्रकार" : "1. Product Type"}
            </h2>
            <div className="grid gap-3 sm:grid-cols-3">
              {(
                [
                  ["feed", isNe ? "दाना (Feed)" : "Feed"],
                  ["supplement", isNe ? "पूरक आहार (Supplement)" : "Supplement"],
                  ["forage", isNe ? "घाँस तथा चारा (Forage)" : "Forage"],
                ] as const
              ).map(([value, label]) => (
                <label
                  key={value}
                  className={`flex cursor-pointer items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-sm font-semibold transition-colors ${
                    productType === value
                      ? "border-brand-600 bg-brand-50 text-brand-800"
                      : "border-line bg-surface text-ink hover:bg-canvas"
                  }`}
                >
                  <input
                    type="radio"
                    name="product_type"
                    value={value}
                    checked={productType === value}
                    onChange={() => {
                      setProductType(value);
                      setCategoryId("");
                    }}
                    className="size-4 accent-brand-600"
                  />
                  {label}
                </label>
              ))}
            </div>
          </section>

          {/* Section 2: Basic Information */}
          <section className="space-y-3">
            <h2 className="border-b border-line pb-1.5 text-sm font-bold text-ink">
              {isNe ? "२. आधारभूत विवरण" : "2. Basic Information"}
            </h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <FormField label={isNe ? "उत्पादन नाम (नेपाली)" : "Product Name (Nepali)"} htmlFor="fp-name-ne" required>
                <Input id="fp-name-ne" name="product_name_ne" defaultValue={product?.product_name_ne ?? product?.product_name ?? ""} required />
              </FormField>
              <FormField label={isNe ? "उत्पादन नाम (अंग्रेजी - ऐच्छिक)" : "Product Name (English - Optional)"} htmlFor="fp-name">
                <Input id="fp-name" name="product_name" defaultValue={product?.product_name ?? ""} />
              </FormField>
              <FormField label={isNe ? "उत्पादन कोड (ऐच्छिक)" : "Product Code (Optional)"} htmlFor="fp-code">
                <Input id="fp-code" name="product_code" defaultValue={product?.product_code ?? ""} />
              </FormField>
              <FormField label={isNe ? "कोटी (ऐच्छिक)" : "Category (Optional)"} htmlFor="fp-cat">
                <div className="flex items-stretch gap-2">
                  <div className="min-w-0 flex-1">
                    <Select
                      id="fp-cat"
                      name="category_id"
                      value={categoryId}
                      onChange={(event) => setCategoryId(event.target.value)}
                    >
                      <option value="">{isNe ? "-- कोटी छैन (ऐच्छिक) --" : "-- No Category (Optional) --"}</option>
                      {filteredCategories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {isNe ? c.name_ne : c.name_en}
                        </option>
                      ))}
                    </Select>
                  </div>
                  <Button
                    type="button"
                    variant="secondary"
                    size="icon"
                    className="size-10 shrink-0 border border-line"
                    aria-label={isNe ? "नयाँ कोटी थप्नुहोस्" : "Add new category"}
                    onClick={() => setQuickAdd("category")}
                  >
                    <Plus className="size-4" />
                  </Button>
                </div>
              </FormField>
              <FormField label={isNe ? "ब्रान्ड (ऐच्छिक)" : "Brand (Optional)"} htmlFor="fp-brand">
                <div className="flex items-stretch gap-2">
                  <div className="min-w-0 flex-1">
                    <Select
                      id="fp-brand"
                      name="brand_id"
                      value={brandId}
                      onChange={(event) => setBrandId(event.target.value)}
                    >
                      <option value="">{isNe ? "-- ब्रान्ड छैन / स्थानीय --" : "-- Unbranded / Local --"}</option>
                      {brandList.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.brand_name}
                        </option>
                      ))}
                    </Select>
                  </div>
                  <Button
                    type="button"
                    variant="secondary"
                    size="icon"
                    className="size-10 shrink-0 border border-line"
                    aria-label={isNe ? "नयाँ ब्रान्ड थप्नुहोस्" : "Add new brand"}
                    onClick={() => setQuickAdd("brand")}
                  >
                    <Plus className="size-4" />
                  </Button>
                </div>
              </FormField>
            </div>
          </section>

          {/* Section 3: Measurement & Packaging */}
          <section className="space-y-3">
            <h2 className="border-b border-line pb-1.5 text-sm font-bold text-ink">
              {isNe ? "३. मापन र प्याकेजिङ" : "3. Measurement & Packaging"}
            </h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <FormField label={isNe ? "आधारभूत मापन इकाई" : "Default Measurement Unit"} htmlFor="fp-unit" required>
                <Select
                  id="fp-unit"
                  name="standard_unit_id"
                  defaultValue={product?.standard_unit?.id ? String(product.standard_unit.id) : ""}
                  required
                >
                  <option value="">{isNe ? "मापन इकाई छान्नुहोस्" : "Select measurement unit"}</option>
                  {units.map((u) => (
                    <option key={u.id} value={u.id}>
                      {isNe ? u.unit_name_ne : u.unit_name_en} ({u.unit_symbol})
                    </option>
                  ))}
                </Select>
              </FormField>
            </div>
            <FormField
              label={isNe ? "मिल्ने मापन इकाई (ऐच्छिक)" : "Compatible Measurement Units (Optional)"}
              htmlFor="fp-compatible-units"
            >
              <div id="fp-compatible-units" className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {units.map((u) => {
                  const checked = compatibleUnitIds.includes(u.id);
                  return (
                    <label key={u.id} className="flex items-center gap-2 rounded-lg border border-line bg-canvas px-2.5 py-2 text-sm">
                      <input
                        type="checkbox"
                        name="compatible_unit_ids"
                        value={u.id}
                        checked={checked}
                        onChange={(event) =>
                          setCompatibleUnitIds((current) =>
                            event.target.checked
                              ? [...current, u.id]
                              : current.filter((id) => id !== u.id),
                          )
                        }
                        className="size-4 accent-brand-600"
                      />
                      {isNe ? u.unit_name_ne : u.unit_name_en} ({u.unit_symbol})
                    </label>
                  );
                })}
              </div>
            </FormField>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <FormField label={isNe ? "प्याकेज प्रकार (ऐच्छिक)" : "Package Type (Optional)"} htmlFor="fp-ptype">
                <Select id="fp-ptype" name="package_type" defaultValue={product?.package_type ?? ""}>
                  <option value="">{isNe ? "-- छान्नुहोस् --" : "-- None --"}</option>
                  <option value="bag">{isNe ? "बोरा (Bag)" : "Bag"}</option>
                  <option value="sack">{isNe ? "थैलो (Sack)" : "Sack"}</option>
                  <option value="bottle">{isNe ? "बोतल (Bottle)" : "Bottle"}</option>
                  <option value="pouch">{isNe ? "पाउच (Pouch)" : "Pouch"}</option>
                  <option value="bucket">{isNe ? "बाल्टिन (Bucket)" : "Bucket"}</option>
                  <option value="bundle">{isNe ? "मुठा (Bundle)" : "Bundle"}</option>
                </Select>
              </FormField>
              <FormField label={isNe ? "प्याकेज परिमाण (ऐच्छिक)" : "Package Quantity"} htmlFor="fp-psize">
                <Input
                  id="fp-psize"
                  name="pack_size"
                  type="number"
                  step="0.01"
                  min="0.01"
                  placeholder="e.g. 25"
                  defaultValue={product?.pack_size ?? ""}
                />
              </FormField>
              <FormField label={isNe ? "प्याकेज इकाई" : "Package Unit"} htmlFor="fp-punit">
                <Select
                  id="fp-punit"
                  name="pack_unit_id"
                  defaultValue={product?.pack_unit?.id ? String(product.pack_unit.id) : ""}
                >
                  <option value="">{isNe ? "-- छान्नुहोस् --" : "-- Select unit --"}</option>
                  {units.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.unit_symbol} ({isNe ? u.unit_name_ne : u.unit_name_en})
                    </option>
                  ))}
                </Select>
              </FormField>
            </div>
            {product?.packaging_info && (
              <input type="hidden" name="packaging_info" value={product.packaging_info} />
            )}
          </section>

          {/* Section 4: Country Availability & Reference Pricing */}
          <section className="space-y-3">
            <h2 className="border-b border-line pb-1.5 text-sm font-bold text-ink">
              {isNe ? "४. देश उपलब्धता र उत्पादन मूल्य" : "4. Country Availability & Product Price"}
            </h2>
            <p className="text-xs text-muted">
              {isNe
                ? "किसानले अर्डर र खरिद गर्दा यही मूल्य प्रयोग हुन्छ। छानिएको देशको मूल्य अनिवार्य छ। नेपाल र भारतको मूल्य अलग राखिन्छ।"
                : "Farmers use this price for orders and purchases. Enter a price for every selected country. Nepal and India prices stay separate."}
            </p>
            <div className="grid gap-4 sm:grid-cols-2">
              {(
                [
                  ["NP", "Nepal (NPR)", countryNp, setCountryNp],
                  ["IN", "India (INR)", countryIn, setCountryIn],
                ] as const
              ).map(([code, label, checked, setChecked]) => (
                <div key={code} className="rounded-xl border border-line bg-canvas p-3 space-y-2.5">
                  <label className="flex items-center gap-2 text-sm font-semibold text-ink">
                    <input
                      type="checkbox"
                      name="country_codes"
                      value={code}
                      checked={checked}
                      onChange={(event) => setChecked(event.target.checked)}
                      className="size-4 accent-brand-600"
                    />
                    {label}
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <FormField
                      label={
                        code === "NP"
                          ? isNe
                            ? "नेपाल मूल्य (NPR)"
                            : "Nepal price (NPR)"
                          : isNe
                            ? "भारत मूल्य (INR)"
                            : "India price (INR)"
                      }
                      htmlFor={`fp-price-${code}`}
                      required={checked}
                    >
                      <Input
                        id={`fp-price-${code}`}
                        name={`ref_price_${code}_amount`}
                        type="number"
                        step="0.01"
                        min="0.01"
                        required={checked}
                        disabled={!checked}
                        placeholder={isNe ? "उत्पादन मूल्य" : "Product price"}
                        defaultValue={refPrices[code]?.amount ?? ""}
                      />
                    </FormField>
                    <FormField
                      label={isNe ? "मूल्य आधार" : "Price basis"}
                      htmlFor={`fp-price-basis-${code}`}
                    >
                      <Select
                        id={`fp-price-basis-${code}`}
                        name={`ref_price_${code}_basis`}
                        defaultValue={refPrices[code]?.basis ?? "per_unit"}
                        disabled={!checked}
                      >
                        <option value="per_unit">{isNe ? "प्रति इकाई" : "Per Unit"}</option>
                        <option value="per_package">{isNe ? "प्रति प्याकेज" : "Per Package"}</option>
                      </Select>
                    </FormField>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Section 5: Additional Information */}
          <section className="space-y-4">
            <h2 className="border-b border-line pb-1.5 text-sm font-bold text-ink">
              {isNe ? "५. थप विवरण" : "5. Additional Information"}
            </h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <FormField label={isNe ? "क्रम" : "Display Order"} htmlFor="fp-order">
                <Input id="fp-order" name="display_order" type="number" min="0" defaultValue={product?.display_order ?? ""} />
              </FormField>
              <FormField label={isNe ? "स्थिति" : "Status"} htmlFor="fp-active">
                <Select id="fp-active" name="is_active" defaultValue={product ? (product.is_active ? "1" : "0") : "1"}>
                  <option value="1">{isNe ? "सक्रिय" : "Active"}</option>
                  <option value="0">{isNe ? "निष्क्रिय" : "Inactive"}</option>
                </Select>
              </FormField>
              <FormField label={isNe ? "तस्वीर (ऐच्छिक)" : "Product Image (Optional)"} htmlFor="fp-image">
                <Input id="fp-image" name="image" type="file" accept="image/jpeg,image/png,image/webp" />
              </FormField>
            </div>
            <div>
              <p className="mb-1.5 text-xs font-semibold text-ink">
                {isNe ? "लागू पशु प्रजातिहरू" : "Applicable Animal Species"}
              </p>
              <div className="flex flex-wrap gap-3">
                {speciesOptions.map((species) => (
                  <label key={species} className="inline-flex items-center gap-1.5 text-sm text-ink">
                    <input
                      type="checkbox"
                      name="applicable_species"
                      value={species}
                      defaultChecked={
                        product
                          ? (product.applicable_species ?? []).includes(species) ||
                            (species === "cow" && (product.applicable_species ?? []).includes("cattle"))
                          : false
                      }
                      className="size-4 accent-brand-600"
                    />
                    {species}
                  </label>
                ))}
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <FormField label={isNe ? "स्वीकृत प्रयोग जानकारी" : "Approved Usage"} htmlFor="fp-usage">
                <Textarea id="fp-usage" name="approved_usage" rows={2} defaultValue={product?.approved_usage ?? ""} />
              </FormField>
              <FormField label={isNe ? "विवरण (नेपाली)" : "Description (Nepali)"} htmlFor="fp-dne">
                <Textarea id="fp-dne" name="description_ne" rows={2} defaultValue={product?.description_ne ?? ""} />
              </FormField>
              <FormField label={isNe ? "विवरण (अंग्रेजी)" : "Description (English)"} htmlFor="fp-den">
                <Textarea id="fp-den" name="description_en" rows={2} defaultValue={product?.description_en ?? ""} />
              </FormField>
            </div>
          </section>

          <div className="flex items-center justify-end gap-2 border-t border-line pt-4">
            <Link href="/admin/feed/catalog" className={buttonStyles({ variant: "ghost", size: "md" })}>
              {isNe ? "रद्द" : "Cancel"}
            </Link>
            <Button type="submit" loading={pending}>
              <Check className="size-4" />
              {pending ? (isNe ? "सुरक्षित हुँदैछ" : "Saving") : isNe ? "उत्पादन सुरक्षित" : "Save Product"}
            </Button>
          </div>
        </form>
      </Card>

      <QuickAddBrandDialog
        open={quickAdd === "brand"}
        onClose={() => setQuickAdd(null)}
        onCreated={handleBrandCreated}
      />
      <QuickAddCategoryDialog
        open={quickAdd === "category"}
        onClose={() => setQuickAdd(null)}
        onCreated={handleCategoryCreated}
      />
    </div>
  );
}

export function FeedBrandForm({ brand }: { brand?: AdminBrand }) {
  const { locale } = useTranslation();
  const isNe = locale === "ne";
  const router = useRouter();
  const toast = useToast();
  const [state, action, pending] = useActionState<AdminActionResult | null, FormData>(
    async (prev, formData) => {
      const res = await saveFeedBrandAction(prev, formData);
      if (res.success) {
        toast.queueSuccess(res.message);
        router.push("/admin/feed/catalog");
        router.refresh();
      } else {
        toast.error(res.message);
      }
      return res;
    },
    null,
  );

  return (
    <div className="space-y-5">
      <FormHeader
        title={
          brand
            ? isNe
              ? `ब्रान्ड सम्पादन: ${brand.brand_name}`
              : `Edit brand: ${brand.brand_name}`
            : isNe
              ? "नयाँ ब्रान्ड"
              : "Add brand"
        }
        subtitle={isNe ? "ब्रान्डको नाम, प्रकार र स्थिति सेट गर्नुहोस्।" : "Set the brand name, type and status."}
        backHref="/admin/feed/catalog"
      />

      {state && !state.success && (
        <Alert tone="danger" title={isNe ? "त्रुटि" : "Error"}>
          {state.message}
        </Alert>
      )}

      <Card>
        <form action={action} className="grid max-w-xl gap-4 sm:grid-cols-2">
          {brand && <input type="hidden" name="id" value={brand.id} />}
          <FormField label={isNe ? "ब्रान्ड नाम" : "Brand name"} htmlFor="fb-name" required className="sm:col-span-2">
            <Input id="fb-name" name="brand_name" defaultValue={brand?.brand_name ?? ""} required />
          </FormField>
          <FormField label={isNe ? "ब्रान्ड प्रकार" : "Brand type"} htmlFor="fb-type" required>
            <Select id="fb-type" name="brand_type" defaultValue={brand?.brand_type ?? "other"}>
              {brandTypeOptions.map((type) => (
                <option key={type} value={type}>
                  {optionLabel(type)}
                </option>
              ))}
            </Select>
          </FormField>
          <FormField label={isNe ? "स्थिति" : "Status"} htmlFor="fb-active">
            <Select id="fb-active" name="is_active" defaultValue={brand ? (brand.is_active ? "1" : "0") : "1"}>
              <option value="1">{isNe ? "सक्रिय" : "Active"}</option>
              <option value="0">{isNe ? "निष्क्रिय" : "Inactive"}</option>
            </Select>
          </FormField>
          <div className="flex items-center justify-end gap-2 border-t border-line pt-4 sm:col-span-2">
            <Link href="/admin/feed/catalog" className={buttonStyles({ variant: "ghost", size: "md" })}>
              {isNe ? "रद्द" : "Cancel"}
            </Link>
            <Button type="submit" loading={pending}>
              <Check className="size-4" />
              {pending ? (isNe ? "सुरक्षित हुँदैछ" : "Saving") : isNe ? "ब्रान्ड सुरक्षित" : "Save brand"}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}

export function FeedCategoryForm({ category }: { category?: AdminFeedCategory }) {
  const { locale } = useTranslation();
  const isNe = locale === "ne";
  const router = useRouter();
  const toast = useToast();
  const [state, action, pending] = useActionState<AdminActionResult | null, FormData>(
    async (prev, formData) => {
      const res = await saveFeedCategoryAction(prev, formData);
      if (res.success) {
        toast.queueSuccess(res.message);
        router.push("/admin/feed/catalog");
        router.refresh();
      } else {
        toast.error(res.message);
      }
      return res;
    },
    null,
  );

  return (
    <div className="space-y-5">
      <FormHeader
        title={
          category
            ? isNe
              ? `कोटी सम्पादन: ${category.name_ne}`
              : `Edit category: ${category.name_en || category.name_ne}`
            : isNe
              ? "नयाँ कोटी"
              : "Add category"
        }
        subtitle={isNe ? "कोटीको नाम, प्रकार र स्थिति सेट गर्नुहोस्।" : "Set the category name, kind and status."}
        backHref="/admin/feed/catalog"
      />

      {state && !state.success && (
        <Alert tone="danger" title={isNe ? "त्रुटि" : "Error"}>
          {state.message}
        </Alert>
      )}

      <Card>
        <form action={action} className="grid max-w-xl gap-4 sm:grid-cols-2">
          {category && <input type="hidden" name="id" value={category.id} />}
          <FormField label={isNe ? "नाम (नेपाली)" : "Name (Nepali)"} htmlFor="fc-name-ne" required>
            <Input id="fc-name-ne" name="name_ne" defaultValue={category?.name_ne ?? ""} required />
          </FormField>
          <FormField label={isNe ? "नाम (अंग्रेजी)" : "Name (English)"} htmlFor="fc-name-en">
            <Input id="fc-name-en" name="name_en" defaultValue={category?.name_en ?? ""} />
          </FormField>
          <FormField label={isNe ? "कोटी प्रकार" : "Category kind"} htmlFor="fc-kind" required>
            <Select id="fc-kind" name="kind" defaultValue={category?.kind ?? "feed"}>
              {categoryKindOptions.map((kind) => (
                <option key={kind} value={kind}>
                  {optionLabel(kind)}
                </option>
              ))}
            </Select>
          </FormField>
          <FormField label={isNe ? "स्थिति" : "Status"} htmlFor="fc-active">
            <Select
              id="fc-active"
              name="is_active"
              defaultValue={category ? (category.is_active ? "1" : "0") : "1"}
            >
              <option value="1">{isNe ? "सक्रिय" : "Active"}</option>
              <option value="0">{isNe ? "निष्क्रिय" : "Inactive"}</option>
            </Select>
          </FormField>
          <div className="flex items-center justify-end gap-2 border-t border-line pt-4 sm:col-span-2">
            <Link href="/admin/feed/catalog" className={buttonStyles({ variant: "ghost", size: "md" })}>
              {isNe ? "रद्द" : "Cancel"}
            </Link>
            <Button type="submit" loading={pending}>
              <Check className="size-4" />
              {pending ? (isNe ? "सुरक्षित हुँदैछ" : "Saving") : isNe ? "कोटी सुरक्षित" : "Save category"}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}

function QuickAddBrandDialog({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: (brand: AdminBrand) => void;
}) {
  const { locale } = useTranslation();
  const isNe = locale === "ne";
  const [state, action, pending] = useActionState<AdminActionResult | null, FormData>(
    async (prev, formData) => {
      const res = await saveFeedBrandAction(prev, formData);
      if (res.success && res.data) onCreated(res.data as AdminBrand);
      return res;
    },
    null,
  );

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={isNe ? "नयाँ ब्रान्ड थप्नुहोस्" : "Add new brand"}
      size="sm"
      closeLabel={isNe ? "बन्द गर्नुहोस्" : "Close"}
    >
      {state && !state.success && (
        <Alert tone="danger" className="mb-3">
          {state.message}
        </Alert>
      )}
      <form action={action} className="space-y-4">
        <FormField label={isNe ? "ब्रान्ड नाम" : "Brand name"} htmlFor="qa-brand-name" required>
          <Input id="qa-brand-name" name="brand_name" required />
        </FormField>
        <FormField label={isNe ? "ब्रान्ड प्रकार" : "Brand type"} htmlFor="qa-brand-type" required>
          <Select id="qa-brand-type" name="brand_type" defaultValue="other">
            {brandTypeOptions.map((type) => (
              <option key={type} value={type}>
                {optionLabel(type)}
              </option>
            ))}
          </Select>
        </FormField>
        <FormField label={isNe ? "स्थिति" : "Status"} htmlFor="qa-brand-active">
          <Select id="qa-brand-active" name="is_active" defaultValue="1">
            <option value="1">{isNe ? "सक्रिय" : "Active"}</option>
            <option value="0">{isNe ? "निष्क्रिय" : "Inactive"}</option>
          </Select>
        </FormField>
        <div className="flex justify-end gap-2 border-t border-line pt-4">
          <Button type="button" variant="ghost" size="sm" onClick={onClose}>
            {isNe ? "रद्द" : "Cancel"}
          </Button>
          <Button type="submit" size="sm" loading={pending}>
            {pending ? (isNe ? "सुरक्षित हुँदैछ" : "Saving") : isNe ? "ब्रान्ड सुरक्षित" : "Save brand"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

function QuickAddCategoryDialog({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: (category: AdminFeedCategory) => void;
}) {
  const { locale } = useTranslation();
  const isNe = locale === "ne";
  const [state, action, pending] = useActionState<AdminActionResult | null, FormData>(
    async (prev, formData) => {
      const res = await saveFeedCategoryAction(prev, formData);
      if (res.success && res.data) onCreated(res.data as AdminFeedCategory);
      return res;
    },
    null,
  );

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={isNe ? "नयाँ कोटी थप्नुहोस्" : "Add new category"}
      size="sm"
      closeLabel={isNe ? "बन्द गर्नुहोस्" : "Close"}
    >
      {state && !state.success && (
        <Alert tone="danger" className="mb-3">
          {state.message}
        </Alert>
      )}
      <form action={action} className="space-y-4">
        <FormField label={isNe ? "नाम (नेपाली)" : "Name (Nepali)"} htmlFor="qa-cat-ne" required>
          <Input id="qa-cat-ne" name="name_ne" required />
        </FormField>
        <FormField label={isNe ? "नाम (अंग्रेजी)" : "Name (English)"} htmlFor="qa-cat-en">
          <Input id="qa-cat-en" name="name_en" />
        </FormField>
        <FormField label={isNe ? "कोटी प्रकार" : "Category kind"} htmlFor="qa-cat-kind" required>
          <Select id="qa-cat-kind" name="kind" defaultValue="feed">
            {categoryKindOptions.map((kind) => (
              <option key={kind} value={kind}>
                {optionLabel(kind)}
              </option>
            ))}
          </Select>
        </FormField>
        <FormField label={isNe ? "स्थिति" : "Status"} htmlFor="qa-cat-active">
          <Select id="qa-cat-active" name="is_active" defaultValue="1">
            <option value="1">{isNe ? "सक्रिय" : "Active"}</option>
            <option value="0">{isNe ? "निष्क्रिय" : "Inactive"}</option>
          </Select>
        </FormField>
        <div className="flex justify-end gap-2 border-t border-line pt-4">
          <Button type="button" variant="ghost" size="sm" onClick={onClose}>
            {isNe ? "रद्द" : "Cancel"}
          </Button>
          <Button type="submit" size="sm" loading={pending}>
            {pending ? (isNe ? "सुरक्षित हुँदैछ" : "Saving") : isNe ? "कोटी सुरक्षित" : "Save category"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
