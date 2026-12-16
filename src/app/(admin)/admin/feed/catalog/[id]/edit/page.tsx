import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { loadFeedBrands, loadFeedCategories, loadMeasurementUnits } from "@/features/admin/feed/data";
import type { AdminFeedProduct } from "@/features/admin/feed/types";
import { FeedProductForm } from "@/features/admin/feedback/feed-forms";
import { loadAdminPage } from "@/features/admin/feedback-data";
import { requirePermission } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = { title: "Edit product · Admin", robots: { index: false, follow: false } };

export default async function AdminFeedCatalogEditPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  await requirePermission("admin", `/admin/feed/catalog/${id}/edit`, "feed.manage");
  const [productsRes, brands, categories, units] = await Promise.all([
    loadAdminPage<AdminFeedProduct>("/feed-products?per_page=100&is_feedax_product=1", { rows: [] }),
    loadFeedBrands(),
    loadFeedCategories(),
    loadMeasurementUnits(),
  ]);
  const product = productsRes.rows.find((row) => String(row.id) === id);
  if (!product) notFound();
  return <FeedProductForm product={product} brands={brands} categories={categories} units={units} />;
}
