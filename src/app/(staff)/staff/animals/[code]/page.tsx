import type { Metadata } from "next";

import { SharedAnimalDetailView } from "@/features/workspace/route-views";
import { requirePermission } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = {
  title: "Animal Profile · Staff",
  robots: { index: false, follow: false },
};

export default async function StaffAnimalDetailPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  await requirePermission("staff", `/staff/animals/${code}`, "animal.view");

  return (
    <SharedAnimalDetailView
      code={code}
      canEdit={false}
      routes={{
        animals: "/staff/farmers",
        farms: "/staff/farms",
      }}
    />
  );
}
