import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { loadRegions } from "@/features/admin/farmers/data";
import { loadShedEnvironments } from "@/features/admin/feedback-data";
import { loadFarmDetail } from "@/features/admin/farms/data";
import { FarmForm } from "@/features/admin/farms/farm-form";
import { hasAdminPermission } from "@/features/navigation/admin-navigation";
import { requireRole } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = {
  title: "Edit Farm · Admin",
  robots: { index: false, follow: false },
};

export default async function AdminFarmEditPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const user = await requireRole("admin", `/admin/farms/${code}/edit`);
  if (!hasAdminPermission(user.roles, user.permissions, "farm.update")) {
    redirect("/forbidden");
  }

  const [farm, regions, shedEnvironments] = await Promise.all([loadFarmDetail(code), loadRegions(), loadShedEnvironments()]);
  if (!farm) notFound();

  return <FarmForm mode="edit" farm={farm} regions={regions} shedEnvironments={shedEnvironments} />;
}
