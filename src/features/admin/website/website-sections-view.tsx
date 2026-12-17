"use client";

import { Save } from "lucide-react";
import { useActionState } from "react";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { RichTextEditor } from "@/components/ui/rich-text-editor";

import { saveWebsiteSectionAction } from "./actions";
import {
  DEFAULT_SECTION_IMAGES,
  type WebsiteContent,
  type WebsiteSection,
  type WebsiteSectionKey,
} from "./types";
import { WebsiteImageUploader } from "./website-image-upload";

const SECTION_META: Record<
  WebsiteSectionKey,
  { title: string; subtitle: string; showCta: boolean; bodyHint: string }
> = {
  hero: {
    title: "Hero section",
    subtitle: "Full-screen banner at the top of the home page.",
    showCta: true,
    bodyHint: "Short description shown under the hero title.",
  },
  features: {
    title: "Features section header",
    subtitle: "Heading and caption shown above the feature cards.",
    showCta: false,
    bodyHint: "Caption shown below the features heading.",
  },
  steps: {
    title: "Registration steps section header",
    subtitle: "Heading and subtitle shown above the step cards.",
    showCta: false,
    bodyHint: "Subtitle shown below the steps heading.",
  },
  cta: {
    title: "Call to action section",
    subtitle: "Green call-to-action band near the bottom of the home page.",
    showCta: true,
    bodyHint: "Support line and description shown in the call-to-action band.",
  },
};

