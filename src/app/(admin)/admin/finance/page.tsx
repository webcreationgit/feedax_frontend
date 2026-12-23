import type { Metadata } from "next";

import { AdminFinanceView } from "@/features/finance/admin-finance-view";
import { requireRole } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = {
  title: "Farm Finance · Admin",
  robots: { index: false, follow: false },
};

export default async function AdminFinancePage() {
  const user = await requireRole("admin", "/admin/finance");
  const canManage =
    user.roles.includes("super_admin") ||
    user.roles.includes("admin") ||
    user.permissions.includes("finance.manage");

  return <AdminFinanceView canManage={canManage} />;
}
