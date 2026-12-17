import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { PageHeader } from "@/components/ui/page-header";
import { AdminListUnavailable } from "@/features/admin/admin-ui";
import { loadWebsiteContent } from "@/features/admin/website/data";
import { WebsiteCardForm } from "@/features/admin/website/website-card-form";
import { hasAdminPermission } from "@/features/navigation/admin-navigation";
import { requireRole } from "@/lib/auth/session";

export const instant = false;

export const metadata: Metadata = {
  title: "Edit home card · Website Settings · Admin",
  robots: { index: false, follow: false },
};

export default async function AdminWebsiteCardEditPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await requireRole("admin", `/admin/website/cards/${id}/edit`);
  if (!hasAdminPermission(user.roles, user.permissions, "website.manage")) {
    redirect("/forbidden");
  }

  const content = await loadWebsiteContent();
  if (!content) {
    return <AdminListUnavailable status="unavailable" />;
  }

  const cardId = Number.parseInt(id, 10);
  const card = content.cards.find((item) => item.id === cardId);
  if (!card) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Edit card"
        eyebrow="Website Settings"
        description="Change the card text, image, rich text detail page, publish state and order."
        back={{ href: "/admin/website/cards", label: "Back to cards" }}
        actions={
          <a
            href={`/features/${card.slug}`}
            target="_blank"
            rel="noreferrer"
            className="text-sm font-semibold text-brand-700 hover:underline"
          >
            Open public page
          </a>
        }
      />
      <WebsiteCardForm card={card} />
    </div>
  );
}
