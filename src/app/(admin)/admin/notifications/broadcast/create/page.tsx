import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { AdminListUnavailable } from "@/features/admin/admin-ui";
import { BroadcastCreateView } from "@/features/admin/notifications-center/broadcast-create-view";
import {
  loadBroadcastById,
  loadBroadcastMeta,
} from "@/features/admin/notifications-center/data";
import { readParam, type AdminSearchParams } from "@/features/admin/params";
import { hasAdminPermission } from "@/features/navigation/admin-navigation";
import { requireRole } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = {
  title: "New Broadcast · Notifications · Admin",
  robots: { index: false, follow: false },
};

export default async function AdminCreateBroadcastPage({
  searchParams,
}: {
  searchParams: Promise<AdminSearchParams>;
}) {
  const user = await requireRole(
    "admin",
    "/admin/notifications/broadcast/create",
  );
  if (!hasAdminPermission(user.roles, user.permissions, "notification.manage")) {
    redirect("/forbidden");
  }

  const params = await searchParams;
  const editRaw = readParam(params.edit);
  const editId = editRaw && /^\d+$/.test(editRaw) ? Number(editRaw) : null;

  const [meta, initialBroadcast] = await Promise.all([
    loadBroadcastMeta(),
    editId ? loadBroadcastById(editId) : Promise.resolve(null),
  ]);

  if (!meta) {
    return <AdminListUnavailable status="unavailable" />;
  }

  return (
    <BroadcastCreateView meta={meta} initialBroadcast={initialBroadcast} />
  );
}
