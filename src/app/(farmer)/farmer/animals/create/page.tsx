import type { Metadata } from "next";

import { loadAnimalBreeds, loadAnimalTypes } from "@/features/admin/animals/data";
import { loadAdminFarms } from "@/features/admin/data";
import { readParam, type AdminSearchParams } from "@/features/admin/params";
import { FarmerAnimalForm } from "@/features/farmer/farmer-animal-form";
import { requireRole } from "@/lib/auth/session";

export const instant = false;

export const metadata: Metadata = {
  title: "Add Animal · Farmer",
  robots: { index: false, follow: false },
};

export default async function FarmerAnimalCreatePage({
  searchParams,
}: {
  searchParams: Promise<AdminSearchParams>;
}) {
  await requireRole("farmer", "/farmer/animals/create");

  const [params, breeds, types, farmsResult] = await Promise.all([
    searchParams,
    loadAnimalBreeds(),
    loadAnimalTypes(),
    loadAdminFarms({ q: "", farmStatus: "", farmType: "", page: 1 }),
  ]);

  return (
    <FarmerAnimalForm
      mode="create"
      breeds={breeds}
      types={types}
      farms={farmsResult.status === "ok" ? farmsResult.rows : []}
      defaultFarmCode={readParam(params.farm)}
    />
  );
}
