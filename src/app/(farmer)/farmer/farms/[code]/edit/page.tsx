import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { loadShedEnvironments } from "@/features/admin/feedback-data";
import { loadFarmDetail } from "@/features/admin/farms/data";
import { loadRegions } from "@/features/admin/farmers/data";
import { FarmerFarmForm } from "@/features/farmer/farmer-farm-form";
import { requireRole } from "@/lib/auth/session";

export const instant = false;

export const metadata: Metadata = {
  title: "Edit Farm · Farmer",
  robots: { index: false, follow: false },
};

export default async function FarmerFarmEditPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  await requireRole("farmer", `/farmer/farms/${code}/edit`);

  const [farm, regions, shedEnvironments] = await Promise.all([loadFarmDetail(code), loadRegions(), loadShedEnvironments()]);
  if (!farm) notFound();

  return <FarmerFarmForm mode="edit" farm={farm} regions={regions} shedEnvironments={shedEnvironments} />;
}
