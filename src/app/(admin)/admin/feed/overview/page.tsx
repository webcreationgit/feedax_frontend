import type { Metadata } from "next";

import { AdminFeedOverviewView } from "@/features/finance/admin-feed-pages";
import { requirePermission } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = {
  title: "Feed Overview · Admin",
  robots: { index: false, follow: false },
};

export default async function AdminFeedOverviewPage() {
  await requirePermission("admin", "/admin/feed/overview", "feed.view");
  return <AdminFeedOverviewView />;
}
