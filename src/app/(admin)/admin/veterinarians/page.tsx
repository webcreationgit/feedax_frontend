import type { Metadata } from "next";

import { loadAdminResource } from "@/features/admin/feedback-data";
import { VeterinariansView, type VeterinarianRow } from "@/features/admin/feedback/veterinarians-view";
import { requirePermission } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = { title: "Veterinarians · Admin", robots: { index: false, follow: false } };

export default async function AdminVeterinariansPage() {
  await requirePermission("admin", "/admin/veterinarians", "veterinary.manage");
  const [vets, countries] = await Promise.all([
    loadAdminResource<VeterinarianRow[]>("/veterinarians", []),
    loadAdminResource<Array<{ id: number; code: string; name_en: string; is_active?: boolean }>>("/countries", []),
  ]);
  return (
    <VeterinariansView
      veterinarians={Array.isArray(vets) ? vets : []}
      countries={Array.isArray(countries) ? countries.filter((c) => c.is_active !== false) : []}
    />
  );
}
