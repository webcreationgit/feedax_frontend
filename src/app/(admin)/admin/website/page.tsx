import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { buttonStyles } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { AdminListUnavailable } from "@/features/admin/admin-ui";
import { loadWebsiteContent } from "@/features/admin/website/data";
import { WebsiteSectionsView } from "@/features/admin/website/website-sections-view";
import { hasAdminPermission } from "@/features/navigation/admin-navigation";
import { requireRole } from "@/lib/auth/session";

export const instant = false;

export const metadata: Metadata = {
  title: "Website home settings · Admin",
  robots: { index: false, follow: false },
};

export default async function AdminWebsitePage() {
  const user = await requireRole("admin", "/admin/website");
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
        title="Home page settings"
        eyebrow="Website Settings"
        description="Edit every section of the public home page: hero banner, feature intro, registration steps and call to action. Upload new images and change text in English and Nepali."
        actions={
          <div className="flex flex-wrap gap-2">
            <Link
              href="/admin/website/cards"
              className={buttonStyles({ variant: "secondary", size: "md" })}
            >
              Manage cards
            </Link>
            <Link
              href="/"
              target="_blank"
              className={buttonStyles({ variant: "outline", size: "md" })}
            >
              View website
            </Link>
          </div>
        }
      />

      <WebsiteSectionsView content={content} />
    </div>
  );
}
