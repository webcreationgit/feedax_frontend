import type { TranslationKey } from "@/lib/i18n";

export type FarmerNavIcon =
  | "dashboard"
  | "assistant"
  | "profile"
  | "farms"
  | "animals"
  | "milk"
  | "milkSales"
  | "feed"
  | "health"
  | "reproduction"
  | "notifications"
  | "reminders"
  | "visits"
  | "help"
  | "feedback"
  | "settings"
  | "subscription"
  | "reports"
  | "logout";

export interface FarmerNavigationItem {
  labelKey: TranslationKey;
  icon: FarmerNavIcon;
  /** No href means the page is not implemented yet and renders disabled. */
  href?: string;
  /** Navigation previews never link to an unfinished page. */
  planned?: boolean;
  /** Client-side action rendered as a button instead of a link. */
  action?: "logout";
}

export interface FarmerNavigationSection {
  titleKey: TranslationKey;
  items: readonly FarmerNavigationItem[];
}

/**
 * Farmer panel navigation. Every href must resolve to a real route: unfinished
 * destinations are listed as disabled "Soon" rows so the panel never links to a
 * 404. Laravel still authorizes every request; this only decides what is shown.
 */
export const farmerNavigation: readonly FarmerNavigationSection[] = [
  {
    titleKey: "farmer.nav.myFarm",
    items: [
      { href: "/farmer", labelKey: "farmer.nav.dashboard", icon: "dashboard" },
      { href: "/farmer/assistant", labelKey: "farmer.nav.assistant", icon: "assistant" },
      { href: "/farmer/farms", labelKey: "farmer.nav.farms", icon: "farms" },
      { href: "/farmer/animals", labelKey: "farmer.nav.animals", icon: "animals" },
    ],
  },
  {
    titleKey: "farmer.nav.activities",
    items: [
      { href: "/farmer/milk", labelKey: "farmer.nav.milk", icon: "milk" },
      { href: "/farmer/milk-sales", labelKey: "farmer.nav.milkSales", icon: "milkSales" },
      { href: "/farmer/finance", labelKey: "farmer.nav.finance", icon: "milkSales" },
      { href: "/farmer/health", labelKey: "farmer.nav.health", icon: "health" },
      {
        href: "/farmer/reproduction",
        labelKey: "farmer.nav.reproduction",
        icon: "reproduction",
      },
      { href: "/farmer/appointments", labelKey: "farmer.nav.appointments", icon: "visits" },
      { href: "/farmer/reports", labelKey: "farmer.nav.reports", icon: "reports" },
    ],
  },
  {
    titleKey: "farmer.nav.feedManagement",
    items: [
      { href: "/farmer/feed", labelKey: "farmer.nav.feed", icon: "feed" },
      { href: "/farmer/feed/plans", labelKey: "farmer.nav.feedPlans", icon: "feed" },
      { href: "/farmer/feed/records", labelKey: "farmer.nav.feedRecords", icon: "feed" },
      { href: "/farmer/feed/purchases", labelKey: "farmer.nav.feedPurchases", icon: "feed" },
    ],
  },
  {
    titleKey: "farmer.nav.updates",
    items: [
      { href: "/farmer/notifications", labelKey: "farmer.nav.notifications", icon: "notifications" },
    ],
  },
  {
    titleKey: "farmer.nav.support",
    items: [
      { href: "/farmer/support", labelKey: "farmer.nav.help", icon: "help" },
    ],
  },
  {
    titleKey: "farmer.nav.account",
    items: [
      { href: "/farmer/subscription", labelKey: "farmer.nav.subscription", icon: "subscription" },
      { href: "/farmer/profile", labelKey: "farmer.nav.profile", icon: "profile" },
    ],
  },
];

/** The four fixed primary destinations of the mobile bottom bar. */
export const farmerBottomNavigation: readonly {
  href: string;
  labelKey: TranslationKey;
  icon: FarmerNavIcon;
}[] = [
  { href: "/farmer", labelKey: "farmer.nav.dashboard", icon: "dashboard" },
  { href: "/farmer/milk", labelKey: "farmer.nav.milk", icon: "milk" },
  { href: "/farmer/feed", labelKey: "farmer.nav.feed", icon: "feed" },
  { href: "/farmer/animals", labelKey: "farmer.nav.animals", icon: "animals" },
];

/** Destinations offered by the mobile "More" sheet, in display order. */
export const farmerMoreNavigation: readonly FarmerNavigationItem[] = [
  { href: "/farmer/finance", labelKey: "farmer.nav.finance", icon: "milkSales" },
  { href: "/farmer/feed/plans", labelKey: "farmer.nav.feedPlans", icon: "feed" },
  { href: "/farmer/feed/records", labelKey: "farmer.nav.feedRecords", icon: "feed" },
  { href: "/farmer/feed/purchases", labelKey: "farmer.nav.feedPurchases", icon: "feed" },
  { href: "/farmer/milk-sales", labelKey: "farmer.nav.milkSales", icon: "milkSales" },
  { href: "/farmer/health", labelKey: "farmer.nav.health", icon: "health" },
  { href: "/farmer/appointments", labelKey: "farmer.nav.appointments", icon: "visits" },
  {
    href: "/farmer/reproduction",
    labelKey: "farmer.nav.reproduction",
    icon: "reproduction",
  },
  { href: "/farmer/farms", labelKey: "farmer.nav.farms", icon: "farms" },
  { href: "/farmer/reports", labelKey: "farmer.nav.reports", icon: "reports" },
  { href: "/farmer/assistant", labelKey: "farmer.nav.assistant", icon: "assistant" },
  { href: "/farmer/subscription", labelKey: "farmer.nav.subscription", icon: "subscription" },
  { href: "/farmer/notifications", labelKey: "farmer.nav.notifications", icon: "notifications" },
  { href: "/farmer/support", labelKey: "farmer.nav.support", icon: "help" },
  { href: "/farmer/profile", labelKey: "farmer.nav.profile", icon: "profile" },
];

/** True when the current route belongs to the "More" sheet instead of the four tabs. */
export function isFarmerMoreActive(
  pathname: string,
  isActiveRoute: (pathname: string, href: string) => boolean,
): boolean {
  return farmerMoreNavigation.some(
    (item) => item.href !== undefined && isActiveRoute(pathname, item.href),
  );
}
