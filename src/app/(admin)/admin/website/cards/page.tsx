import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { buttonStyles } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { AdminListUnavailable } from "@/features/admin/admin-ui";
import { loadWebsiteContent } from "@/features/admin/website/data";
import { WebsiteCardsView } from "@/features/admin/website/website-cards-view";
import { hasAdminPermission } from "@/features/navigation/admin-navigation";
import { requireRole } from "@/lib/auth/session";

export const instant = false;

export const metadata: Metadata = {
  title: "Home cards · Website Settings · Admin",
  robots: { index: false, follow: false },
};

export default async function AdminWebsiteCardsPage() {
  const user = await requireRole("admin", "/admin/website/cards");
  if (!hasAdminPermission(user.roles, user.permissions, "website.manage")) {
    redirect("/forbidden");
  }

  const content = await loadWebsiteContent();
  if (!content) {
    return <AdminListUnavailable status="unavailable" />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Home cards"
        eyebrow="Website Settings"
        description="Cards shown on the home page. Each card has its own public detail page with a rich text editor, images and tables."
        actions={
          <div className="flex flex-wrap gap-2">
            <Link
              href="/admin/website"
              className={buttonStyles({ variant: "secondary", size: "md" })}
            >
              Home page settings
            </Link>
            <Link
              href="/admin/website/cards/new"
              className={buttonStyles({ variant: "primary", size: "md" })}
            >
              Add new card
            </Link>
          </div>
        }
      />

      <WebsiteCardsView cards={content.cards} />
    </div>
  );
}