function SectionForm({ section }: { section: WebsiteSection }) {
  const [state, formAction, pending] = useActionState(saveWebsiteSectionAction, null);
  const meta = SECTION_META[section.key];

  return (
    <Card padded={false} className="overflow-hidden">
      <div className="border-b border-line px-5 py-4">
        <h2 className="text-base font-semibold text-ink">{meta.title}</h2>
        <p className="mt-0.5 text-xs text-muted">{meta.subtitle}</p>
      </div>

      <form action={formAction} className="space-y-5 p-5">
        <input type="hidden" name="section_key" value={section.key} />
        <input type="hidden" name="is_enabled__present" value="1" />

        <label className="flex items-center gap-2 text-sm font-medium text-ink">
          <input
            type="checkbox"
            name="is_enabled"
            value="1"
            defaultChecked={section.is_enabled}
            className="size-4 accent-brand-600"
          />
          Show this section on the home page
        </label>

        <div className="grid gap-4 md:grid-cols-2">
          <FormField label="Eyebrow (English)" htmlFor={`${section.key}-eyebrow-en`}>
            <Input
              id={`${section.key}-eyebrow-en`}
              name="eyebrow_en"
              defaultValue={section.eyebrow_en ?? ""}
              maxLength={200}
            />
          </FormField>
          <FormField label="Eyebrow (Nepali)" htmlFor={`${section.key}-eyebrow-ne`}>
            <Input
              id={`${section.key}-eyebrow-ne`}
              name="eyebrow_ne"
              defaultValue={section.eyebrow_ne ?? ""}
              maxLength={200}
            />
          </FormField>
          <FormField label="Title (English)" htmlFor={`${section.key}-title-en`}>
            <Input
              id={`${section.key}-title-en`}
              name="title_en"
              defaultValue={section.title_en ?? ""}
              maxLength={255}
            />
          </FormField>
          <FormField label="Title (Nepali)" htmlFor={`${section.key}-title-ne`}>
            <Input
              id={`${section.key}-title-ne`}
              name="title_ne"
              defaultValue={section.title_ne ?? ""}
              maxLength={255}
            />
          </FormField>
        </div>

        <div className="grid gap-4 xl:grid-cols-2">
          <FormField label="Body (English)" hint={meta.bodyHint}>
            <RichTextEditor
              name="body_en"
              defaultValue={section.body_en}
              ariaLabel={`${meta.title} body English`}
            />
          </FormField>
          <FormField label="Body (Nepali)" hint={meta.bodyHint}>
            <RichTextEditor
              name="body_ne"
              defaultValue={section.body_ne}
              ariaLabel={`${meta.title} body Nepali`}
            />
          </FormField>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <FormField label="Image alt text (English)" htmlFor={`${section.key}-img-alt-en`}>
            <Input
              id={`${section.key}-img-alt-en`}
              name="image_alt_en"
              defaultValue={section.image_alt_en ?? ""}
              maxLength={255}
            />
          </FormField>
          <FormField label="Image alt text (Nepali)" htmlFor={`${section.key}-img-alt-ne`}>
            <Input
              id={`${section.key}-img-alt-ne`}
              name="image_alt_ne"
              defaultValue={section.image_alt_ne ?? ""}
              maxLength={255}
            />
          </FormField>
        </div>

        <FormField label="Section image" hint="Changes apply on the public home page after saving.">
          <WebsiteImageUploader
            key={section.image_path ?? "none"}
            imagePath={section.image_path}
            fallbackSrc={DEFAULT_SECTION_IMAGES[section.key]}
            alt={section.image_alt_en ?? meta.title}
            target={{ section: section.key }}
          />
        </FormField>

        {meta.showCta && (
          <div className="space-y-3 rounded-control border border-line bg-canvas/40 p-4">
            <h3 className="text-sm font-semibold text-ink">Buttons</h3>
            <div className="grid gap-4 md:grid-cols-2">
              <FormField label="Primary button label (English)" htmlFor={`${section.key}-cta1-en`}>
                <Input
                  id={`${section.key}-cta1-en`}
                  name="cta_primary_label_en"
                  defaultValue={section.cta_primary_label_en ?? ""}
                  maxLength={150}
                />
              </FormField>
              <FormField label="Primary button label (Nepali)" htmlFor={`${section.key}-cta1-ne`}>
                <Input
                  id={`${section.key}-cta1-ne`}
                  name="cta_primary_label_ne"
                  defaultValue={section.cta_primary_label_ne ?? ""}
                  maxLength={150}
                />
              </FormField>
              <FormField
                label="Primary button link"
                hint="Use /register, /login or a full https:// address."
                htmlFor={`${section.key}-cta1-url`}
              >
                <Input
                  id={`${section.key}-cta1-url`}
                  name="cta_primary_url"
                  defaultValue={section.cta_primary_url ?? ""}
                  maxLength={255}
                />
              </FormField>
              <div className="hidden md:block" />
              <FormField label="Secondary button label (English)" htmlFor={`${section.key}-cta2-en`}>
                <Input
                  id={`${section.key}-cta2-en`}
                  name="cta_secondary_label_en"
                  defaultValue={section.cta_secondary_label_en ?? ""}
                  maxLength={150}
                />
              </FormField>
              <FormField label="Secondary button label (Nepali)" htmlFor={`${section.key}-cta2-ne`}>
                <Input
                  id={`${section.key}-cta2-ne`}
                  name="cta_secondary_label_ne"
                  defaultValue={section.cta_secondary_label_ne ?? ""}
                  maxLength={150}
                />
              </FormField>
              <FormField label="Secondary button link" htmlFor={`${section.key}-cta2-url`}>
                <Input
                  id={`${section.key}-cta2-url`}
                  name="cta_secondary_url"
                  defaultValue={section.cta_secondary_url ?? ""}
                  maxLength={255}
                />
              </FormField>
            </div>
          </div>
        )}

        {state && (
          <Alert tone={state.success ? "success" : "danger"}>
            {state.message}
          </Alert>
        )}

        <div className="flex justify-end">
          <Button type="submit" loading={pending}>
            <Save aria-hidden="true" />
            Save section
          </Button>
        </div>
      </form>
    </Card>
  );
}

export function WebsiteSectionsView({ content }: { content: WebsiteContent }) {
  const order: WebsiteSectionKey[] = ["hero", "features", "steps", "cta"];
  const sections = order
    .map((key) => content.sections.find((section) => section.key === key))
    .filter((section): section is WebsiteSection => Boolean(section));

  return (
    <div className="space-y-5">
      {sections.map((section) => (
        <SectionForm key={section.key} section={section} />
      ))}
    </div>
  );
}
