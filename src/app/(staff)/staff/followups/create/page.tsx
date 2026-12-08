import type { Metadata } from "next";

import { FollowUpCreateForm } from "@/features/admin/followups/followup-form";
import { requirePermission } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = {
  title: "New Follow-up · Staff",
  robots: { index: false, follow: false },
};

export default async function StaffFollowUpCreatePage() {
  await requirePermission("staff", "/staff/followups/create", "followup.manage");

  return <FollowUpCreateForm basePath="/staff/followups" />;
}
