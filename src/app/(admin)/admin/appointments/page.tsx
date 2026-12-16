import type { Metadata } from "next";

import { loadAdminPage } from "@/features/admin/feedback-data";
import { AdminAppointmentsView, type AdminAppointmentRow } from "@/features/admin/feedback/appointments-view";
import { requirePermission } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = { title: "Appointments · Admin", robots: { index: false, follow: false } };

export default async function AdminAppointmentsPage() {
  await requirePermission("admin", "/admin/appointments", ["appointment.manage", "appointment.view"]);
  const res = await loadAdminPage<AdminAppointmentRow>("/appointments?per_page=50", { rows: [] });
  return <AdminAppointmentsView appointments={res.rows} />;
}
