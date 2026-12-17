import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { loadPublicWebsiteCard } from "@/features/admin/website/data";
import { CardDetailView } from "@/features/website/card-detail-view";

export const instant = false;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const card = await loadPublicWebsiteCard(slug);

  if (!card) {
    return { title: "Not found · FEEDAX" };
  }

  return {
    title: `${card.title_en} · FEEDAX – MERO KISAN`,
    description: card.excerpt_en ?? card.title_en,
  };
}

export default async function FeatureDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const card = await loadPublicWebsiteCard(slug);

  if (!card) {
    notFound();
  }

  return <CardDetailView card={card} />;
}
