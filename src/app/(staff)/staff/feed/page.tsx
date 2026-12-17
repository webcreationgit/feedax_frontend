import type { Metadata } from "next";

import type { AdminSearchParams } from "@/features/admin/params";
import { SharedFeedWorkspace } from "@/features/workspace/route-views";
import { requirePermission } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = {
  title: "Feed Usage · Staff",
  robots: { index: false, follow: false },
};

export default async function StaffFeedPage({
  searchParams,
}: {
  searchParams: Promise<AdminSearchParams>;
}) {
  await requirePermission("staff", "/staff/feed", "feed.view");
  const params = await searchParams;

  return (
    <SharedFeedWorkspace
      params={params}
      basePath="/staff/feed"
      allowCatalogManage={false}
    />
  );
}
