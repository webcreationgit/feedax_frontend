"use client";

import {
  ArrowDownRight,
  ArrowUpRight,
  HeartPulse,
  LogOut,
  Milk,
  MoreHorizontal,
  PlusCircle,
  Wallet,
  Wheat,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";

import { LanguageSwitcher } from "@/components/common/language-switcher";
import {
  canonicalizeNavPath,
  isBestActiveRoute,
} from "@/components/layout/sidebar-nav";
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
 * Fixed mobile navigation for the farmer panel:
 * Home | Animals | Add Record (Quick Sheet) | Finance | More
 */
export function FarmerBottomNav({ name }: { name: ReactNode }) {
  const pathname = usePathname();
  const { t, locale } = useTranslation();
  const isNe = locale === "ne";
  const { logout, pending } = useLogout();
  const [moreOpen, setMoreOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);

  const navPath = canonicalizeNavPath(pathname);
  const moreHrefs = [
    ...farmerBottomNavigation.map((item) => item.href),
    ...farmerMoreNavigation.flatMap((item) => (item.href ? [item.href] : [])),
  ];
  const moreActive = isFarmerMoreActive(navPath, (path, href) =>
    isBestActiveRoute(path, href, moreHrefs),
  );
  const [homeNav, animalsNav, financeNav] = farmerBottomNavigation;

  const quickActions = [
    {
      href: "/farmer/feed/create",
      label: isNe ? "थप दाना" : "Additional Feeding",
      icon: <Wheat className="size-5 text-brand-600" />,
    },
    {
      href: "/farmer/feed/purchases?add=1",
      label: isNe ? "दाना खरिद" : "Feed Purchase",
      icon: <Wheat className="size-5 text-amber-600" />,
    },
    {
      href: "/farmer/feed/orders?add=1",
      label: isNe ? "फिड्याक्स अर्डर" : "FEEDAX Order",
      icon: <Wheat className="size-5 text-emerald-700" />,
    },
    {
      href: "/farmer/milk?tab=add",
      label: isNe ? "दूध उत्पादन" : "Milk Production",
      icon: <Milk className="size-5 text-sky-600" />,
    },
    {
      href: "/farmer/milk-sales/create",
      label: isNe ? "दूध बिक्री" : "Milk Sale",
      icon: <Wallet className="size-5 text-emerald-600" />,
    },
    {
      href: "/farmer/health/create",
      label: isNe ? "पशु स्वास्थ्य" : "Health Record",
      icon: <HeartPulse className="size-5 text-rose-600" />,
    },
    {
      href: "/farmer/health/create?type=vaccination",
      label: isNe ? "खोप" : "Vaccination",
      icon: <HeartPulse className="size-5 text-rose-600" />,
    },
    {
      href: "/farmer/health/create?type=deworming",
      label: isNe ? "जुकाको औषधि" : "Deworming",
      icon: <HeartPulse className="size-5 text-rose-600" />,
    },
    {
      href: "/farmer/reproduction",
      label: isNe ? "प्रजनन" : "Reproduction",
      icon: <HeartPulse className="size-5 text-rose-600" />,
    },
    {
      href: "/farmer/finance/income?add=1",
      label: isNe ? "आम्दानी थप्नुहोस्" : "Income",
      icon: <ArrowUpRight className="size-5 text-emerald-600" />,
    },
    {
      href: "/farmer/finance/expenses?add=1",
      label: isNe ? "खर्च थप्नुहोस्" : "Expense",
      icon: <ArrowDownRight className="size-5 text-orange-600" />,
    },
  ];

  return (
    <>
      <nav
        aria-label={t("farmer.nav.main")}
        className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 backdrop-blur lg:hidden"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        <ul className="grid grid-cols-5">
          {[homeNav, animalsNav].map((item) => {
            const active = isBestActiveRoute(navPath, item.href, moreHrefs);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(tabStyles, active ? "text-brand-600" : "text-muted hover:text-ink")}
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
              onClick={() => setAddOpen(true)}
              aria-expanded={addOpen}
              aria-haspopup="dialog"
              className={cn(tabStyles, "text-brand-600")}
            >
              <PlusCircle aria-hidden="true" className="size-6" />
              <span className="w-full truncate text-center">{t("farmer.nav.addRecord")}</span>
            </button>
          </li>

          <li>
            <Link
              href={financeNav.href}
              aria-current={isBestActiveRoute(navPath, financeNav.href, moreHrefs) ? "page" : undefined}
              className={cn(
                tabStyles,
                isBestActiveRoute(navPath, financeNav.href, moreHrefs)
                  ? "text-brand-600"
                  : "text-muted hover:text-ink",
              )}
            >
              {farmerNavIcons[financeNav.icon]}
              <span className="w-full truncate text-center">{t(financeNav.labelKey)}</span>
            </Link>
          </li>

          <li>
            <button
              type="button"
              onClick={() => setMoreOpen(true)}
              aria-expanded={moreOpen}
              aria-haspopup="dialog"
              aria-current={moreActive ? "page" : undefined}
              className={cn(tabStyles, moreActive ? "text-brand-600" : "text-muted hover:text-ink")}
            >
              <MoreHorizontal aria-hidden="true" />
              <span className="w-full truncate text-center">{t("farmer.nav.more")}</span>
            </button>
          </li>
        </ul>
      </nav>

      {/* Quick Add Record Sheet */}
      <Dialog
        open={addOpen}
        onClose={() => setAddOpen(false)}
        placement="bottom"
        title={isNe ? "नयाँ अभिलेख थप्नुहोस्" : "Add Record"}
        closeLabel={t("common.close")}
        bodyClassName="px-3 pb-4 pt-2"
      >
        <div className="grid grid-cols-2 gap-2.5">
          {quickActions.map((action) => (
            <Link
              key={action.href}
              href={action.href}
              onClick={() => setAddOpen(false)}
              className="flex items-center gap-3 rounded-xl border border-line bg-canvas p-3 text-sm font-semibold text-ink transition-colors hover:border-brand-300 hover:bg-brand-50"
            >
              {action.icon}
              <span className="truncate">{action.label}</span>
            </Link>
          ))}
        </div>
      </Dialog>

      {/* More Sheet */}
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
            const active = item.href ? isBestActiveRoute(navPath, item.href, moreHrefs) : false;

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
                ) : null}
              </li>
            );
          })}
        </ul>

        <div className="mt-2 border-t border-line px-3 pt-3">
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
            {t("common.language")}
          </p>
          <LanguageSwitcher layout="inline" />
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
