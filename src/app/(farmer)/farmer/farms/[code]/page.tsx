import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { loadFarmAnimals, loadFarmDetail } from "@/features/admin/farms/data";
import { loadAdminItem, queryString } from "@/features/admin/data";
import { readPage, readParam, type AdminSearchParams } from "@/features/admin/params";
import { loadFarmFeedRecords } from "@/features/admin/feed/data";
import { loadFarmerHealth, loadFarmerReproduction } from "@/features/farmer/clinical";
import { FarmerFarmDetailView } from "@/features/farmer/farmer-farm-detail-view";
import { FinanceView, type FinanceReport } from "@/features/farmer/finance-view";
import { requireRole } from "@/lib/auth/session";

export const instant = false;

export const metadata: Metadata = {
  title: "Farm Details · Farmer",
  robots: { index: false, follow: false },
};

export default async function FarmerFarmDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ code: string }>;
  searchParams: Promise<AdminSearchParams>;
}) {
  const { code } = await params;
  await requireRole("farmer", `/farmer/farms/${code}`);

  const farm = await loadFarmDetail(code);
  if (!farm) {
    notFound();
  }

  const query = await searchParams;
  if (readParam(query.view) === "finance") {
    const filters = queryString({ month: readParam(query.month), page: readPage(query.page) });
    const report = await loadAdminItem<FinanceReport>(`/farms/${encodeURIComponent(code)}/finances?${filters}`);
    return <FinanceView report={report} resource="farms" code={code} name={farm.farm_name} />;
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
