import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { loadRegions } from "@/features/admin/farmers/data";
import { loadStaffDetail } from "@/features/admin/staff/data";
import { StaffForm } from "@/features/admin/staff/staff-form";
import { hasAdminPermission } from "@/features/navigation/admin-navigation";
import { requireRole } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = {
  title: "Edit Staff Profile · Admin",
  robots: { index: false, follow: false },
};

export default async function AdminStaffEditPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await requireRole("admin", `/admin/staff/${id}/edit`);
  if (!hasAdminPermission(user.roles, user.permissions, "staff.manage")) {
    redirect("/forbidden");
  }

  const [staff, regions] = await Promise.all([loadStaffDetail(id), loadRegions()]);
  if (!staff) notFound();

  return <StaffForm mode="edit" staff={staff} regions={regions} />;
}
