import type { Metadata } from "next";

import { loadMeasurementUnits } from "@/features/admin/feed/data";
import { AdminFeedSettingsView } from "@/features/finance/admin-feed-pages";
import { requirePermission } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = {
  title: "Feed Settings · Admin",
  robots: { index: false, follow: false },
};

export default async function AdminFeedSettingsPage() {
  await requirePermission("admin", "/admin/settings/feed", "feed.manage");
  const units = await loadMeasurementUnits();
  return <AdminFeedSettingsView units={units} />;
}
