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

  const feedaxBrand = brands.find((b) => b.brand_type === "feedax") ?? brands[0];
  const [brandList, setBrandList] = useState(brands);
  const [categoryList, setCategoryList] = useState(categories);
  const [brandId, setBrandId] = useState(
    product?.brand?.id
      ? String(product.brand.id)
      : feedaxBrand
        ? String(feedaxBrand.id)
        : "",
  );
  const [categoryId, setCategoryId] = useState(
    product?.category?.id ? String(product.category.id) : "",
  );
  const [quickAdd, setQuickAdd] = useState<"brand" | "category" | null>(null);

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

  return (
    <div className="space-y-5">
      <FormHeader
        title={
          product
            ? isNe
              ? `उत्पादन सम्पादन: ${product.product_name}`
              : `Edit product: ${product.product_name}`
            : isNe
              ? "नयाँ FEEDAX उत्पादन"
              : "Add FEEDAX product"
        }
        subtitle={isNe ? "उत्पादन विवरण भर्नुहोस्।" : "Enter the product details."}
        backHref="/admin/feed/catalog"
      />

      {state && !state.success && (
        <Alert tone="danger" title={isNe ? "त्रुटि" : "Error"}>
          {state.message}
        </Alert>
      )}

      <Card>
        <form action={action} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {product && <input type="hidden" name="id" value={product.id} />}
          <FormField label={isNe ? "उत्पादन नाम (अंग्रेजी)" : "Product name (English)"} htmlFor="fp-name" required>
            <Input id="fp-name" name="product_name" defaultValue={product?.product_name ?? ""} required />
          </FormField>
          <FormField label={isNe ? "उत्पादन नाम (नेपाली)" : "Product name (Nepali)"} htmlFor="fp-name-ne">
            <Input id="fp-name-ne" name="product_name_ne" defaultValue={product?.product_name_ne ?? ""} />
          </FormField>
          <FormField label={isNe ? "उत्पादन कोड" : "Product code"} htmlFor="fp-code">
            <Input id="fp-code" name="product_code" defaultValue={product?.product_code ?? ""} />
          </FormField>
          <FormField label={isNe ? "ब्रान्ड" : "Brand"} htmlFor="fp-brand">
            <div className="flex items-stretch gap-2">
              <div className="min-w-0 flex-1">
                <Select
                  id="fp-brand"
                  name="brand_id"
                  value={brandId}
                  onChange={(event) => setBrandId(event.target.value)}
                >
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
                title={isNe ? "नयाँ ब्रान्ड थप्नुहोस्" : "Add new brand"}
                onClick={() => setQuickAdd("brand")}
              >
                <Plus className="size-4" />
              </Button>
            </div>
          </FormField>
          <FormField label={isNe ? "कोटी" : "Category"} htmlFor="fp-cat" required>
            <div className="flex items-stretch gap-2">
              <div className="min-w-0 flex-1">
                <Select
                  id="fp-cat"
                  name="category_id"
                  value={categoryId}
                  onChange={(event) => setCategoryId(event.target.value)}
                  required
                >
                  <option value="">{isNe ? "छान्नुहोस्" : "Select"}</option>
                  {categoryList
                    .filter((c) => c.is_active)
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {isNe ? c.name_ne : c.name_en} ({c.kind})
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
                title={isNe ? "नयाँ कोटी थप्नुहोस्" : "Add new category"}
                onClick={() => setQuickAdd("category")}
              >
                <Plus className="size-4" />
              </Button>
            </div>
          </FormField>
          <FormField label={isNe ? "मापन इकाई" : "Measurement unit"} htmlFor="fp-unit" required>
            <Select
              id="fp-unit"
              name="standard_unit_id"
              defaultValue={
                product?.standard_unit?.id
                  ? String(product.standard_unit.id)
                  : units[0]
                    ? String(units[0].id)
                    : ""
              }
              required
            >
              {units.map((u) => (
                <option key={u.id} value={u.id}>
                  {isNe ? u.unit_name_ne : u.unit_name_en} ({u.unit_symbol})
                </option>
              ))}
            </Select>
          </FormField>
          <FormField label={isNe ? "प्याकेजिङ जानकारी" : "Packaging info"} htmlFor="fp-pack">
            <Input
              id="fp-pack"
              name="packaging_info"
              defaultValue={product?.packaging_info ?? ""}
              placeholder="25 kg bag / 1 L bottle"
            />
          </FormField>
          <FormField label={isNe ? "क्रम" : "Display order"} htmlFor="fp-order">
            <Input
              id="fp-order"
              name="display_order"
              type="number"
              min="0"
              defaultValue={product?.display_order ?? ""}
            />
          </FormField>
          <FormField label={isNe ? "स्थिति" : "Status"} htmlFor="fp-active">
            <Select
              id="fp-active"
              name="is_active"
              defaultValue={product ? (product.is_active ? "1" : "0") : "1"}
            >
              <option value="1">{isNe ? "सक्रिय" : "Active"}</option>
              <option value="0">{isNe ? "निष्क्रिय" : "Inactive"}</option>
            </Select>
          </FormField>
          <FormField
            label={isNe ? "तस्वीर" : "Product image"}
            htmlFor="fp-image"
            className="sm:col-span-2 lg:col-span-3"
          >
            <FileUpload
              id="fp-image"
              name="image"
              accept="image/jpeg,image/png,image/webp"
              maxSizeMB={2}
              label={isNe ? "तस्वीर यहाँ तान्नुहोस्" : "Drop your image here"}
              hint={isNe ? "PNG, JPG वा WebP (अधिकतम २ MB)" : "PNG, JPG or WebP (max 2 MB)"}
              buttonLabel={isNe ? "तस्वीर छान्नुहोस्" : "Select image"}
              removeLabel={isNe ? "तस्वीर हटाउनुहोस्" : "Remove image"}
              existingPreviewUrl={
                product?.image_path ? `/api/feed-products/${product.id}/image` : null
              }
              existingAlt={product?.product_name ?? "Product image"}
            />
          </FormField>
          <div className="sm:col-span-2 lg:col-span-3">
            <p className="mb-1.5 text-xs font-semibold text-ink">
              {isNe ? "लागू पशु प्रजातिहरू" : "Applicable animal species"}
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
          <FormField label={isNe ? "स्वीकृत प्रयोग जानकारी" : "Approved usage information"} htmlFor="fp-usage">
            <Textarea id="fp-usage" name="approved_usage" rows={2} defaultValue={product?.approved_usage ?? ""} />
          </FormField>
          <FormField label={isNe ? "विवरण (नेपाली)" : "Description (Nepali)"} htmlFor="fp-dne">
            <Textarea id="fp-dne" name="description_ne" rows={2} defaultValue={product?.description_ne ?? ""} />
          </FormField>
          <FormField label={isNe ? "विवरण (अंग्रेजी)" : "Description (English)"} htmlFor="fp-den">
            <Textarea id="fp-den" name="description_en" rows={2} defaultValue={product?.description_en ?? ""} />
          </FormField>
          <p className="text-xs text-muted sm:col-span-2 lg:col-span-3">
            {isNe
              ? "पोषण मूल्य, मात्रा वा चिकित्सकीय दाबी नरच्नुहोस्; स्वीकृत जानकारी मात्र लेख्नुहोस्।"
              : "Do not invent nutritional values, dosages or medical claims; enter only approved information."}
          </p>
          <div className="flex items-center justify-end gap-2 border-t border-line pt-4 sm:col-span-2 lg:col-span-3">
            <Link href="/admin/feed/catalog" className={buttonStyles({ variant: "ghost", size: "md" })}>
              {isNe ? "रद्द" : "Cancel"}
            </Link>
            <Button type="submit" loading={pending}>
              <Check className="size-4" />
              {pending ? (isNe ? "सुरक्षित हुँदैछ" : "Saving") : isNe ? "उत्पादन सुरक्षित" : "Save product"}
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
