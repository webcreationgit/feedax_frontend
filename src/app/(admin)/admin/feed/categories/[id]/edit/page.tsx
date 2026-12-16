import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { loadFeedCategories } from "@/features/admin/feed/data";
import { FeedCategoryForm } from "@/features/admin/feedback/feed-forms";
import { requirePermission } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = { title: "Edit category · Admin", robots: { index: false, follow: false } };

export default async function AdminFeedCategoryEditPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  await requirePermission("admin", `/admin/feed/categories/${id}/edit`, "feed.manage");
  const categories = await loadFeedCategories();
  const category = categories.find((row) => String(row.id) === id);
  if (!category) notFound();
  return <FeedCategoryForm category={category} />;
}
