export type WebsiteSectionKey = "hero" | "features" | "steps" | "cta";

export type WebsiteCardSection = "features" | "steps";

export interface WebsiteSection {
  id: number;
  key: WebsiteSectionKey;
  eyebrow_en: string | null;
  eyebrow_ne: string | null;
  title_en: string | null;
  title_ne: string | null;
  body_en: string | null;
  body_ne: string | null;
  image_path: string | null;
  image_alt_en: string | null;
  image_alt_ne: string | null;
  cta_primary_label_en: string | null;
  cta_primary_label_ne: string | null;
  cta_primary_url: string | null;
  cta_secondary_label_en: string | null;
  cta_secondary_label_ne: string | null;
  cta_secondary_url: string | null;
  is_enabled: boolean;
  sort_order: number;
}

export interface WebsiteCard {
  id: number;
  section: WebsiteCardSection;
  slug: string;
  title_en: string;
  title_ne: string;
  excerpt_en: string | null;
  excerpt_ne: string | null;
  body_en: string | null;
  body_ne: string | null;
  image_path: string | null;
  image_alt_en: string | null;
  image_alt_ne: string | null;
  badge_en: string | null;
  badge_ne: string | null;
  is_published: boolean;
  sort_order: number;
}

export interface WebsiteContent {
  sections: WebsiteSection[];
  cards: WebsiteCard[];
}

export interface PublicWebsiteHome {
  sections: Partial<Record<WebsiteSectionKey, WebsiteSection>>;
  cards: {
    features: WebsiteCard[];
    steps: WebsiteCard[];
  };
}

export function websiteImageUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  return `/api/website-media/${path.split("/").map(encodeURIComponent).join("/")}`;
}

export const DEFAULT_SECTION_IMAGES: Record<WebsiteSectionKey, string> = {
  hero: "/images/hero-pasture.jpg",
  features: "/images/feature-farms.jpg",
  steps: "/images/feature-milk.jpg",
  cta: "/images/feature-animals.jpg",
};

export const DEFAULT_CARD_IMAGES: Record<string, string> = {
  "manage-your-farms": "/images/feature-farms.jpg",
  "track-your-animals": "/images/feature-animals.jpg",
  "record-milk-production": "/images/feature-milk.jpg",
  "track-animal-feed": "/images/feature-feed.jpg",
  "manage-animal-health": "/images/feature-health.jpg",
  "csr-activities": "/images/hero-pasture.jpg",
};
