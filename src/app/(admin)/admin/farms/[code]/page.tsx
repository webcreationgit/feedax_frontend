import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { loadAdminUsers } from "@/features/admin/data";
import {
  loadFarmAccessList,
  loadFarmAnimalGroups,
  loadFarmAnimals,
  loadFarmAnimalSummary,
  loadFarmDetail,
  loadFarmFeedSummary,
  loadFarmMilkSummary,
} from "@/features/admin/farms/data";
import { FarmDetailsView } from "@/features/admin/farms/farm-details-view";
import { hasAdminPermission } from "@/features/navigation/admin-navigation";
import { requireRole } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = {
  title: "Farm Profile · Admin",
  robots: { index: false, follow: false },
};

export default async function AdminFarmDetailPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const user = await requireRole("admin", `/admin/farms/${code}`);
  if (!hasAdminPermission(user.roles, user.permissions, "farm.view")) {
    redirect("/forbidden");
  }

  const [
    farm,
    animals,
    animalSummary,
    milkSummary,
    feedSummary,
    accessList,
    groups,
    usersResult,
  ] = await Promise.all([
    loadFarmDetail(code),
    loadFarmAnimals(code),
    loadFarmAnimalSummary(code),
    loadFarmMilkSummary(code),
    loadFarmFeedSummary(code),
    loadFarmAccessList(code),
    loadFarmAnimalGroups(code),
    hasAdminPermission(user.roles, user.permissions, "user.view")
      ? loadAdminUsers({ q: "", status: "active", role: "", page: 1 })
      : Promise.resolve(null),
  ]);

  if (!farm) notFound();

  return (
    <FarmDetailsView
      farm={farm}
      animals={animals}
      animalSummary={animalSummary}
      milkSummary={milkSummary}
      feedSummary={feedSummary}
      accessList={accessList}
      groups={groups}
      userOptions={usersResult?.status === "ok" ? usersResult.rows : []}
    />
  );
}
