import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { loadFarmerDetail } from "@/features/admin/farmers/data";
import { FarmerForm } from "@/features/admin/farmers/farmer-form";
import { hasAdminPermission } from "@/features/navigation/admin-navigation";
import { requireRole } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = {
  title: "Edit Farmer · Admin",
  robots: { index: false, follow: false },
};

export default async function AdminFarmerEditPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const user = await requireRole("admin", `/admin/farmers/${code}/edit`);
  if (!hasAdminPermission(user.roles, user.permissions, "farmer.update")) {
    redirect("/forbidden");
  }

  const farmer = await loadFarmerDetail(code);
  if (!farmer) notFound();

  return <FarmerForm mode="edit" farmer={farmer} />;
}
