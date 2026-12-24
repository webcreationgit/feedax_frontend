import type { Metadata } from "next";
import { notFound } from "next/navigation";

import {
  loadFeedBrands,
  loadFeedCategories,
  loadFeedProduct,
  loadMeasurementUnits,
} from "@/features/admin/feed/data";
import { FeedProductForm } from "@/features/admin/feedback/feed-forms";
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
  const [product, brands, categories, units] = await Promise.all([
    loadFeedProduct(id),
    loadFeedBrands(),
    loadFeedCategories(),
    loadMeasurementUnits(),
  ]);
  if (!product) notFound();
  return <FeedProductForm product={product} brands={brands} categories={categories} units={units} />;
}
