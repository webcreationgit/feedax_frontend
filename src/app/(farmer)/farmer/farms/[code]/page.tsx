import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { loadFarmAnimals, loadFarmDetail } from "@/features/admin/farms/data";
import { loadFarmFeedRecords } from "@/features/admin/feed/data";
import { loadFarmerHealth, loadFarmerReproduction } from "@/features/farmer/clinical";
import { FarmerFarmDetailView } from "@/features/farmer/farmer-farm-detail-view";
import { requireRole } from "@/lib/auth/session";

export const instant = false;

export const metadata: Metadata = {
  title: "Farm Details · Farmer",
  robots: { index: false, follow: false },
};

export default async function FarmerFarmDetailPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  await requireRole("farmer", `/farmer/farms/${code}`);

  const farm = await loadFarmDetail(code);
  if (!farm) {
    notFound();
  }

  const [animals, feedRecordsRes, healthRes, reproductionRes] = await Promise.all([
    loadFarmAnimals(code),
    loadFarmFeedRecords(code, 1),
    loadFarmerHealth({
      farmCode: code,
      animalCode: "",
      category: "",
      page: 1,
    }),
    loadFarmerReproduction({
      farmCode: code,
      animalCode: "",
      eventType: "",
      page: 1,
    }),
  ]);

  return (
    <FarmerFarmDetailView
      farm={farm}
      animals={animals}
      feedRecords={feedRecordsRes.status === "ok" ? feedRecordsRes.rows : []}
      healthOverview={healthRes.status === "ok" ? healthRes.data : null}
      reproductionOverview={reproductionRes.status === "ok" ? reproductionRes.data : null}
    />
  );
}
