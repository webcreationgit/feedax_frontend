import type { Metadata } from "next";

import { FeedBrandForm } from "@/features/admin/feedback/feed-forms";
import { requirePermission } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = { title: "Add brand · Admin", robots: { index: false, follow: false } };

export default async function AdminFeedBrandCreatePage() {
  await requirePermission("admin", "/admin/feed/brands/create", "feed.manage");
  return <FeedBrandForm />;
}
