"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { LanguageSwitcher } from "@/components/common/language-switcher";
import { Logo } from "@/components/common/logo";
import { buttonStyles } from "@/components/ui/button";
import { useTranslation } from "@/hooks/use-translation";
import { cn } from "@/utils/cn";

export function SiteHeader() {
  const { t } = useTranslation();
  const pathname = usePathname();
  const onHome = pathname === "/";
  const onLogin = pathname === "/login";
  const onRegister = pathname === "/register";

  return (
    <header className="sticky top-0 z-30 shadow-sm">
      <div className="relative">
        {/* Desktop overlapping white Feedax logo badge bridging Row 1 + Row 2 like feedax.com.np */}
        <div className="pointer-events-none mx-auto hidden w-full max-w-6xl px-4 sm:px-6 md:block lg:px-8">
          <div className="relative">
            <Link
              href="/"
              aria-label={t("app.name")}
              className="pointer-events-auto absolute top-0 left-0 z-20 inline-flex items-center justify-center bg-white px-4 py-3 shadow-md transition-transform duration-200 hover:scale-[1.02] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#224D89]"
            >
              <Logo large />
            </Link>
          </div>
        </div>

        {/* Row 1: Slim white utility strip matching feedax.com.np */}
        <div className="border-b border-line bg-white">
          <div className="mx-auto flex min-h-12 w-full max-w-6xl items-center justify-between gap-4 px-4 py-1.5 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3 md:pl-40">
              <Link href="/" aria-label={t("app.name")} className="shrink-0 md:hidden">
                <Logo />
              </Link>
              <p className="hidden text-sm font-medium text-[#555555] md:block">
                &ldquo;{t("app.tagline")}&rdquo;
              </p>
            </div>

            <div className="flex items-center gap-2.5">
              <LanguageSwitcher />
            </div>
          </div>
        </div>

        {/* Row 2: Feedax cobalt-navy navigation bar (#224D89) */}
        <nav aria-label={t("nav.main")} className="bg-[#224D89] text-white">
          <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-5 text-sm font-semibold sm:gap-7 md:pl-40">
              <Link
                href="/"
                className={cn(
                  "py-1 transition-colors hover:text-[#a6f4c5]",
                  onHome ? "text-[#a6f4c5]" : "text-white",
                )}
              >
                {t("nav.home")}
              </Link>
            </div>

            <div className="flex shrink-0 items-center gap-2.5">
              {!onLogin && (
                <Link
                  href="/login"
                  className="rounded-control border border-white/35 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-white/15 sm:text-sm"
                >
                  {t("nav.login")}
                </Link>
              )}
              {!onRegister && (
                <Link
                  href="/register"
                  className={buttonStyles({
                    size: "sm",
                    className:
                      "bg-[#38A810] text-white shadow-xs hover:bg-[#409331] active:bg-[#338016]",
                  })}
                >
                  {t("public.registerCta")}
                </Link>
              )}
            </div>
          </div>
        </nav>
      </div>
    </header>
  );
}
