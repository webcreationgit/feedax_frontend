import { redirect } from "next/navigation";

import { readParam, type AdminSearchParams } from "@/features/admin/params";
import { requireRole } from "@/lib/auth/session";

export const instant = false;

export default async function FarmerFeedPage({
  searchParams,
}: {
  searchParams: Promise<AdminSearchParams>;
}) {
  await requireRole("farmer", "/farmer/feed");
  const params = await searchParams;
  const rawTab = readParam(params.tab);

  if (rawTab === "add") {
    redirect("/farmer/feed/create");
  }
  if (rawTab === "plans") {
    redirect("/farmer/feed/plans");
  }
  if (rawTab === "purchases") {
    redirect("/farmer/feed/purchases");
  }

  redirect("/farmer/feed/records");
}
