"use client";

import { ArrowLeft, ArrowRight, CheckCircle2 } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { buttonStyles } from "@/components/ui/button";
import { useTranslation } from "@/hooks/use-translation";
import type { Locale } from "@/lib/i18n/config";
import {
  DEFAULT_CARD_IMAGES,
  websiteImageUrl,
  type WebsiteCard,
} from "@/features/admin/website/types";

function pick(
  locale: Locale,
  en: string | null | undefined,
  ne: string | null | undefined,
): string {
  const value = locale === "en" ? en || ne : ne || en;

  return (value ?? "").trim();
}

export function CardDetailView({ card }: { card: WebsiteCard }) {
  const { locale, t } = useTranslation();

  const title = pick(locale, card.title_en, card.title_ne);
  const excerpt = pick(locale, card.excerpt_en, card.excerpt_ne);
  const body = pick(locale, card.body_en, card.body_ne);
  const badge = pick(locale, card.badge_en, card.badge_ne);
  const imageAlt = pick(locale, card.image_alt_en, card.image_alt_ne) || title;
  const image =
    websiteImageUrl(card.image_path) ??
    DEFAULT_CARD_IMAGES[card.slug] ??
    "/images/hero-pasture.jpg";

  return (
    <div className="min-h-screen bg-[#f4f7fb]">
      <header className="relative overflow-hidden bg-gradient-to-br from-[#224D89] via-[#1c4074] to-[#153159] pb-28 text-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 size-80 rounded-full bg-[#38A810]/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-32 -left-20 size-80 rounded-full bg-white/10 blur-3xl"
        />

        <div className="relative mx-auto w-full max-w-5xl px-4 pt-6 sm:px-6 lg:px-8">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-white/90 transition-colors hover:bg-white/20"
          >
            <ArrowLeft aria-hidden="true" className="size-3.5" />
            {t("public.card.back")}
          </Link>

          <div className="mx-auto mt-8 max-w-3xl text-center">
            {badge && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#38A810] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white shadow-sm">
                <CheckCircle2 aria-hidden="true" className="size-3.5" />
                {badge}
              </span>
            )}
            <h1 className="mt-4 text-3xl font-extrabold leading-tight tracking-tight sm:text-5xl">
              {title}
            </h1>
            {excerpt && (
              <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-white/80 sm:text-base">
                {excerpt}
              </p>
            )}
          </div>
        </div>
      </header>

      <main className="relative mx-auto -mt-20 w-full max-w-4xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="overflow-hidden rounded-2xl border-4 border-white bg-canvas shadow-elevated">
          <div className="relative aspect-[16/9] w-full">
            <Image
              src={image}
              alt={imageAlt}
              fill
              priority
              sizes="(max-width: 1024px) 92vw, 896px"
              className="object-cover"
            />
          </div>
        </div>

        <article className="mt-6 rounded-2xl border border-line bg-white p-6 shadow-card sm:p-10">
          <div className="mb-5 flex items-center gap-3">
            <span aria-hidden="true" className="h-6 w-1 rounded-full bg-[#38A810]" />
            <p className="text-xs font-bold uppercase tracking-widest text-[#224D89]">
              {t("public.card.about")}
            </p>
          </div>

          {body ? (
            <div
              className="website-rich-text"
              dangerouslySetInnerHTML={{ __html: body }}
            />
          ) : (
            <p className="text-sm text-muted">{t("public.card.notFound")}</p>
          )}
        </article>

        <div className="relative mt-8 overflow-hidden rounded-2xl bg-gradient-to-r from-[#224D89] to-[#153159] px-6 py-8 text-center shadow-card sm:px-10 sm:py-10">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-16 -right-10 size-52 rounded-full bg-[#38A810]/25 blur-3xl"
          />
          <div className="relative mx-auto max-w-xl">
            <h2 className="text-xl font-extrabold text-white sm:text-2xl">
              {t("public.cta.title")}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-white/75">
              {t("public.cta.subtitle")}
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link
                href="/register"
                className={buttonStyles({
                  size: "lg",
                  className:
                    "bg-[#38A810] font-bold text-white shadow-sm hover:bg-[#409331]",
                })}
              >
                {t("public.registerCta")}
                <ArrowRight aria-hidden="true" className="size-4" />
              </Link>
              <Link
                href="/login"
                className="inline-flex min-h-11 items-center justify-center rounded-control border border-white/40 bg-white/10 px-6 py-2 text-sm font-semibold text-white transition-colors hover:bg-white/20"
              >
                {t("public.loginCta")}
              </Link>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
