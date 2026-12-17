import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { loadFeedBrands } from "@/features/admin/feed/data";
import { FeedBrandForm } from "@/features/admin/feedback/feed-forms";
import { requirePermission } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = { title: "Edit brand · Admin", robots: { index: false, follow: false } };

export default async function AdminFeedBrandEditPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  await requirePermission("admin", `/admin/feed/brands/${id}/edit`, "feed.manage");
  const brands = await loadFeedBrands();
  const brand = brands.find((row) => String(row.id) === id);
  if (!brand) notFound();
  return <FeedBrandForm brand={brand} />;
}
