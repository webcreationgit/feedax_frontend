import type { Metadata } from "next";

import { SharedFarmDetailView } from "@/features/workspace/route-views";
import { requirePermission } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = {
  title: "Farm Profile · Staff",
  robots: { index: false, follow: false },
};

export default async function StaffFarmDetailPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  await requirePermission("staff", `/staff/farms/${code}`, "farm.view");

  return (
    <SharedFarmDetailView
      code={code}
      canEdit={false}
      routes={{
        farms: "/staff/farmers",
        farmers: "/staff/farmers",
        animals: "/staff/animals",
        milk: "/staff/milk",
        feed: "/staff/feed",
      }}
    />
  );
}
