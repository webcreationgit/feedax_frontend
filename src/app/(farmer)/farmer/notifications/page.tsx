import type { Metadata } from "next";

import { loadNotificationsList } from "@/features/admin/notifications-center/data";
import { type AdminSearchParams, readPage, readParam } from "@/features/admin/params";
import { FarmerNotificationsView } from "@/features/farmer/farmer-notifications-view";
import { requireRole } from "@/lib/auth/session";

export const instant = false;

export const metadata: Metadata = {
  title: "Notifications · Farmer",
  robots: { index: false, follow: false },
};

export default async function FarmerNotificationsPage({
  searchParams,
}: {
  searchParams: Promise<AdminSearchParams>;
}) {
  await requireRole("farmer", "/farmer/notifications");

  const params = await searchParams;
  const page = readPage(params.page);
  const unreadOnly = readParam(params.unread, 1) === "1";
  const result = await loadNotificationsList(page, unreadOnly);

  return (
    <FarmerNotificationsView
      result={result}
      page={page}
      query={unreadOnly ? { unread: "1" } : {}}
      unreadOnly={unreadOnly}
    />
  );
}
