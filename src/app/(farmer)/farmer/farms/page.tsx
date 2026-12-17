import type { Metadata } from "next";

import { loadAdminFarms } from "@/features/admin/data";
import { compactQuery, readPage, type AdminSearchParams } from "@/features/admin/params";
import { FarmerFarmsView } from "@/features/farmer/farmer-farms-view";
import { requireRole } from "@/lib/auth/session";

export const instant = false;

export const metadata: Metadata = {
  title: "My Farms · Farmer",
  robots: { index: false, follow: false },
};

export default async function FarmerFarmsPage({
  searchParams,
}: {
  searchParams: Promise<AdminSearchParams>;
}) {
  const user = await requireRole("farmer", "/farmer/farms");

  const params = await searchParams;
  const page = readPage(params.page);
  const result = await loadAdminFarms({ q: "", farmStatus: "", farmType: "", page });

  return (
    <FarmerFarmsView
      result={result}
      query={compactQuery({ page: page > 1 ? String(page) : "" })}
      canCreate={
        user.roles.includes("farmer") || user.permissions.includes("farm.create")
      }
    />
  );
}
