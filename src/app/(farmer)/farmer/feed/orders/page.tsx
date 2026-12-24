import type { Metadata } from "next";

import { loadFeedProducts } from "@/features/admin/feed/data";
import { readParam, type AdminSearchParams } from "@/features/admin/params";
import { loadFarmerFarms } from "@/features/farmer/feedback-data";
import { FarmerFeedaxOrders } from "@/features/finance/farmer-feedax-orders";
import { requireRole } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = {
  title: "FEEDAX Orders · Farmer",
  robots: { index: false, follow: false },
};

export default async function FarmerFeedaxOrdersPage({
  searchParams,
}: {
  searchParams: Promise<AdminSearchParams>;
}) {
  await requireRole("farmer", "/farmer/feed/orders");
  const params = await searchParams;

  const [farms, productsResult] = await Promise.all([
    loadFarmerFarms(),
    loadFeedProducts({ q: "", page: 1, isFeedaxProduct: true, isActive: true }, 200),
  ]);

  return (
    <FarmerFeedaxOrders
      farms={farms.map((farm) => ({
        farm_code: farm.farm_code,
        farm_name: farm.farm_name,
        owner_farmer_code: null,
        owner_name: null,
      }))}
      products={productsResult.status === "ok" ? productsResult.rows : []}
      initialFarmCode={readParam(params.farm)}
      initialOrderOpen={readParam(params.add) === "1"}
    />
  );
}
