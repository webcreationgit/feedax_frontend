import type { Metadata } from "next";

import type { AdminSearchParams } from "@/features/admin/params";
import { SharedMilkWorkspace } from "@/features/workspace/route-views";
import { requirePermission } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = {
  title: "Milk Recording · Staff",
  robots: { index: false, follow: false },
};

export default async function StaffMilkPage({
  searchParams,
}: {
  searchParams: Promise<AdminSearchParams>;
}) {
  await requirePermission("staff", "/staff/milk", "milk.view");
  const params = await searchParams;

  return <SharedMilkWorkspace params={params} basePath="/staff/milk" />;
}
