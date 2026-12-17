import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { AdminListUnavailable } from "@/features/admin/admin-ui";
import { loadMeasurementUnits } from "@/features/admin/feed/data";
import { readParam, type AdminSearchParams } from "@/features/admin/params";
import { loadSystemSettings } from "@/features/admin/settings/data";
import { SystemSettingsView } from "@/features/admin/settings/settings-view";
import { hasAdminPermission } from "@/features/navigation/admin-navigation";
import { requireRole } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = {
  title: "System Settings · Admin",
  robots: { index: false, follow: false },
};

export default async function AdminSettingsPage({
  searchParams,
}: {
  searchParams: Promise<AdminSearchParams>;
}) {
  const user = await requireRole("admin", "/admin/settings");
  if (!hasAdminPermission(user.roles, user.permissions, ["role.manage", "user.manage"])) {
    redirect("/forbidden");
  }

  // No separate /health probe: loading the settings below already proves the
  // API answered, and one fewer backend call is one less round trip per render.
  const [params, payload, units] = await Promise.all([
    searchParams,
    loadSystemSettings(),
    loadMeasurementUnits(),
  ]);

  if (!payload) {
    return <AdminListUnavailable status="unavailable" />;
  }

  const initialTab = readParam(params.tab);
  if (initialTab === "notifications_integrations") {
    redirect("/admin/settings/notifications");
  }

  return (
    <SystemSettingsView
      initialSettings={payload.settings}
      systemInfo={payload.system_info}
      units={units}
      apiHealthOk={payload !== null}
      twoFactorEnabled={user.twoFactorEnabled}
      initialTab={initialTab}
    />
  );
}
