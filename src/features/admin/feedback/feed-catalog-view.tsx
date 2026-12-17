"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";

import { Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Pagination } from "@/components/ui/pagination";
import { TabLinkStrip } from "@/components/ui/tabs";
import type {
  AdminBrand,
  AdminFeedCategory,
  AdminFeedProduct,
} from "@/features/admin/feed/types";
import { useTranslation } from "@/hooks/use-translation";

const optionLabel = (value: string) => value.replace(/_/g, " ");

export function FeedCatalogView({
  products,
  brands,
  categories,
  canManage = false,
  group = "feed",
  page = 1,
  pageCount = 1,
  total = 0,
  pageSize = 10,
}: {
  products: AdminFeedProduct[];
  brands: AdminBrand[];
  categories: AdminFeedCategory[];
  canManage?: boolean;
  group?: string;
  page?: number;
  pageCount?: number;
  total?: number;
  pageSize?: number;
}) {
  const { locale } = useTranslation();
  const isNe = locale === "ne";
  const router = useRouter();

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-ink">
            {isNe ? "उत्पादन क्याटलग" : "Product catalog"}
          </h1>
          <p className="mt-1 text-sm text-muted">
            {isNe
              ? "दाना, सप्लिमेन्ट र फोरेज उत्पादनहरू — नाम, कोड, विवरण, इकाई, प्याकेजिङ, पशु प्रजाति, स्वीकृत प्रयोग र तस्वीर।"
              : "Feed, supplement and forage products with code, descriptions, unit, packaging, species, approved usage and image."}
          </p>
        </div>
        {canManage && (
          <Link href="/admin/feed/catalog/create" className={buttonStyles({ size: "sm" })}>
            {isNe ? "नयाँ उत्पादन थप्नुहोस्" : "Add product"}
          </Link>
        )}
      </div>

      <TabLinkStrip
        ariaLabel={isNe ? "उत्पादन क्याटलग कोटी" : "Product catalog categories"}
        activeId={group}
        items={[
          { id: "feed", label: isNe ? "दाना" : "Feed", href: "/admin/feed/catalog?group=feed" },
          { id: "supplement", label: isNe ? "सप्लिमेन्ट" : "Supplements", href: "/admin/feed/catalog?group=supplement" },
          { id: "forage", label: isNe ? "फोरेज / घाँस" : "Forage", href: "/admin/feed/catalog?group=forage" },
        ]}
      />

      <Card padded={false} className="overflow-hidden">
        {products.length === 0 && (
          <p className="px-4 py-8 text-center text-sm text-muted">
            {isNe ? "कुनै उत्पादन छैन।" : "No products yet."}
          </p>
        )}
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-line bg-canvas text-left text-xs uppercase text-muted">
                <th className="px-3 py-2">{isNe ? "उत्पादन" : "Product"}</th>
                <th className="px-3 py-2">{isNe ? "कोटी" : "Category"}</th>
                <th className="px-3 py-2">{isNe ? "इकाई" : "Unit"}</th>
                <th className="px-3 py-2">{isNe ? "प्रजाति" : "Species"}</th>
                <th className="px-3 py-2">{isNe ? "स्थिति" : "Status"}</th>
                <th className="px-3 py-2" />
              </tr>
            </thead>
            <tbody>
              {products.map((product) => (
                <tr key={product.id} className="border-b border-line/60">
                  <td className="px-3 py-2">
                    <div className="flex items-center gap-2.5">
                      {product.image_path && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={`/api/feed-products/${product.id}/image`}
                          alt={product.product_name}
                          className="size-9 shrink-0 rounded-lg border border-line object-cover"
                        />
                      )}
                      <div>
                        <p className="font-medium text-ink">{product.product_name}</p>
                        <p className="text-xs text-muted">
                          {product.product_name_ne ?? ""}{" "}
                          {product.product_code ? `· ${product.product_code}` : ""}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-2">
                    {product.category
                      ? isNe
                        ? product.category.name_ne
                        : product.category.name_en
                      : "—"}
                  </td>
                  <td className="px-3 py-2">{product.standard_unit?.unit_symbol ?? "—"}</td>
                  <td className="px-3 py-2 text-xs">
                    {(product.applicable_species ?? []).join(", ") || "—"}
                  </td>
                  <td className="px-3 py-2">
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
                  <td className="px-3 py-2 text-right">
                    {canManage && (
                      <Link
                        href={`/admin/feed/catalog/${product.id}/edit`}
                        className={buttonStyles({ variant: "secondary", size: "sm" })}
                      >
                        {isNe ? "सम्पादन" : "Edit"}
                      </Link>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="border-t border-line">
          <Pagination
            page={page}
            pageCount={pageCount}
            onPageChange={(nextPage) => {
              if (nextPage >= 1 && nextPage <= pageCount) {
                router.push(`/admin/feed/catalog?group=${group}&page=${nextPage}`);
              }
            }}
            ariaLabel={isNe ? "उत्पादन पृष्ठ नेभिगेसन" : "Product pagination"}
            previousLabel={isNe ? "अघिल्लो पृष्ठ" : "Previous page"}
            nextLabel={isNe ? "अर्को पृष्ठ" : "Next page"}
          />
          <p className="border-t border-line px-4 py-2 text-xs text-muted">
            {isNe
              ? `पृष्ठ ${page} / ${pageCount} · कुल ${total} उत्पादन · प्रति पृष्ठ ${pageSize}`
              : `Page ${page} of ${pageCount} · ${total} products · ${pageSize} per page`}
          </p>
        </div>
      </Card>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card id="brands" padded={false} className="overflow-hidden">
          <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
            <h2 className="text-base font-bold text-ink">{isNe ? "ब्रान्डहरू" : "Brands"}</h2>
            {canManage && (
              <Link href="/admin/feed/brands/create" className={buttonStyles({ variant: "secondary", size: "sm" })}>
                {isNe ? "ब्रान्ड थप्नुहोस्" : "Add brand"}
              </Link>
            )}
          </div>
          <div className="divide-y divide-line">
            {brands.map((brand) => (
              <div key={brand.id} className="flex items-center justify-between gap-2 px-4 py-2.5 text-sm">
                <span className="font-medium text-ink">{brand.brand_name}</span>
                <span className="flex items-center gap-2">
                  <Badge tone={brand.is_active ? "success" : "neutral"}>
                    {brand.brand_type ? optionLabel(brand.brand_type) : "—"}
                  </Badge>
                  {canManage && (
                    <Link
                      href={`/admin/feed/brands/${brand.id}/edit`}
                      className={buttonStyles({ variant: "ghost", size: "sm" })}
                    >
                      {isNe ? "सम्पादन" : "Edit"}
                    </Link>
                  )}
                </span>
              </div>
            ))}
          </div>
        </Card>

        <Card id="categories" padded={false} className="overflow-hidden">
          <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
            <h2 className="text-base font-bold text-ink">{isNe ? "कोटीहरू" : "Categories"}</h2>
            {canManage && (
              <Link
                href="/admin/feed/categories/create"
                className={buttonStyles({ variant: "secondary", size: "sm" })}
              >
                {isNe ? "कोटी थप्नुहोस्" : "Add category"}
              </Link>
            )}
          </div>
          <div className="divide-y divide-line">
            {categories.map((category) => (
              <div key={category.id} className="flex items-center justify-between gap-2 px-4 py-2.5 text-sm">
                <span className="min-w-0">
                  <span className="block truncate font-medium text-ink">
                    {isNe ? category.name_ne : category.name_en || category.name_ne}
                  </span>
                  <span className="block truncate text-xs text-muted">
                    {category.kind ? optionLabel(category.kind) : "—"}
                  </span>
                </span>
                <span className="flex shrink-0 items-center gap-2">
                  <Badge tone={category.is_active ? "success" : "neutral"}>
                    {category.is_active
                      ? isNe
                        ? "सक्रिय"
                        : "Active"
                      : isNe
                        ? "निष्क्रिय"
                        : "Inactive"}
                  </Badge>
                  {canManage && (
                    <Link
                      href={`/admin/feed/categories/${category.id}/edit`}
                      className={buttonStyles({ variant: "ghost", size: "sm" })}
                    >
                      {isNe ? "सम्पादन" : "Edit"}
                    </Link>
                  )}
                </span>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
