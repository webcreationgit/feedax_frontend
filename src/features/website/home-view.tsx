"use client";

import Image from "next/image";
import Link from "next/link";

import { buttonStyles } from "@/components/ui/button";
import { useTranslation } from "@/hooks/use-translation";
import type { Locale } from "@/lib/i18n/config";
import {
  DEFAULT_CARD_IMAGES,
  DEFAULT_SECTION_IMAGES,
  websiteImageUrl,
  type PublicWebsiteHome,
  type WebsiteCard,
  type WebsiteSection,
  type WebsiteSectionKey,
} from "@/features/admin/website/types";

function pick(
  locale: Locale,
  en: string | null | undefined,
  ne: string | null | undefined,
): string {
  const value = locale === "en" ? en || ne : ne || en;

  return (value ?? "").trim();
}

function cardImage(card: WebsiteCard, fallback = "/images/hero-pasture.jpg"): string {
  return websiteImageUrl(card.image_path) ?? DEFAULT_CARD_IMAGES[card.slug] ?? fallback;
}

interface ResolvedSection {
  title: string;
  body: string;
  eyebrow: string;
  image: string;
  imageAlt: string;
  ctaPrimaryLabel: string;
  ctaPrimaryUrl: string;
  ctaSecondaryLabel: string;
  ctaSecondaryUrl: string;
}

function resolveSection(
  locale: Locale,
  section: WebsiteSection | undefined,
  key: WebsiteSectionKey,
  fallback: { title: string; body: string; eyebrow?: string; imageAlt: string },
): ResolvedSection {
  const image =
    websiteImageUrl(section?.image_path) ?? DEFAULT_SECTION_IMAGES[key];

  return {
    title: pick(locale, section?.title_en, section?.title_ne) || fallback.title,
    body: pick(locale, section?.body_en, section?.body_ne) || fallback.body,
    eyebrow: pick(locale, section?.eyebrow_en, section?.eyebrow_ne) || fallback.eyebrow || "",
    image,
    imageAlt:
      pick(locale, section?.image_alt_en, section?.image_alt_ne) || fallback.imageAlt,
    ctaPrimaryLabel: pick(locale, section?.cta_primary_label_en, section?.cta_primary_label_ne),
    ctaPrimaryUrl: (section?.cta_primary_url ?? "").trim(),
    ctaSecondaryLabel: pick(locale, section?.cta_secondary_label_en, section?.cta_secondary_label_ne),
    ctaSecondaryUrl: (section?.cta_secondary_url ?? "").trim(),
  };
}

function fallbackCards(
  locale: Locale,
  t: (key: Parameters<ReturnType<typeof useTranslation>["t"]>[0]) => string,
  items: Array<{ slug: string; key: Parameters<ReturnType<typeof useTranslation>["t"]>[0] }>,
): WebsiteCard[] {
  return items.map(({ slug, key }, index) => ({
    id: -(index + 1),
    section: "features",
    slug,
    title_en: t(key),
    title_ne: t(key),
    excerpt_en: null,
    excerpt_ne: null,
    body_en: null,
    body_ne: null,
    image_path: null,
    image_alt_en: t(key),
    image_alt_ne: t(key),
    badge_en: null,
    badge_ne: null,
    is_published: true,
    sort_order: index + 1,
  }));
}

