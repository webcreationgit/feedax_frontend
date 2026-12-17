"use client";

import { ExternalLink, Pencil, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button, buttonStyles } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { useToast } from "@/components/ui/toast";

import { deleteWebsiteCardAction } from "./actions";
import {
  DEFAULT_CARD_IMAGES,
  websiteImageUrl,
  type WebsiteCard,
  type WebsiteCardSection,
} from "./types";

const GROUPS: Array<{ section: WebsiteCardSection; title: string; hint: string }> = [
  {
    section: "features",
    title: "Feature cards",
    hint: "Shown in the grid on the home page. Each card opens its own detail page.",
  },
  {
    section: "steps",
    title: "Registration step cards",
    hint: "Shown as the numbered registration steps on the home page.",
  },
];

function DeleteCardButton({ card }: { card: WebsiteCard }) {
  const router = useRouter();
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  const handleDelete = async () => {
    if (!window.confirm(`Delete the card "${card.title_en}"? This cannot be undone.`)) return;
    setBusy(true);
    try {
      const form = new FormData();
      form.append("card_id", String(card.id));
      await deleteWebsiteCardAction(form);
      toast.success("Card deleted.");
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Button
      type="button"
      variant="dangerSoft"
      size="sm"
      disabled={busy}
      onClick={() => {
        void handleDelete();
      }}
    >
      <Trash2 aria-hidden="true" />
      Delete
    </Button>
  );
}

export function WebsiteCardsView({ cards }: { cards: WebsiteCard[] }) {
  return (
    <div className="space-y-6">
      {GROUPS.map((group) => {
        const rows = cards.filter((card) => card.section === group.section);
        return (
          <Card key={group.section} padded={false} className="overflow-hidden">
            <div className="border-b border-line px-5 py-4">
              <h2 className="text-base font-semibold text-ink">{group.title}</h2>
              <p className="mt-0.5 text-xs text-muted">{group.hint}</p>
            </div>

            {rows.length === 0 ? (
              <EmptyState compact title="No cards in this group yet." />
            ) : (
              <ul className="divide-y divide-line">
                {rows.map((card) => {
                  const preview =
                    websiteImageUrl(card.image_path) ??
                    DEFAULT_CARD_IMAGES[card.slug] ??
                    "/images/hero-pasture.jpg";
                  return (
                    <li
                      key={card.id}
                      className="flex flex-wrap items-center gap-4 px-5 py-4"
                    >
                      <div className="h-16 w-24 shrink-0 overflow-hidden rounded-control border border-line bg-canvas">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={preview}
                          alt={card.image_alt_en ?? card.title_en}
                          className="h-full w-full object-cover"
                        />
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-semibold text-ink">{card.title_en}</p>
                          <Badge tone={card.is_published ? "success" : "neutral"}>
                            {card.is_published ? "Published" : "Draft"}
                          </Badge>
                        </div>
                        <p className="mt-0.5 text-xs text-muted">{card.title_ne}</p>
                        <p className="mt-0.5 font-mono text-[11px] text-muted">
                          {card.section === "features"
                            ? `/features/${card.slug} · order ${card.sort_order}`
                            : `Step card · order ${card.sort_order}`}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {card.section === "features" && (
                          <Link
                            href={`/features/${card.slug}`}
                            target="_blank"
                            className={buttonStyles({ variant: "ghost", size: "sm" })}
                          >
                            <ExternalLink aria-hidden="true" />
                            View
                          </Link>
                        )}
                        <Link
                          href={`/admin/website/cards/${card.id}/edit`}
                          className={buttonStyles({ variant: "secondary", size: "sm" })}
                        >
                          <Pencil aria-hidden="true" />
                          Edit
                        </Link>
                        <DeleteCardButton card={card} />
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        );
      })}

      <div className="flex justify-center">
        <Link
          href="/admin/website/cards/new"
          className={buttonStyles({ variant: "primary", size: "md" })}
        >
          <Plus aria-hidden="true" />
          Add new card
        </Link>
      </div>
    </div>
  );
}
