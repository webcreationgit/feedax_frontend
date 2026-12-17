import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { PageHeader } from "@/components/ui/page-header";
import { WebsiteCardForm } from "@/features/admin/website/website-card-form";
import { hasAdminPermission } from "@/features/navigation/admin-navigation";
import { requireRole } from "@/lib/auth/session";

export const instant = false;

export const metadata: Metadata = {
  title: "New home card · Website Settings · Admin",
  robots: { index: false, follow: false },
};

export default async function AdminWebsiteCardNewPage() {
  const user = await requireRole("admin", "/admin/website/cards/new");
  if (!hasAdminPermission(user.roles, user.permissions, "website.manage")) {
    redirect("/forbidden");
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Add new card"
        eyebrow="Website Settings"
        description="Create a new card with rich text content and its own detail page."
        back={{ href: "/admin/website/cards", label: "Back to cards" }}
      />
      <WebsiteCardForm card={null} />
    </div>
  );
}
