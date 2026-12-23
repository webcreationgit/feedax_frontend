import type { Metadata } from "next";
import { notFound } from "next/navigation";

import {
  loadAnimalCalvingRecords,
  loadAnimalDetail,
  loadAnimalHealthRecords,
  loadAnimalProfileSummary,
  loadAnimalReproductiveRecords,
  loadAnimalVaccinations,
} from "@/features/admin/animals/data";
import { loadAdminItem, queryString } from "@/features/admin/data";
import { readPage, readParam, type AdminSearchParams } from "@/features/admin/params";
import { FarmerAnimalDetailsView } from "@/features/farmer/farmer-animal-details-view";
import { FinanceView, type FinanceReport } from "@/features/farmer/finance-view";
import { requireRole } from "@/lib/auth/session";

export const instant = false;

export const metadata: Metadata = {
  title: "Animal Profile · Farmer",
  robots: { index: false, follow: false },
};

export default async function FarmerAnimalDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ code: string }>;
  searchParams: Promise<AdminSearchParams>;
}) {
  const { code } = await params;
  await requireRole("farmer", `/farmer/animals/${code}`);

  const animal = await loadAnimalDetail(code);
  if (!animal) {
    notFound();
  }

  const query = await searchParams;
  if (readParam(query.view) === "finance") {
    const filters = queryString({ month: readParam(query.month), page: readPage(query.page) });
    const report = await loadAdminItem<FinanceReport>(`/animals/${encodeURIComponent(code)}/finances?${filters}`);
    return <FinanceView report={report} resource="animals" code={code} name={animal.animal_name || code} />;
  }

  const [
    profileSummary,
    healthRecords,
    vaccinations,
    reproductiveRecords,
    calvingRecords,
  ] = await Promise.all([
    loadAnimalProfileSummary(code),
    loadAnimalHealthRecords(code),
    loadAnimalVaccinations(code),
    loadAnimalReproductiveRecords(code),
    loadAnimalCalvingRecords(code),
  ]);

  return (
    <FarmerAnimalDetailsView
      animal={animal}
      profileSummary={profileSummary}
      healthRecords={healthRecords}
      vaccinations={vaccinations}
      reproductiveRecords={reproductiveRecords}
      calvingRecords={calvingRecords}
    />
  );
}
