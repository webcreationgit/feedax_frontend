"use client";

import { Save } from "lucide-react";
import { useRouter } from "next/navigation";
import { useActionState, useEffect } from "react";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { RichTextEditor } from "@/components/ui/rich-text-editor";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toast";

import { saveWebsiteCardAction } from "./actions";
import { DEFAULT_CARD_IMAGES, type WebsiteCard } from "./types";
import { WebsiteImageUploader } from "./website-image-upload";

export function WebsiteCardForm({ card }: { card: WebsiteCard | null }) {
  const router = useRouter();
  const toast = useToast();
  const [state, formAction, pending] = useActionState(saveWebsiteCardAction, null);

  useEffect(() => {
    if (!state?.success) return;

    toast.success(state.message);

    if (!card && state.data?.id) {
      router.replace(`/admin/website/cards/${state.data.id}/edit`);
      router.refresh();
      return;
    }

    router.refresh();
  }, [state, card, router, toast]);

  return (
    <div className="space-y-5">
      {card && (
        <Card padded={false} className="overflow-hidden">
          <div className="border-b border-line px-5 py-4">
            <h2 className="text-base font-semibold text-ink">Card image</h2>
            <p className="mt-0.5 text-xs text-muted">
              Shown on the home page card and at the top of the detail page.
            </p>
          </div>
          <div className="p-5">
            <WebsiteImageUploader
              key={card.image_path ?? "none"}
              imagePath={card.image_path}
              fallbackSrc={DEFAULT_CARD_IMAGES[card.slug]}
              alt={card.image_alt_en ?? card.title_en}
              target={{ card: card.id }}
            />
          </div>
        </Card>
      )}

      <Card padded={false} className="overflow-hidden">
        <div className="border-b border-line px-5 py-4">
          <h2 className="text-base font-semibold text-ink">
            {card ? "Edit card content" : "New card content"}
          </h2>
          <p className="mt-0.5 text-xs text-muted">
            Fill in English and Nepali text. The detail page uses the rich text body.
          </p>
        </div>

        <form action={formAction} className="space-y-5 p-5">
          {card && <input type="hidden" name="card_id" value={card.id} />}
          <input type="hidden" name="is_published__present" value="1" />

          <div className="grid gap-4 md:grid-cols-3">
            <FormField label="Card group" htmlFor="card-section">
              <Select
                id="card-section"
                name="section"
                defaultValue={card?.section ?? "features"}
              >
                <option value="features">Feature cards</option>
                <option value="steps">Registration steps</option>
              </Select>
            </FormField>
            <FormField
              label="Slug"
              hint="Detail page URL for feature cards: /features/your-slug"
              required
              htmlFor="card-slug"
            >
              <Input
                id="card-slug"
                name="slug"
                required
                pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
                defaultValue={card?.slug ?? ""}
                placeholder="manage-your-farms"
                maxLength={120}
              />
            </FormField>
            <FormField label="Sort order" htmlFor="card-sort">
              <Input
                id="card-sort"
                name="sort_order"
                type="number"
                min={0}
                max={9999}
                defaultValue={card?.sort_order ?? 0}
              />
            </FormField>
          </div>

          <label className="flex items-center gap-2 text-sm font-medium text-ink">
            <input
              type="checkbox"
              name="is_published"
              value="1"
              defaultChecked={card?.is_published ?? true}
              className="size-4 accent-brand-600"
            />
            Published on the public website
          </label>

          <div className="grid gap-4 md:grid-cols-2">
            <FormField label="Title (English)" required htmlFor="card-title-en">
              <Input
                id="card-title-en"
                name="title_en"
                required
                defaultValue={card?.title_en ?? ""}
                maxLength={255}
              />
            </FormField>
            <FormField label="Title (Nepali)" required htmlFor="card-title-ne">
              <Input
                id="card-title-ne"
                name="title_ne"
                required
                defaultValue={card?.title_ne ?? ""}
                maxLength={255}
              />
            </FormField>
            <FormField label="Short excerpt (English)" htmlFor="card-excerpt-en">
              <Textarea
                id="card-excerpt-en"
                name="excerpt_en"
                rows={3}
                defaultValue={card?.excerpt_en ?? ""}
                maxLength={1000}
              />
            </FormField>
            <FormField label="Short excerpt (Nepali)" htmlFor="card-excerpt-ne">
              <Textarea
                id="card-excerpt-ne"
                name="excerpt_ne"
                rows={3}
                defaultValue={card?.excerpt_ne ?? ""}
                maxLength={1000}
              />
            </FormField>
            <FormField label="Badge (English)" hint="Optional label shown above the title." htmlFor="card-badge-en">
              <Input
                id="card-badge-en"
                name="badge_en"
                defaultValue={card?.badge_en ?? ""}
                maxLength={100}
              />
            </FormField>
            <FormField label="Badge (Nepali)" htmlFor="card-badge-ne">
              <Input
                id="card-badge-ne"
                name="badge_ne"
                defaultValue={card?.badge_ne ?? ""}
                maxLength={100}
              />
            </FormField>
            <FormField label="Image alt text (English)" htmlFor="card-alt-en">
              <Input
                id="card-alt-en"
                name="image_alt_en"
                defaultValue={card?.image_alt_en ?? ""}
                maxLength={255}
              />
            </FormField>
            <FormField label="Image alt text (Nepali)" htmlFor="card-alt-ne">
              <Input
                id="card-alt-ne"
                name="image_alt_ne"
                defaultValue={card?.image_alt_ne ?? ""}
                maxLength={255}
              />
            </FormField>
          </div>

          <div className="grid gap-4 xl:grid-cols-2">
            <FormField
              label="Detail page body (English)"
              hint="Rich text with headings, lists, links, images and tables."
            >
              <RichTextEditor
                name="body_en"
                defaultValue={card?.body_en}
                ariaLabel="Card body English"
              />
            </FormField>
            <FormField
              label="Detail page body (Nepali)"
              hint="Rich text with headings, lists, links, images and tables."
            >
              <RichTextEditor
                name="body_ne"
                defaultValue={card?.body_ne}
                ariaLabel="Card body Nepali"
              />
            </FormField>
          </div>

          {state && !state.success && (
            <Alert tone="danger">{state.message}</Alert>
          )}

          <div className="flex justify-end gap-2">
            <Button type="submit" loading={pending}>
              <Save aria-hidden="true" />
              {card ? "Save card" : "Create card"}
            </Button>
          </div>
        </form>
      </Card>

      {!card && (
        <p className="text-xs text-muted">
          After creating the card you can upload its image on the edit page.
        </p>
      )}
    </div>
  );
}
