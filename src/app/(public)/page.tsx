"use client";

import Image from "next/image";
import Link from "next/link";

import { buttonStyles } from "@/components/ui/button";
import { useTranslation } from "@/hooks/use-translation";
import type { TranslationKey } from "@/lib/i18n";

const benefits = [
  { key: "public.benefits.farms", image: "/images/feature-farms.jpg" },
  { key: "public.benefits.animals", image: "/images/feature-animals.jpg" },
  { key: "public.benefits.milk", image: "/images/feature-milk.jpg" },
  { key: "public.benefits.feed", image: "/images/feature-feed.jpg" },
  { key: "public.benefits.health", image: "/images/feature-health.jpg" },
] as const satisfies ReadonlyArray<{ key: TranslationKey; image: string }>;

const steps = [
  "public.steps.one",
  "public.steps.two",
  "public.steps.three",
] as const satisfies ReadonlyArray<TranslationKey>;

export default function PublicHomePage() {
  const { t } = useTranslation();

  return (
    <div className="bg-white">
      {/* Full-Screen Clean Hero Section matching reference (no buttons/overlay inside banner) */}
      <section className="relative h-[calc(100dvh-6.5rem)] min-h-[540px] w-full overflow-hidden">
        <Image
          src="/images/hero-pasture.jpg"
          alt={t("public.hero.alt")}
          fill
          priority
          sizes="100vw"
          className="hero-pan object-cover object-center"
        />

        <div className="relative z-10 mx-auto flex h-full w-full max-w-6xl items-center justify-center px-4 pb-28 text-center sm:px-6 lg:px-8 lg:pb-36">
          <div className="mx-auto max-w-2xl">
            <h1 className="fade-up-1 text-3xl font-extrabold leading-[1.12] tracking-tight text-white [text-shadow:0_2px_20px_rgba(0,0,0,0.75),0_1px_5px_rgba(0,0,0,0.9)] sm:text-5xl">
              {t("public.hero.title")}
            </h1>
            <p className="fade-up-2 mx-auto mt-3 max-w-lg text-base font-medium leading-relaxed text-white [text-shadow:0_2px_14px_rgba(0,0,0,0.8),0_1px_4px_rgba(0,0,0,0.95)] sm:text-lg">
              {t("public.hero.description")}
            </p>
          </div>
        </div>
      </section>

      {/* Photo-led Feature Cards on crisp light background */}
      <section
        id="features"
        className="mx-auto w-full max-w-6xl scroll-mt-36 px-4 py-14 sm:px-6 lg:px-8"
        aria-labelledby="benefits-title"
      >
        <div className="fade-up text-center">
          <h2 id="benefits-title" className="text-2xl font-extrabold text-[#224D89] sm:text-3xl">
            {t("public.benefits.title")}
          </h2>
          <p className="mx-auto mt-2 max-w-2xl text-sm text-[#555555]">
            {t("public.photo.caption")}
          </p>
          <div className="mx-auto mt-3 h-1 w-16 rounded-full bg-[#38A810]" />
        </div>

        <ul className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-5">
          {benefits.map(({ key, image }, index) => (
            <li
              key={key}
              style={{ animationDelay: `${index * 80}ms` }}
              className="fade-up group overflow-hidden rounded-xl border border-line bg-white shadow-card transition-all duration-300 hover:-translate-y-1.5 hover:border-[#38A810] hover:shadow-elevated"
            >
              <div className="relative aspect-[4/3] w-full overflow-hidden bg-canvas">
                <Image
                  src={image}
                  alt={t(key)}
                  width={640}
                  height={480}
                  sizes="(max-width: 640px) 92vw, (max-width: 1024px) 45vw, 220px"
                  className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-108"
                />
                <span className="absolute top-2.5 left-2.5 grid size-7 place-items-center rounded-full bg-[#38A810] font-mono text-[11px] font-bold text-white shadow-sm">
                  0{index + 1}
                </span>
              </div>
              <div className="p-4 text-center">
                <p className="text-sm font-bold leading-snug text-[#224D89] transition-colors group-hover:text-[#38A810]">
                  {t(key)}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* Signature Feedax #224D89 Wave Band for Registration Steps */}
      <section
        id="steps"
        className="relative scroll-mt-36 bg-[#224D89] text-white"
        aria-labelledby="steps-title"
      >
        <div aria-hidden="true" className="overflow-hidden leading-none text-white">
          <svg
            viewBox="0 0 1440 48"
            preserveAspectRatio="none"
            className="block h-8 w-full fill-white sm:h-11"
          >
            <path d="M0,0 L1440,0 L1440,12 C1120,46 820,6 520,26 C260,44 100,24 0,32 Z" />
          </svg>
        </div>

        <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="fade-up text-center">
            <h2 id="steps-title" className="text-2xl font-extrabold text-white sm:text-3xl">
              {t("public.steps.title")}
            </h2>
            <div className="mx-auto mt-3 h-1 w-16 rounded-full bg-[#38A810]" />
          </div>

          <ol className="mt-8 grid gap-5 sm:grid-cols-3">
            {steps.map((key, index) => (
              <li
                key={key}
                style={{ animationDelay: `${index * 90}ms` }}
                className="fade-up flex items-center gap-4 rounded-xl bg-white p-5 text-[#224D89] shadow-md transition-transform duration-200 hover:-translate-y-1"
              >
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#38A810] text-sm font-bold text-white shadow-xs">
                  {index + 1}
                </span>
                <span className="text-sm font-bold text-[#224D89]">{t(key)}</span>
              </li>
            ))}
          </ol>
        </div>

        <div aria-hidden="true" className="overflow-hidden leading-none">
          <svg
            viewBox="0 0 1440 48"
            preserveAspectRatio="none"
            className="block h-8 w-full fill-white sm:h-11"
          >
            <path d="M0,36 C280,4 580,44 920,18 C1160,2 1320,20 1440,28 L1440,48 L0,48 Z" />
          </svg>
        </div>
      </section>

      {/* Split Green & Navy CTA Section matching Feedax's bottom sponsorship/membership aesthetic */}
      <section className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="fade-up-1 grid overflow-hidden rounded-2xl shadow-elevated lg:grid-cols-2">
          <div className="flex flex-col justify-center bg-[#38A810] p-8 text-white sm:p-10">
            <h3 className="text-2xl font-extrabold tracking-tight text-white">
              {t("public.cta.title")}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-white/90">
              {t("public.cta.subtitle")}
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href="/register"
                className={buttonStyles({
                  variant: "secondary",
                  size: "lg",
                  className:
                    "font-bold shadow-sm transition-transform duration-200 hover:-translate-y-0.5",
                })}
              >
                {t("public.registerCta")}
              </Link>
              <Link
                href="/login"
                className="inline-flex min-h-11 items-center justify-center rounded-control border border-white/60 bg-white/10 px-6 py-2 text-sm font-semibold text-white transition-all duration-200 hover:-translate-y-0.5 hover:bg-white/20"
              >
                {t("public.loginCta")}
              </Link>
            </div>
          </div>

          <div className="relative flex min-h-[220px] flex-col justify-end overflow-hidden bg-[#224D89] p-8 text-white sm:p-10">
            <Image
              src="/images/feature-animals.jpg"
              alt={t("public.benefits.animals")}
              fill
              sizes="(max-width: 1024px) 92vw, 560px"
              className="object-cover opacity-35"
            />
            <div className="relative z-10">
              <p className="text-xs font-bold uppercase tracking-widest text-[#a6f4c5]">
                {t("app.name")}
              </p>
              <p className="mt-2 text-lg font-bold text-white">
                {t("public.support.text")}
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
