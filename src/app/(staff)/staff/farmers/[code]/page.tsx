import type { Metadata } from "next";

import { SharedFarmerDetailView } from "@/features/workspace/route-views";
import { requirePermission } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = {
  title: "Farmer Profile · Staff",
  robots: { index: false, follow: false },
};

export default async function StaffFarmerDetailPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  await requirePermission("staff", `/staff/farmers/${code}`, "farmer.view");

  return (
    <SharedFarmerDetailView
      code={code}
      canEdit={false}
      routes={{
        farmers: "/staff/farmers",
        farms: "/staff/farms",
        animals: "/staff/animals",
      }}
    />
  );
}
