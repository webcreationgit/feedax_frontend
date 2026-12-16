import type { Metadata } from "next";

import { FeedCategoryForm } from "@/features/admin/feedback/feed-forms";
import { requirePermission } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = { title: "Add category · Admin", robots: { index: false, follow: false } };

export default async function AdminFeedCategoryCreatePage() {
  await requirePermission("admin", "/admin/feed/categories/create", "feed.manage");
  return <FeedCategoryForm />;
}
