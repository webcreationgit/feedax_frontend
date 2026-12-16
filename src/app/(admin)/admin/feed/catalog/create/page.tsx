import type { Metadata } from "next";

import { loadFeedBrands, loadFeedCategories, loadMeasurementUnits } from "@/features/admin/feed/data";
import { FeedProductForm } from "@/features/admin/feedback/feed-forms";
import { requirePermission } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = { title: "Add product · Admin", robots: { index: false, follow: false } };

export default async function AdminFeedCatalogCreatePage() {
  await requirePermission("admin", "/admin/feed/catalog/create", "feed.manage");
  const [brands, categories, units] = await Promise.all([
    loadFeedBrands(),
    loadFeedCategories(),
    loadMeasurementUnits(),
  ]);
  return <FeedProductForm brands={brands} categories={categories} units={units} />;
}
