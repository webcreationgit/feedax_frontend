import type { Metadata } from "next";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";

import { PreferredLocaleSync } from "@/components/common/preferred-locale-sync";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { loadHeaderNotifications } from "@/features/admin/notifications";
import { loadDisplaySettings } from "@/features/admin/settings/data";
import { loadRegistrationStatus } from "@/features/registration/data";
import { requireRole } from "@/lib/auth/session";

/** The session guard must run before this segment can render. */
export const instant = false;

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

async function requireApprovedFarmer() {
  const user = await requireRole("farmer", "/farmer");
  // A self-registered farmer is locked out of the panel until FEEDAX approves
  // the registration; the API rejects the same requests server-side.
  if (user.roles.length === 1 && user.roles[0] === "farmer") {
    const status = await loadRegistrationStatus();

    if (status !== null && (status.status !== "active" || status.manual_mobile_verification_pending)) {
      redirect("/register/status");
    }
  }

  return user;
}

export default async function FarmerLayout({ children }: { children: ReactNode }) {
  const [user, displaySettings] = await Promise.all([
    requireApprovedFarmer(),
    loadDisplaySettings(),
  ]);

  return (
    <DashboardShell
      role="farmer"
      user={user}
      headerNotifications={loadHeaderNotifications()}
      displaySettings={displaySettings}
    >
      <PreferredLocaleSync preferredLanguage={user.preferredLanguage} />
      {children}
    </DashboardShell>
  );
}
