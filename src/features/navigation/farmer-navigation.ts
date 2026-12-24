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
  /** No href means either a collapsible group or an unavailable page. */
  href?: string;
  /** Nested collapsible sub-items. */
  children?: readonly FarmerNavigationItem[];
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
 * Clean collapsible Farmer sidebar grouped into Overview, Farm Management,
 * Feed, Animal Health, Milk, Finance, and Services & Support.
 */
export const farmerNavigation: readonly FarmerNavigationSection[] = [
  {
    titleKey: "farmer.nav.overviewSection",
    items: [
      { href: "/farmer", labelKey: "farmer.nav.dashboard", icon: "dashboard" },
    ],
  },
  {
    titleKey: "farmer.nav.farmManagement",
    items: [
      { href: "/farmer/farms", labelKey: "farmer.nav.farms", icon: "farms" },
      { href: "/farmer/animals", labelKey: "farmer.nav.animals", icon: "animals" },
    ],
  },
  {
    titleKey: "farmer.nav.feedManagement",
    items: [
      { href: "/farmer/feed/plans", labelKey: "farmer.nav.feedPlans", icon: "feed" },
      { href: "/farmer/feed/records", labelKey: "farmer.nav.feedRecords", icon: "feed" },
      { href: "/farmer/feed/purchases", labelKey: "farmer.nav.feedPurchases", icon: "feed" },
      { href: "/farmer/feed/orders", labelKey: "farmer.nav.feedaxOrders", icon: "feed" },
    ],
  },
  {
    titleKey: "farmer.nav.healthManagement",
    items: [
      { href: "/farmer/health", labelKey: "farmer.nav.healthRecords", icon: "health" },
      { href: "/farmer/vaccination", labelKey: "farmer.nav.vaccination", icon: "health" },
      { href: "/farmer/deworming", labelKey: "farmer.nav.deworming", icon: "health" },
      { href: "/farmer/reproduction", labelKey: "farmer.nav.reproduction", icon: "reproduction" },
    ],
  },
  {
    titleKey: "farmer.nav.milkManagement",
    items: [
      { href: "/farmer/milk", labelKey: "farmer.nav.milk", icon: "milk" },
      { href: "/farmer/milk-sales", labelKey: "farmer.nav.milkSales", icon: "milkSales" },
    ],
  },
  {
    titleKey: "farmer.nav.financialManagement",
    items: [
      {
        labelKey: "farmer.nav.finance",
        icon: "milkSales",
        children: [
          { href: "/farmer/finance", labelKey: "farmer.nav.financeOverview", icon: "milkSales" },
          { href: "/farmer/finance/income", labelKey: "farmer.nav.financeIncome", icon: "milkSales" },
          { href: "/farmer/finance/expenses", labelKey: "farmer.nav.financeExpenses", icon: "milkSales" },
          { href: "/farmer/finance/profit-loss", labelKey: "farmer.nav.financePnl", icon: "reports" },
        ],
      },
    ],
  },
  {
    titleKey: "farmer.nav.servicesSupport",
    items: [
      { href: "/farmer/appointments", labelKey: "farmer.nav.appointments", icon: "visits" },
      { href: "/farmer/reports", labelKey: "farmer.nav.reports", icon: "reports" },
      { href: "/farmer/subscription", labelKey: "farmer.nav.subscription", icon: "subscription" },
      { href: "/farmer/support", labelKey: "farmer.nav.help", icon: "help" },
    ],
  },
];

/** Primary destinations of the mobile bottom bar (Home, Animals, Finance; Add Record + More are buttons). */
export const farmerBottomNavigation: readonly {
  href: string;
  labelKey: TranslationKey;
  icon: FarmerNavIcon;
}[] = [
  { href: "/farmer", labelKey: "farmer.nav.home", icon: "dashboard" },
  { href: "/farmer/animals", labelKey: "farmer.nav.animals", icon: "animals" },
  { href: "/farmer/finance", labelKey: "farmer.nav.finance", icon: "milkSales" },
];

/** Destinations offered by the mobile "More" sheet, in display order. */
export const farmerMoreNavigation: readonly FarmerNavigationItem[] = [
  { href: "/farmer/feed/plans", labelKey: "farmer.nav.feedPlans", icon: "feed" },
  { href: "/farmer/feed/records", labelKey: "farmer.nav.feedRecords", icon: "feed" },
  { href: "/farmer/feed/purchases", labelKey: "farmer.nav.feedPurchases", icon: "feed" },
  { href: "/farmer/feed/orders", labelKey: "farmer.nav.feedaxOrders", icon: "feed" },
  { href: "/farmer/health", labelKey: "farmer.nav.healthRecords", icon: "health" },
  { href: "/farmer/vaccination", labelKey: "farmer.nav.vaccination", icon: "health" },
  { href: "/farmer/deworming", labelKey: "farmer.nav.deworming", icon: "health" },
  { href: "/farmer/reproduction", labelKey: "farmer.nav.reproduction", icon: "reproduction" },
  { href: "/farmer/milk", labelKey: "farmer.nav.milk", icon: "milk" },
  { href: "/farmer/milk-sales", labelKey: "farmer.nav.milkSales", icon: "milkSales" },
  { href: "/farmer/farms", labelKey: "farmer.nav.farms", icon: "farms" },
  { href: "/farmer/appointments", labelKey: "farmer.nav.appointments", icon: "visits" },
  { href: "/farmer/assistant", labelKey: "farmer.nav.assistant", icon: "assistant" },
  { href: "/farmer/reports", labelKey: "farmer.nav.reports", icon: "reports" },
  { href: "/farmer/subscription", labelKey: "farmer.nav.subscription", icon: "subscription" },
  { href: "/farmer/notifications", labelKey: "farmer.nav.notifications", icon: "notifications" },
  { href: "/farmer/support", labelKey: "farmer.nav.help", icon: "help" },
  { href: "/farmer/profile", labelKey: "farmer.nav.settings", icon: "settings" },
];

const farmerHeaderTitles: readonly { href: string; labelKey: TranslationKey }[] = [
  ...farmerNavigation.flatMap((section) =>
    section.items.flatMap((item) => [
      ...(item.href ? [{ href: item.href, labelKey: item.labelKey }] : []),
      ...(item.children ?? []).flatMap((child) =>
        child.href ? [{ href: child.href, labelKey: child.labelKey }] : [],
      ),
    ]),
  ),
  { href: "/farmer/assistant", labelKey: "farmer.nav.assistant" },
  { href: "/farmer/notifications", labelKey: "farmer.nav.notifications" },
  { href: "/farmer/profile", labelKey: "farmer.nav.settings" },
];

/** Current farmer page name for the redesigned header. */
export function farmerHeaderTitleKey(pathname: string): TranslationKey {
  const match = farmerHeaderTitles
    .filter((item) => pathname === item.href || (item.href !== "/farmer" && pathname.startsWith(`${item.href}/`)))
    .sort((a, b) => b.href.length - a.href.length)[0];

  return match?.labelKey ?? "farmer.nav.dashboard";
}

/** True when the current route belongs to the "More" sheet instead of the bottom tabs. */
export function isFarmerMoreActive(
  pathname: string,
  isActiveRoute: (pathname: string, href: string) => boolean,
): boolean {
  return farmerMoreNavigation.some(
    (item) => item.href !== undefined && isActiveRoute(pathname, item.href),
  );
}
