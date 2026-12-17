import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { AnimalForm } from "@/features/admin/animals/animal-form";
import {
  loadAnimalBreeds,
  loadAnimalDetail,
  loadAnimalTypes,
} from "@/features/admin/animals/data";
import { hasAdminPermission } from "@/features/navigation/admin-navigation";
import { requireRole } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = {
  title: "Edit Animal · Admin",
  robots: { index: false, follow: false },
};

export default async function AdminAnimalEditPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const user = await requireRole("admin", `/admin/animals/${code}/edit`);
  if (!hasAdminPermission(user.roles, user.permissions, "animal.update")) {
    redirect("/forbidden");
  }

  const [animal, breeds, types] = await Promise.all([
    loadAnimalDetail(code),
    loadAnimalBreeds(),
    loadAnimalTypes(),
  ]);

  if (!animal) notFound();

  return <AnimalForm mode="edit" animal={animal} breeds={breeds} types={types} />;
}
