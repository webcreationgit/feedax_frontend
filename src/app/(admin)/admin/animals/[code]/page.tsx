import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { AnimalDetailsView } from "@/features/admin/animals/animal-details-view";
import {
  loadAnimalCalvingRecords,
  loadAnimalDetail,
  loadAnimalHealthRecords,
  loadAnimalOwnershipHistory,
  loadAnimalProfileSummary,
  loadAnimalReproductiveRecords,
  loadAnimalStatusHistory,
  loadAnimalVaccinations,
  loadVaccinationSchedules,
} from "@/features/admin/animals/data";
import { loadAdminFarms } from "@/features/admin/data";
import { loadFarmAnimals } from "@/features/admin/farms/data";
import { hasAdminPermission } from "@/features/navigation/admin-navigation";
import { requireRole } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = {
  title: "Animal Profile · Admin",
  robots: { index: false, follow: false },
};

export default async function AdminAnimalDetailPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const user = await requireRole("admin", `/admin/animals/${code}`);
  if (!hasAdminPermission(user.roles, user.permissions, "animal.view")) {
    redirect("/forbidden");
  }

  const [
    animal,
    profileSummary,
    healthRecords,
    vaccinations,
    reproductiveRecords,
    calvingRecords,
    statusHistory,
    ownershipHistory,
    vaccinationSchedules,
    farmsResult,
  ] = await Promise.all([
    loadAnimalDetail(code),
    loadAnimalProfileSummary(code),
    loadAnimalHealthRecords(code),
    loadAnimalVaccinations(code),
    loadAnimalReproductiveRecords(code),
    loadAnimalCalvingRecords(code),
    loadAnimalStatusHistory(code),
    loadAnimalOwnershipHistory(code),
    loadVaccinationSchedules(),
    loadAdminFarms({ q: "", farmStatus: "active", farmType: "", page: 1 }),
  ]);

  if (!animal) notFound();

  const farmAnimals = animal.farm?.farm_code
    ? await loadFarmAnimals(animal.farm.farm_code)
    : [];

  return (
    <AnimalDetailsView
      animal={animal}
      profileSummary={profileSummary}
      farmAnimals={farmAnimals.filter(
        (candidate) => candidate.animal_code !== animal.animal_code,
      )}
      healthRecords={healthRecords}
      vaccinations={vaccinations}
      reproductiveRecords={reproductiveRecords}
      calvingRecords={calvingRecords}
      statusHistory={statusHistory}
      ownershipHistory={ownershipHistory}
      vaccinationSchedules={vaccinationSchedules}
      farms={farmsResult.status === "ok" ? farmsResult.rows : []}
    />
  );
}
