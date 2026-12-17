import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { AdminListUnavailable } from "@/features/admin/admin-ui";
import { BroadcastCenterView } from "@/features/admin/notifications-center/broadcast-center-view";
import { loadBroadcastHistory } from "@/features/admin/notifications-center/data";
import {
  compactQuery,
  readPage,
  readParam,
  type AdminSearchParams,
} from "@/features/admin/params";
import { hasAdminPermission } from "@/features/navigation/admin-navigation";
import { requireRole } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = {
  title: "Broadcast · Notifications · Admin",
  robots: { index: false, follow: false },
};

export default async function AdminNotificationsBroadcastPage({
  searchParams,
}: {
  searchParams: Promise<AdminSearchParams>;
}) {
  const user = await requireRole("admin", "/admin/notifications/broadcast");
  if (!hasAdminPermission(user.roles, user.permissions, "notification.manage")) {
    redirect("/forbidden");
  }

  const params = await searchParams;
  const q = readParam(params.q);
  const status = readParam(params.status);
  const page = readPage(params.page);

  const history = await loadBroadcastHistory({ q, status, page });

  if (history.status !== "ok") {
    return (
      <AdminListUnavailable
        status={history.status === "forbidden" ? "forbidden" : "unavailable"}
      />
    );
  }

  return (
    <BroadcastCenterView
      history={history}
      query={compactQuery({ q, status })}
    />
  );
}
