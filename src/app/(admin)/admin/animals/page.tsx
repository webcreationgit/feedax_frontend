import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { PageLoading } from "@/components/common/page-loading";
import { AnimalTable } from "@/features/admin/animals/animal-table";
import {
  loadAdminAnimals,
  loadAnimalBreeds,
  loadAnimalTypes,
} from "@/features/admin/animals/data";
import type { AdminAnimalType } from "@/features/admin/animals/types";
import {
  compactQuery,
  readEnumParam,
  readPage,
  readParam,
  type AdminSearchParams,
} from "@/features/admin/params";
import { hasAdminPermission } from "@/features/navigation/admin-navigation";
import { requireRole } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = {
  title: "Animals · Admin",
  robots: { index: false, follow: false },
};

const animalStatuses = ["active", "sold", "deceased", "transferred", "inactive"] as const;
const lactationStatuses = ["lactating", "dry", "heifer", "calf", "unknown"] as const;
const genders = ["female", "male", "unknown"] as const;
const ageGroups = ["calf", "young", "adult"] as const;

async function AdminAnimalsData({
  filters,
  query,
  types,
}: {
  filters: Parameters<typeof loadAdminAnimals>[0];
  query: ReturnType<typeof compactQuery>;
  types: AdminAnimalType[];
}) {
  const [result, breeds] = await Promise.all([
    loadAdminAnimals(filters),
    loadAnimalBreeds(),
  ]);

  return (
    <AnimalTable
      result={result}
      filters={filters}
      query={query}
      breeds={breeds}
      types={types}
    />
  );
}

export default async function AdminAnimalsPage({
  searchParams,
}: {
  searchParams: Promise<AdminSearchParams>;
}) {
  const user = await requireRole("admin", "/admin/animals");
  if (!hasAdminPermission(user.roles, user.permissions, "animal.view")) {
    redirect("/forbidden");
  }

  const params = await searchParams;
  const types = await loadAnimalTypes();
  const breedId = readParam(params.breed, 20);
  const filters = {
    q: readParam(params.q),
    animalType: readEnumParam(
      params.type,
      types.map((type) => type.code),
    ),
    animalStatus: readEnumParam(params.status, animalStatuses),
    lactationStatus: readEnumParam(params.lactation, lactationStatuses),
    farmCode: readParam(params.farm),
    gender: readEnumParam(params.gender, genders),
    breedId: /^\d+$/.test(breedId) ? breedId : "",
    ageGroup: readEnumParam(params.age, ageGroups),
    page: readPage(params.page),
  };

  const query = compactQuery({
    q: filters.q,
    type: filters.animalType,
    status: filters.animalStatus,
    lactation: filters.lactationStatus,
    farm: filters.farmCode,
    gender: filters.gender,
    breed: filters.breedId,
    age: filters.ageGroup,
  });

  return (
    <Suspense fallback={<PageLoading />}>
      <AdminAnimalsData filters={filters} query={query} types={types} />
    </Suspense>
  );
}
