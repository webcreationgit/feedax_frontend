import type { Metadata } from "next";

import { loadAdminResource } from "@/features/admin/feedback-data";
import { MilkSaleForm, type MilkSaleFarmOption } from "@/features/farmer/milk-sale-form";
import { getAdminCountryCode } from "@/lib/admin-country";
import { requirePermission } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = { title: "Record milk sale · Admin", robots: { index: false, follow: false } };

export default async function AdminMilkSaleCreatePage() {
  await requirePermission("admin", "/admin/milk-sales/create", "milk_sale.manage");
  const country = await getAdminCountryCode();
  const farms = await loadAdminResource<MilkSaleFarmOption[]>("/farms?per_page=100", []);
  return (
    <MilkSaleForm
      farms={Array.isArray(farms) ? farms : []}
      currencyCode={country === "IN" ? "INR" : "NPR"}
      backHref="/admin/milk-sales"
    />
  );
}
