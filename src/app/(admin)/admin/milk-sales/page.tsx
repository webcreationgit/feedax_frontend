import type { Metadata } from "next";

import { loadAdminPage, loadAdminResource } from "@/features/admin/feedback-data";
import { MilkSalesView, type MilkSaleRow, type MilkSalesSummaryData } from "@/features/farmer/sales-view";
import { getAdminCountryCode } from "@/lib/admin-country";
import { requirePermission } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = { title: "Milk sales · Admin", robots: { index: false, follow: false } };

const emptySummary: MilkSalesSummaryData = {
  totals: { records: 0, quantity: 0, total_amount: 0, deductions: 0, net_amount: 0, received_amount: 0, outstanding_amount: 0 },
  summaries: { daily: [], weekly: [], "15_day": [], monthly: [], by_category: [], by_buyer: [] },
};

export default async function AdminMilkSalesPage() {
  await requirePermission("admin", "/admin/milk-sales", ["milk_sale.manage", "milk_sale.view"]);
  const country = await getAdminCountryCode();
  const [salesRes, summary] = await Promise.all([
    loadAdminPage<MilkSaleRow>("/milk-sales?per_page=50", { rows: [] }),
    loadAdminResource<MilkSalesSummaryData>("/milk-sales/summary", emptySummary),
  ]);
  return (
    <MilkSalesView
      rows={salesRes.rows}
      summary={summary}
      readOnly={false}
      currencyCode={country === "IN" ? "INR" : "NPR"}
      createHref="/admin/milk-sales/create"
    />
  );
}
