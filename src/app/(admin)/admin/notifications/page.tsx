import { redirect } from "next/navigation";

import { hasAdminPermission } from "@/features/navigation/admin-navigation";
import { requireRole } from "@/lib/auth/session";

export const instant = false;

export default async function AdminNotificationsRootRedirectPage() {
  const user = await requireRole("admin", "/admin/notifications");
  const canManage = hasAdminPermission(
    user.roles,
    user.permissions,
    "notification.manage",
  );

  redirect(
    canManage
      ? "/admin/notifications/broadcast"
      : "/admin/notifications/in-app-logs",
  );
}
