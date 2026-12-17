import type { Metadata } from "next";

import {
  AppointmentsView,
  type AppointmentRow,
  type AppointmentVetOption,
} from "@/features/farmer/appointments-view";
import { loadFarmerFarms, loadFarmerPaginated, loadFarmerResource } from "@/features/farmer/feedback-data";
import { requireRole } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = {
  title: "Veterinary appointments · Farmer",
  robots: { index: false, follow: false },
};

export default async function FarmerAppointmentsPage() {
  await requireRole("farmer", "/farmer/appointments");
  const [farms, vets, animals, appointments] = await Promise.all([
    loadFarmerFarms(),
    loadFarmerResource<AppointmentVetOption[]>("/veterinarians", []),
    loadFarmerPaginated<{ animal_code: string; animal_name: string | null }>("/animals?per_page=100"),
    loadFarmerPaginated<AppointmentRow>("/appointments?per_page=50"),
  ]);

  return (
    <AppointmentsView
      veterinarians={Array.isArray(vets) ? vets : []}
      farms={farms}
      animals={animals}
      appointments={appointments}
    />
  );
}
