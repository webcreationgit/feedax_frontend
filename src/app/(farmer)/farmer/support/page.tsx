import type { Metadata } from "next";

import { loadAdminArray, loadAdminList } from "@/features/admin/data";
import { FarmerSupportView } from "@/features/farmer/farmer-support-view";
import type {
  FarmerSupportCategory,
  FarmerSupportTicket,
} from "@/features/farmer/support-types";
import { callLaravel } from "@/lib/auth/backend";
import { getSessionToken, requireRole } from "@/lib/auth/session";

export const instant = false;

export const metadata: Metadata = {
  title: "Support · Farmer",
  robots: { index: false, follow: false },
};

export default async function FarmerSupportPage() {
  await requireRole("farmer", "/farmer/support");

  const token = await getSessionToken();
  let farmerCode: string | null = null;

  if (token) {
    try {
      const { data } = await callLaravel<{ farmer_code?: string | null }>("/auth/me", { token });
      farmerCode = data?.farmer_code ?? null;
    } catch {
      farmerCode = null;
    }
  }

  const [categories, tickets] = await Promise.all([
    loadAdminArray<FarmerSupportCategory>("/support-categories"),
    loadAdminList<FarmerSupportTicket>("/support-tickets?per_page=50"),
  ]);

  return (
    <FarmerSupportView
      tickets={tickets.status === "ok" ? tickets.rows : []}
      categories={categories.filter((category) => category.is_active)}
      farmerCode={farmerCode}
    />
  );
}
