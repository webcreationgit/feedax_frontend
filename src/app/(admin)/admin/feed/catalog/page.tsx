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
export const metadata: Metadata = { title: "FEEDAX products · Admin", robots: { index: false, follow: false } };

const PAGE_SIZE = 10;

export default async function AdminFeedCatalogPage({
  searchParams,
}: {
  searchParams: Promise<AdminSearchParams>;
}) {
  const user = await requirePermission("admin", "/admin/feed/catalog", "feed.view");
  const canManage = hasPermission(user.roles, user.permissions, "feed.manage");
  const params = await searchParams;
  const requestedPage = Math.max(1, Number.parseInt(readParam(params.page) ?? "1", 10) || 1);
  const requestedGroup = readParam(params.group) ?? "";
  const group = ["feed", "supplement", "forage"].includes(requestedGroup)
    ? requestedGroup
    : "feed";

  const [productsRes, brands, categories] = await Promise.all([
    loadAdminPage<AdminFeedProduct>(
      `/feed-products?per_page=${PAGE_SIZE}&page=${requestedPage}&category_group=${group}`,
      { rows: [] },
    ),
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
      group={group}
      page={meta.current_page ?? requestedPage}
      pageCount={meta.last_page ?? 1}
      total={meta.total ?? productsRes.rows.length}
      pageSize={PAGE_SIZE}
    />
  );
}
