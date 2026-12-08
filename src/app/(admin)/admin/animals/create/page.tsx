import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { AnimalForm } from "@/features/admin/animals/animal-form";
import { loadAnimalBreeds, loadAnimalTypes } from "@/features/admin/animals/data";
import { loadAdminFarms } from "@/features/admin/data";
import { readParam, type AdminSearchParams } from "@/features/admin/params";
import { hasAdminPermission } from "@/features/navigation/admin-navigation";
import { requireRole } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = {
  title: "Register Animal · Admin",
  robots: { index: false, follow: false },
};

export default async function AdminAnimalCreatePage({
  searchParams,
}: {
  searchParams: Promise<AdminSearchParams>;
}) {
  const user = await requireRole("admin", "/admin/animals/create");
  if (!hasAdminPermission(user.roles, user.permissions, "animal.create")) {
    redirect("/forbidden");
  }

  const [params, breeds, types, farmsResult] = await Promise.all([
    searchParams,
    loadAnimalBreeds(),
    loadAnimalTypes(),
    loadAdminFarms({ q: "", farmStatus: "", farmType: "", page: 1 }),
  ]);

  return (
    <AnimalForm
      mode="create"
      breeds={breeds}
      types={types}
      farms={farmsResult.status === "ok" ? farmsResult.rows : []}
      defaultFarmCode={readParam(params.farm)}
    />
  );
}
