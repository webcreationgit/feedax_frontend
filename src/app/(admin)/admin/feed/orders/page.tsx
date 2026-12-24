import type { Metadata } from "next";

import { AdminFeedaxOrdersView } from "@/features/finance/admin-feedax-orders";
import { requirePermission } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = {
  title: "FEEDAX Orders · Admin",
  robots: { index: false, follow: false },
};

export default async function AdminFeedaxOrdersPage() {
  await requirePermission("admin", "/admin/feed/orders", "feed.view");
  return <AdminFeedaxOrdersView />;
}
