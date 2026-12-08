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
import { FarmerAnimalDetailsView } from "@/features/farmer/farmer-animal-details-view";
import { requireRole } from "@/lib/auth/session";

export const instant = false;

export const metadata: Metadata = {
  title: "Animal Profile · Farmer",
  robots: { index: false, follow: false },
};

export default async function FarmerAnimalDetailPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  await requireRole("farmer", `/farmer/animals/${code}`);

  const animal = await loadAnimalDetail(code);
  if (!animal) {
    notFound();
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
