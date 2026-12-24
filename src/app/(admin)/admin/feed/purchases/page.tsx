import type { Metadata } from "next";

import { AdminFeedPurchasesView } from "@/features/finance/admin-feed-pages";
import { requirePermission } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = {
  title: "Feed Purchases · Admin",
  robots: { index: false, follow: false },
};

export default async function AdminFeedPurchasesPage() {
  await requirePermission("admin", "/admin/feed/purchases", "feed.view");
  return <AdminFeedPurchasesView />;
}
