import type { Metadata } from "next";

import {
  MilkSalesView,
  type MilkSaleRow,
  type MilkSalesSummaryData,
} from "@/features/farmer/sales-view";
import { loadFarmerPaginated, loadFarmerResource } from "@/features/farmer/feedback-data";
import { requireRole } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = {
  title: "Milk sales · Farmer",
  robots: { index: false, follow: false },
};

const emptySummary: MilkSalesSummaryData = {
  totals: { records: 0, quantity: 0, total_amount: 0, deductions: 0, net_amount: 0, received_amount: 0, outstanding_amount: 0 },
  summaries: { daily: [], weekly: [], "15_day": [], monthly: [], by_category: [], by_buyer: [] },
};

export default async function FarmerMilkSalesPage() {
  await requireRole("farmer", "/farmer/milk-sales");
  const [rows, summary] = await Promise.all([
    loadFarmerPaginated<MilkSaleRow>("/milk-sales?per_page=30"),
    loadFarmerResource<MilkSalesSummaryData>("/milk-sales/summary", emptySummary),
  ]);

  return (
    <MilkSalesView
      rows={rows}
      summary={summary}
      createHref="/farmer/milk-sales/create"
    />
  );
}
