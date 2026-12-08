import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { requireRole } from "@/lib/auth/session";

export const instant = false;

export const metadata: Metadata = {
  title: "My Farms · Farmer",
  robots: { index: false, follow: false },
};

export default async function FarmerPage() {
  await requireRole("farmer", "/farmer");
  redirect("/farmer/farms");
}
