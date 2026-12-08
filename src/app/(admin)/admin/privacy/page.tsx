import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { ConsentPrivacyView } from "@/features/admin/consent/consent-view";
import {
  loadConsentTypes,
  loadPrivacyRequests,
  loadRetentionPolicies,
} from "@/features/admin/consent/data";
import { readPage, type AdminSearchParams } from "@/features/admin/params";
import { hasAdminPermission } from "@/features/navigation/admin-navigation";
import { requireRole } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = {
  title: "Consent & Privacy · Admin",
  robots: { index: false, follow: false },
};

export default async function AdminPrivacyPage({
  searchParams,
}: {
  searchParams: Promise<AdminSearchParams>;
}) {
  const user = await requireRole("admin", "/admin/privacy");
  if (!hasAdminPermission(user.roles, user.permissions, "consent.view")) {
    redirect("/forbidden");
  }

  const params = await searchParams;
  const page = readPage(params.page);

  const [consentTypes, privacyResult, policies] = await Promise.all([
    loadConsentTypes(),
    loadPrivacyRequests(page),
    loadRetentionPolicies(),
  ]);

  return (
    <ConsentPrivacyView
      consentTypes={consentTypes}
      privacyResult={privacyResult}
      policies={policies}
    />
  );
}
