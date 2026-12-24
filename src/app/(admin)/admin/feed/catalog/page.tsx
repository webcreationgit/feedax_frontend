import type { Metadata } from "next";

import { loadFeedBrands, loadFeedCategories } from "@/features/admin/feed/data";
import type { AdminFeedProduct } from "@/features/admin/feed/types";
import { loadAdminPage } from "@/features/admin/feedback-data";
import { FeedCatalogView } from "@/features/admin/feedback/feed-catalog-view";
import type { AdminSearchParams } from "@/features/admin/params";
import { readParam } from "@/features/admin/params";
import { hasPermission } from "@/lib/auth/permissions";
import { requirePermission } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = {
  title: "Product Catalog · Admin",
  robots: { index: false, follow: false },
};

const PAGE_SIZE = 15;

export default async function AdminFeedCatalogPage({
  searchParams,
}: {
  searchParams: Promise<AdminSearchParams>;
}) {
  const user = await requirePermission("admin", "/admin/feed/catalog", "feed.view");
  const canManage = hasPermission(user.roles, user.permissions, "feed.manage");
  const params = await searchParams;

  const requestedTab = readParam(params.tab) ?? "products";
  const tab: "products" | "categories" | "brands" =
    requestedTab === "categories" || requestedTab === "brands" ? requestedTab : "products";

  const requestedPage = Math.max(1, Number.parseInt(readParam(params.page) ?? "1", 10) || 1);
  const rawType = readParam(params.type) ?? readParam(params.group) ?? "";
  const productType = ["feed", "supplement", "forage"].includes(rawType) ? rawType : "";
  const q = readParam(params.q) ?? "";
  const categoryId = readParam(params.category) ?? "";
  const brandId = readParam(params.brand) ?? "";
  const status = readParam(params.status) ?? "";

  const apiParams = new URLSearchParams({
    per_page: String(PAGE_SIZE),
    page: String(requestedPage),
  });
  if (productType) apiParams.set("product_type", productType);
  if (q) apiParams.set("q", q);
  if (categoryId) apiParams.set("category_id", categoryId);
  if (brandId) apiParams.set("brand_id", brandId);
  if (status === "active") apiParams.set("is_active", "1");
  if (status === "inactive") apiParams.set("is_active", "0");

  const [productsRes, brands, categories] = await Promise.all([
    loadAdminPage<AdminFeedProduct>(`/feed-products?${apiParams.toString()}`, { rows: [] }),
    loadFeedBrands(),
    loadFeedCategories(),
  ]);

  const meta = (productsRes.meta ?? {}) as {
    current_page?: number;
    last_page?: number;
    total?: number;
  };

  return (
    <FeedCatalogView
      products={productsRes.rows}
      brands={brands}
      categories={categories}
      canManage={canManage}
      initialTab={tab}
      filters={{
        q,
        productType,
        categoryId,
        brandId,
        status,
      }}
      page={meta.current_page ?? requestedPage}
      pageCount={meta.last_page ?? 1}
      total={meta.total ?? productsRes.rows.length}
      pageSize={PAGE_SIZE}
    />
  );
}
