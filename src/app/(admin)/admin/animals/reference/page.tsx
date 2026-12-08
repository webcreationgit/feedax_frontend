import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { AnimalReferenceView } from "@/features/admin/animals/animal-reference-view";
import { loadAnimalBreeds, loadAnimalTypes } from "@/features/admin/animals/data";
import { hasAdminPermission } from "@/features/navigation/admin-navigation";
import { requireRole } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = {
  title: "Animal Types & Breeds · Admin",
  robots: { index: false, follow: false },
};

export default async function AdminAnimalReferencePage() {
  const user = await requireRole("admin", "/admin/animals/reference");
  if (!hasAdminPermission(user.roles, user.permissions, "animal.update")) {
    redirect("/forbidden");
  }

  const [types, breeds] = await Promise.all([loadAnimalTypes(), loadAnimalBreeds()]);

  return <AnimalReferenceView types={types} breeds={breeds} />;
}
