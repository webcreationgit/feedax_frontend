"use client";

import { LogOut, MoreHorizontal } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";

import { LanguageSwitcher } from "@/components/common/language-switcher";
import { isActiveRoute } from "@/components/layout/sidebar-nav";
import { Dialog } from "@/components/ui/dialog";
import { farmerNavIcons } from "@/features/navigation/farmer-nav-icons";
import {
  farmerBottomNavigation,
  farmerMoreNavigation,
  isFarmerMoreActive,
} from "@/features/navigation/farmer-navigation";
import { useLogout } from "@/hooks/use-logout";
import { useTranslation } from "@/hooks/use-translation";
import { cn } from "@/utils/cn";

const tabStyles =
  "flex h-16 w-full flex-col items-center justify-center gap-1 px-1 text-[10px] font-semibold leading-tight transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-600/50 [&_svg]:size-5";

const rowStyles =
  "flex w-full items-center gap-3 rounded-control px-3 py-2.5 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600/50 [&_svg]:size-4 [&_svg]:shrink-0";

/**
 * Fixed mobile navigation for the farmer panel: four primary destinations plus
 * a "More" bottom sheet. Hidden from `lg` up, where the sidebar takes over.
 */
export function FarmerBottomNav({ name }: { name: ReactNode }) {
  const pathname = usePathname();
  const { t } = useTranslation();
  const { logout, pending } = useLogout();
  const [moreOpen, setMoreOpen] = useState(false);

  const moreActive = isFarmerMoreActive(pathname, isActiveRoute);

  return (
    <>
      <nav
        aria-label={t("farmer.nav.main")}
        className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 backdrop-blur lg:hidden"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        <ul className="grid grid-cols-5">
          {farmerBottomNavigation.map((item) => {
            const active = isActiveRoute(pathname, item.href);

            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    tabStyles,
                    active ? "text-brand-600" : "text-muted hover:text-ink",
                  )}
                >
                  {farmerNavIcons[item.icon]}
                  <span className="w-full truncate text-center">{t(item.labelKey)}</span>
                </Link>
              </li>
            );
          })}
          <li>
            <button
              type="button"
              onClick={() => setMoreOpen(true)}
              aria-expanded={moreOpen}
              aria-haspopup="dialog"
              aria-current={moreActive ? "page" : undefined}
              className={cn(
                tabStyles,
                moreActive ? "text-brand-600" : "text-muted hover:text-ink",
              )}
            >
              <MoreHorizontal aria-hidden="true" />
              <span className="w-full truncate text-center">{t("farmer.nav.more")}</span>
            </button>
          </li>
        </ul>
      </nav>

      <Dialog
        open={moreOpen}
        onClose={() => setMoreOpen(false)}
        placement="bottom"
        title={t("farmer.nav.menu")}
        closeLabel={t("common.close")}
        bodyClassName="px-2 pb-3 pt-2"
      >
        <p className="px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
          {name}
        </p>
        <ul className="space-y-0.5">
          {farmerMoreNavigation.map((item) => {
            const active = item.href ? isActiveRoute(pathname, item.href) : false;

            return (
              <li key={item.labelKey}>
                {item.href ? (
                  <Link
                    href={item.href}
                    onClick={() => setMoreOpen(false)}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      rowStyles,
                      active
                        ? "bg-brand-50 font-semibold text-brand-700"
                        : "text-ink hover:bg-canvas",
                    )}
                  >
                    {farmerNavIcons[item.icon]}
                    <span className="truncate">{t(item.labelKey)}</span>
                  </Link>
                ) : (
                  <span
                    aria-disabled="true"
                    className={cn(rowStyles, "cursor-not-allowed text-muted opacity-60")}
                  >
                    {farmerNavIcons[item.icon]}
                    <span className="min-w-0 flex-1 truncate">{t(item.labelKey)}</span>
                    <span className="shrink-0 rounded-full border border-line bg-canvas px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-subtle">
                      {t("farmer.nav.soon")}
                    </span>
                  </span>
                )}
              </li>
            );
          })}
        </ul>

        <div className="mt-2 border-t border-line px-3 pt-3">
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
            {t("common.language")}
          </p>
          <LanguageSwitcher />
        </div>

        <div className="mt-2 border-t border-line px-2 pt-2">
          <button
            type="button"
            onClick={() => void logout()}
            disabled={pending}
            className={cn(rowStyles, "text-danger-700 hover:bg-danger-50 disabled:opacity-60")}
          >
            <LogOut aria-hidden="true" />
            <span className="truncate">{t("farmer.nav.logout")}</span>
          </button>
        </div>
      </Dialog>
    </>
  );
}
