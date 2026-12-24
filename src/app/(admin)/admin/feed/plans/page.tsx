import type { Metadata } from "next";

import { AdminFeedPlansView } from "@/features/finance/admin-feed-pages";
import { requirePermission } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = {
  title: "Feeding Plans · Admin",
  robots: { index: false, follow: false },
};

export default async function AdminFeedPlansPage() {
  await requirePermission("admin", "/admin/feed/plans", "feed.view");
  return <AdminFeedPlansView />;
}
