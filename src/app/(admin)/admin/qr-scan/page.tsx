import type { Metadata } from "next";

import { AnimalScanView } from "@/features/admin/animals/animal-scan-view";
import { requireRole } from "@/lib/auth/session";

export const instant = false;

export const metadata: Metadata = {
  title: "Scan QR Tag · Admin",
  robots: { index: false, follow: false },
};

export default async function AdminQrScanPage() {
  await requireRole("admin", "/admin/qr-scan");

  return <AnimalScanView animalBasePath="/admin/animals" />;
}
