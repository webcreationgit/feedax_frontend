import type { Metadata } from "next";

import { loadAdminResource } from "@/features/admin/feedback-data";
import { MilkSaleForm, type MilkSaleFarmOption } from "@/features/farmer/milk-sale-form";
import { requirePermission } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = { title: "Record milk sale · Admin", robots: { index: false, follow: false } };

export default async function AdminMilkSaleCreatePage() {
  await requirePermission("admin", "/admin/milk-sales/create", "milk_sale.manage");
  const farms = await loadAdminResource<MilkSaleFarmOption[]>("/farms?per_page=100", []);
  return (
    <MilkSaleForm
      farms={Array.isArray(farms) ? farms : []}
      backHref="/admin/milk-sales"
    />
  );
}