export function HomeView({ content }: { content: PublicWebsiteHome | null }) {
  const { locale, t } = useTranslation();
  const sections = content?.sections ?? {};

  const hero = resolveSection(locale, sections.hero, "hero", {
    title: t("public.hero.title"),
    body: `<p>${t("public.hero.description")}</p>`,
    imageAlt: t("public.hero.alt"),
  });
  const features = resolveSection(locale, sections.features, "features", {
    title: t("public.benefits.title"),
    body: `<p>${t("public.photo.caption")}</p>`,
    imageAlt: t("public.benefits.title"),
  });
  const steps = resolveSection(locale, sections.steps, "steps", {
    title: t("public.steps.title"),
    body: "",
    imageAlt: t("public.steps.title"),
  });
  const cta = resolveSection(locale, sections.cta, "cta", {
    title: t("public.cta.title"),
    body: `<p>${t("public.cta.subtitle")}</p>`,
    imageAlt: t("public.benefits.animals"),
  });

  const featureCards =
    content?.cards.features && content.cards.features.length > 0
      ? content.cards.features
      : fallbackCards(locale, t, [
          { slug: "manage-your-farms", key: "public.benefits.farms" },
          { slug: "track-your-animals", key: "public.benefits.animals" },
          { slug: "record-milk-production", key: "public.benefits.milk" },
          { slug: "track-animal-feed", key: "public.benefits.feed" },
          { slug: "manage-animal-health", key: "public.benefits.health" },
          { slug: "csr-activities", key: "public.benefits.csr" },
        ]);

  const stepCards =
    content?.cards.steps && content.cards.steps.length > 0
      ? content.cards.steps
      : fallbackCards(locale, t, [
          { slug: "enter-your-details", key: "public.steps.one" },
          { slug: "verify-your-mobile-number", key: "public.steps.two" },
          { slug: "wait-for-feedax-approval", key: "public.steps.three" },
        ]);

  const ctaPrimaryLabel = cta.ctaPrimaryLabel || t("public.registerCta");
  const ctaPrimaryUrl = cta.ctaPrimaryUrl || "/register";
  const ctaSecondaryLabel = cta.ctaSecondaryLabel || t("public.loginCta");
  const ctaSecondaryUrl = cta.ctaSecondaryUrl || "/login";

  const heroButtons = cta.ctaPrimaryLabel && hero.ctaPrimaryUrl
    ? {
        primaryLabel: hero.ctaPrimaryLabel,
        primaryUrl: hero.ctaPrimaryUrl,
        secondaryLabel: hero.ctaSecondaryLabel,
        secondaryUrl: hero.ctaSecondaryUrl,
      }
    : null;

  return (
    <div className="bg-white">
      <section className="relative h-[calc(100dvh-6.5rem)] min-h-[540px] w-full overflow-hidden">
        <Image
          src={hero.image}
          alt={hero.imageAlt}
          fill
          priority
          sizes="100vw"
          className="hero-pan object-cover object-center"
        />

        <div className="relative z-10 mx-auto flex h-full w-full max-w-6xl items-center justify-center px-4 pb-28 text-center sm:px-6 lg:px-8 lg:pb-36">
          <div className="mx-auto max-w-2xl">
            {hero.eyebrow && (
              <p className="fade-up text-xs font-bold uppercase tracking-widest text-white [text-shadow:0_2px_12px_rgba(0,0,0,0.8)]">
                {hero.eyebrow}
              </p>
            )}
            {hero.title && (
              <h1 className="fade-up-1 mt-2 text-3xl font-extrabold leading-[1.12] tracking-tight text-white [text-shadow:0_2px_20px_rgba(0,0,0,0.75),0_1px_5px_rgba(0,0,0,0.9)] sm:text-5xl">
                {hero.title}
              </h1>
            )}
            {hero.body && (
              <div
                className="website-rich-text website-rich-text-invert fade-up-2 mx-auto mt-3 max-w-lg text-base font-medium leading-relaxed [text-shadow:0_2px_14px_rgba(0,0,0,0.8),0_1px_4px_rgba(0,0,0,0.95)] sm:text-lg"
                dangerouslySetInnerHTML={{ __html: hero.body }}
              />
            )}
            {heroButtons && (
              <div className="fade-up-3 mt-6 flex flex-wrap justify-center gap-3">
                <Link
                  href={heroButtons.primaryUrl}
                  className={buttonStyles({
                    variant: "secondary",
                    size: "lg",
                    className: "font-bold shadow-sm",
                  })}
                >
                  {heroButtons.primaryLabel}
                </Link>
                {heroButtons.secondaryLabel && heroButtons.secondaryUrl && (
                  <Link
                    href={heroButtons.secondaryUrl}
                    className="inline-flex min-h-11 items-center justify-center rounded-control border border-white/60 bg-white/10 px-6 py-2 text-sm font-semibold text-white transition-colors hover:bg-white/20"
                  >
                    {heroButtons.secondaryLabel}
                  </Link>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      <section
        id="features"
        className="mx-auto w-full max-w-6xl scroll-mt-36 px-4 py-14 sm:px-6 lg:px-8"
        aria-labelledby="benefits-title"
      >
        <div className="fade-up text-center">
          <h2 id="benefits-title" className="text-2xl font-extrabold text-[#224D89] sm:text-3xl">
            {features.title}
          </h2>
          {features.body && (
            <div
              className="website-rich-text mx-auto mt-2 max-w-2xl text-sm"
              dangerouslySetInnerHTML={{ __html: features.body }}
            />
          )}
          <div className="mx-auto mt-3 h-1 w-16 rounded-full bg-[#38A810]" />
        </div>

        <ul className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {featureCards.map((card, index) => {
            const title = pick(locale, card.title_en, card.title_ne);
            const excerpt = pick(locale, card.excerpt_en, card.excerpt_ne);
            const alt = pick(locale, card.image_alt_en, card.image_alt_ne) || title;

            return (
              <li
                key={card.id}
                style={{ animationDelay: `${index * 80}ms` }}
                className="fade-up group overflow-hidden rounded-xl border border-line bg-white shadow-card transition-all duration-300 hover:-translate-y-1.5 hover:border-[#38A810] hover:shadow-elevated"
              >
                <Link href={`/features/${card.slug}`} className="block">
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-canvas">
                    <Image
                      src={cardImage(card)}
                      alt={alt}
                      width={640}
                      height={480}
                      sizes="(max-width: 640px) 92vw, (max-width: 1024px) 46vw, 360px"
                      className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-108"
                    />
                    <span className="absolute top-3 left-3 grid size-8 place-items-center rounded-full bg-[#38A810] font-mono text-xs font-bold text-white shadow-sm">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                  </div>
                  <div className="p-5 text-center">
                    <p className="text-base font-bold leading-snug text-[#224D89] transition-colors group-hover:text-[#38A810]">
                      {title}
                    </p>
                    {excerpt && (
                      <p className="mt-1.5 text-xs leading-relaxed text-[#555555]">{excerpt}</p>
                    )}
                    <span className="mt-2 inline-block text-[11px] font-semibold text-[#38A810]">
                      {t("public.card.learnMore")} →
                    </span>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <section
        id="steps"
        className="relative scroll-mt-36 bg-[#224D89] text-white"
        aria-labelledby="steps-title"
      >
        <div aria-hidden="true" className="overflow-hidden leading-none text-white">
          <svg viewBox="0 0 1440 48" preserveAspectRatio="none" className="block h-8 w-full fill-white sm:h-11">
            <path d="M0,0 L1440,0 L1440,12 C1120,46 820,6 520,26 C260,44 100,24 0,32 Z" />
          </svg>
        </div>

        <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="fade-up text-center">
            <h2 id="steps-title" className="text-2xl font-extrabold text-white sm:text-3xl">
              {steps.title}
            </h2>
            {steps.body && (
              <div
                className="website-rich-text website-rich-text-invert mx-auto mt-2 max-w-2xl text-sm"
                dangerouslySetInnerHTML={{ __html: steps.body }}
              />
            )}
            <div className="mx-auto mt-3 h-1 w-16 rounded-full bg-[#38A810]" />
          </div>

          <ol className="mt-8 grid gap-5 sm:grid-cols-3">
            {stepCards.map((card, index) => {
              const title = pick(locale, card.title_en, card.title_ne);
              const excerpt = pick(locale, card.excerpt_en, card.excerpt_ne);

              return (
                <li key={card.id} style={{ animationDelay: `${index * 90}ms` }} className="fade-up">
                  <div className="flex h-full items-start gap-4 rounded-xl bg-white p-5 text-[#224D89] shadow-md">
                    <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#38A810] text-sm font-bold text-white shadow-xs">
                      {index + 1}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-bold text-[#224D89]">{title}</span>
                      {excerpt && (
                        <span className="mt-1 block text-xs leading-relaxed text-[#555555]">
                          {excerpt}
                        </span>
                      )}
                    </span>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>

        <div aria-hidden="true" className="overflow-hidden leading-none">
          <svg viewBox="0 0 1440 48" preserveAspectRatio="none" className="block h-8 w-full fill-white sm:h-11">
            <path d="M0,36 C280,4 580,44 920,18 C1160,2 1320,20 1440,28 L1440,48 L0,48 Z" />
          </svg>
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="fade-up-1 grid overflow-hidden rounded-2xl shadow-elevated lg:grid-cols-2">
          <div className="flex flex-col justify-center bg-[#38A810] p-8 text-white sm:p-10">
            <h3 className="text-2xl font-extrabold tracking-tight text-white">{cta.title}</h3>
            {cta.body && (
              <div
                className="website-rich-text website-rich-text-invert mt-2 text-sm leading-relaxed"
                dangerouslySetInnerHTML={{ __html: cta.body }}
              />
            )}
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href={ctaPrimaryUrl}
                className={buttonStyles({
                  variant: "secondary",
                  size: "lg",
                  className: "font-bold shadow-sm transition-transform duration-200 hover:-translate-y-0.5",
                })}
              >
                {ctaPrimaryLabel}
              </Link>
              {ctaSecondaryLabel && ctaSecondaryUrl && (
                <Link
                  href={ctaSecondaryUrl}
                  className="inline-flex min-h-11 items-center justify-center rounded-control border border-white/60 bg-white/10 px-6 py-2 text-sm font-semibold text-white transition-all duration-200 hover:-translate-y-0.5 hover:bg-white/20"
                >
                  {ctaSecondaryLabel}
                </Link>
              )}
            </div>
          </div>

          <div className="relative flex min-h-[220px] flex-col justify-end overflow-hidden bg-[#224D89] p-8 text-white sm:p-10">
            <Image
              src={cta.image}
              alt={cta.imageAlt}
              fill
              sizes="(max-width: 1024px) 92vw, 560px"
              className="object-cover opacity-35"
            />
            <div className="relative z-10">
              <p className="text-xs font-bold uppercase tracking-widest text-[#a6f4c5]">
                {cta.eyebrow || t("app.name")}
              </p>
              <p className="mt-2 text-lg font-bold text-white">{t("public.support.text")}</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
