import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { loadAdminStaff } from "@/features/admin/data";
import {
  loadSupportTicketDetail,
  loadSupportTicketMessages,
} from "@/features/admin/support/data";
import { TicketDetailView } from "@/features/admin/support/ticket-detail-view";
import { hasAdminPermission } from "@/features/navigation/admin-navigation";
import { requireRole } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = {
  title: "Ticket Details · Admin",
  robots: { index: false, follow: false },
};

export default async function AdminSupportTicketDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await requireRole("admin", `/admin/support/${id}`);
  if (!hasAdminPermission(user.roles, user.permissions, "support.view")) {
    redirect("/forbidden");
  }

  const [ticket, messages, staffResult] = await Promise.all([
    loadSupportTicketDetail(id),
    loadSupportTicketMessages(id),
    loadAdminStaff({ q: "", employmentStatus: "active", page: 1 }),
  ]);

  if (!ticket) notFound();

  return (
    <TicketDetailView
      ticket={ticket}
      messages={messages}
      staffOptions={staffResult.status === "ok" ? staffResult.rows : []}
    />
  );
}
