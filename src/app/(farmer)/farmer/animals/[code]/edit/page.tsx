import type { Metadata } from "next";
import { notFound } from "next/navigation";

import {
  loadAnimalBreeds,
  loadAnimalDetail,
  loadAnimalTypes,
} from "@/features/admin/animals/data";
import { FarmerAnimalForm } from "@/features/farmer/farmer-animal-form";
import { requireRole } from "@/lib/auth/session";

export const instant = false;

export const metadata: Metadata = {
  title: "Edit Animal · Farmer",
  robots: { index: false, follow: false },
};

export default async function FarmerAnimalEditPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  await requireRole("farmer", `/farmer/animals/${code}/edit`);

  const [animal, breeds, types] = await Promise.all([
    loadAnimalDetail(code),
    loadAnimalBreeds(),
    loadAnimalTypes(),
  ]);

  if (!animal) notFound();

  return <FarmerAnimalForm mode="edit" animal={animal} breeds={breeds} types={types} />;
}
