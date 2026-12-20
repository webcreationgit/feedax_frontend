import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { loadRegistrationStatus } from "@/features/registration/data";
import { getSession } from "@/lib/auth/session";

import { RegistrationStatusView } from "./status-view";

export const instant = false;

export const metadata: Metadata = {
  title: "Registration status",
  robots: { index: false, follow: false },
};

export default async function RegistrationStatusPage() {
  const session = await getSession();

  if (session.status === "anonymous" || session.status === "expired") {
    redirect("/login?next=/register/status");
  }

  if (session.status === "forbidden") {
    redirect("/forbidden");
  }

  const status = await loadRegistrationStatus();

  return <RegistrationStatusView status={status} mobile={(session.user as { mobile?: string }).mobile} />;
}
