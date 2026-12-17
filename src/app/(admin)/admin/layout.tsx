import type { Metadata } from "next";
import type { ReactNode } from "react";

import { DashboardShell } from "@/components/layout/dashboard-shell";
import { loadHeaderNotifications } from "@/features/admin/notifications";
import { loadDisplaySettings } from "@/features/admin/settings/data";
import { requireRole } from "@/lib/auth/session";

/** The session guard must run before this segment can render. */
export const instant = false;

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const [user, displaySettings] = await Promise.all([
    requireRole("admin", "/admin"),
    loadDisplaySettings(),
  ]);

  return (
    <DashboardShell
      role="admin"
      user={user}
      headerNotifications={loadHeaderNotifications()}
      displaySettings={displaySettings}
    >
      {children}
    </DashboardShell>
  );
}
