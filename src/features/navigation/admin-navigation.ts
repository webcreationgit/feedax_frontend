import type { TranslationKey } from "@/lib/i18n";

import { hasPermission } from "@/lib/auth/permissions";

export type AdminNavIcon =
  | "overview"
  | "farmers"
  | "farms"
  | "staff"
  | "users"
  | "quality"
  | "animals"
  | "health"
  | "reproduction"
  | "feed"
  | "milk"
  | "visits"
  | "followups"
  | "loyalty"
  | "support"
  | "notifications"
  | "reports"
  | "analytics"
  | "roles"
  | "privacy"
  | "activity"
  | "settings"
  | "ai"
  | "aiChat"
  | "aiKnowledge"
  | "aiEscalations"
  | "aiUsage"
  | "aiLimits"
  | "aiConfig";

export interface AdminNavigationItem {
  /** No href means the destination is planned and shown as disabled. */
  href?: string;
  labelKey: TranslationKey;
  /** Simple helper text shown as a tooltip on hover/focus. */
  description?: string;
  icon: AdminNavIcon;
  /** Laravel permission (or list of accepted permissions) required to see the destination. */
  permission?: string | readonly string[];
  /** Planned modules are navigation previews, never links to unfinished pages. */
  planned?: boolean;
}

export interface AdminNavigationSection {
  titleKey: TranslationKey;
  items: readonly AdminNavigationItem[];
}

/**
 * The administrative workspace has its own grouped navigation. Implemented
 * pages are real links guarded by Laravel permissions; planned modules have no
 * href and are rendered as disabled "Soon" rows so the dashboard never implies
 * an unfinished page is available.
 */
export const adminNavigation: readonly AdminNavigationSection[] = [
  {
    titleKey: "admin.nav.overview",
    items: [
      {
        href: "/admin",
        labelKey: "nav.adminOverview",
        description: "Quick summary of farms, animals, milk, and daily tasks",
        icon: "overview",
      },
    ],
  },
  {
    titleKey: "admin.nav.farmLivestock",
    items: [
      {
        href: "/admin/farmers",
        labelKey: "admin.nav.farmers",
        description: "Manage registered farmers and contact info",
        icon: "farmers",
        permission: "farmer.view",
      },
      {
        href: "/admin/farmer-verifications",
        labelKey: "verify.title",
        description: "Approve or reject self-registered farmers",
        icon: "farmers",
        permission: "farmer.verify",
      },
      {
        href: "/admin/farms",
        labelKey: "admin.nav.farms",
        description: "View and manage farms and animal sheds",
        icon: "farms",
        permission: "farm.view",
      },
      {
        href: "/admin/animals",
        labelKey: "admin.nav.animals",
        description: "Browse all animals and open animal profiles",
        icon: "animals",
        permission: "animal.view",
      },
      {
        href: "/admin/animals/health",
        labelKey: "admin.nav.animalHealth",
        description: "Log checkups, treatments, and overdue vaccines",
        icon: "health",
        permission: "animal.view",
      },
      {
        href: "/admin/animals/reproduction",
        labelKey: "admin.nav.reproduction",
        description: "Track heat, breeding, pregnancy, and births",
        icon: "reproduction",
        permission: "animal.view",
      },
      {
        href: "/admin/qr-scan",
        labelKey: "admin.nav.qrScan",
        description: "Scan an animal QR tag to open its record",
        icon: "animals",
        permission: "animal.view",
      },
    ],
  },
  {
    titleKey: "admin.nav.feedGroup",
    items: [
      {
        href: "/admin/feed/overview",
        labelKey: "admin.nav.feedOverview",
        description: "Confirmed daily feedings, active plans, and consumption costs",
        icon: "feed",
        permission: "feed.view",
      },
      {
        href: "/admin/feed/catalog",
        labelKey: "admin.nav.feedaxProducts",
        description: "Centralized Feed, Supplements, and Forage catalog",
        icon: "feed",
        permission: "feed.view",
      },
      {
        href: "/admin/feed/plans",
        labelKey: "admin.nav.feedPlans",
        description: "Reusable feeding routines across farms",
        icon: "feed",
        permission: "feed.view",
      },
      {
        href: "/admin/feed",
        labelKey: "admin.nav.feed",
        description: "Track daily feed given to animals and farms",
        icon: "feed",
        permission: "feed.view",
      },
      {
        href: "/admin/feed/purchases",
        labelKey: "admin.nav.feedPurchases",
        description: "Feed, supplement, and forage purchase history",
        icon: "feed",
        permission: "feed.view",
      },
      {
        href: "/admin/feed/orders",
        labelKey: "admin.nav.feedaxOrders",
        description: "Farmer FEEDAX product orders and payment status",
        icon: "feed",
        permission: "feed.view",
      },
    ],
  },
  {
    titleKey: "admin.nav.milkManagement",
    items: [
      {
        href: "/admin/milk",
        labelKey: "admin.nav.milk",
        description: "Record morning and evening milk production",
        icon: "milk",
        permission: "milk.view",
      },
      {
        href: "/admin/milk-sales",
        labelKey: "admin.nav.milkSales",
        icon: "milk",
        permission: ["milk_sale.manage", "milk_sale.view"],
      },
    ],
  },
  {
    titleKey: "admin.nav.farmFinance",
    items: [
      {
        href: "/admin/finance",
        labelKey: "admin.nav.finance",
        description: "Monitor farm profitability and manage finance categories",
        icon: "milk",
        permission: ["finance.view", "finance.manage"],
      },
    ],
  },
  {
    titleKey: "admin.nav.opsServices",
    items: [
      {
        href: "/admin/staff",
        labelKey: "admin.nav.staff",
        description: "Manage field officers and staff assignments",
        icon: "staff",
        permission: "staff.view",
      },
      {
        href: "/admin/veterinarians",
        labelKey: "admin.nav.veterinarians",
        icon: "health",
        permission: "veterinary.manage",
      },
      {
        href: "/admin/appointments",
        labelKey: "admin.nav.appointments",
        icon: "visits",
        permission: ["appointment.manage", "appointment.view"],
      },
      {
        href: "/admin/visits",
        labelKey: "admin.nav.visits",
        description: "Record and review staff farm visits",
        icon: "visits",
        permission: "visit.view",
      },
      {
        href: "/admin/followups",
        labelKey: "admin.nav.followups",
        description: "Track follow-up tasks and checkups",
        icon: "followups",
        permission: "followup.view",
      },
      {
        href: "/admin/support",
        labelKey: "admin.nav.support",
        icon: "support",
        permission: "support.view",
      },
    ],
  },
  {
    titleKey: "admin.nav.subscriptions",
    items: [
      { href: "/admin/subscriptions/plans", labelKey: "admin.nav.subscriptionPlans", icon: "loyalty", permission: "subscription.manage" },
      { href: "/admin/subscriptions/farmers", labelKey: "admin.nav.farmerSubscriptions", icon: "farmers", permission: "subscription.manage" },
      { href: "/admin/subscriptions/payments", labelKey: "admin.nav.payments", icon: "reports", permission: "subscription.manage" },
    ],
  },
  {
    titleKey: "admin.nav.ai",
    items: [
      {
        href: "/admin/ai",
        labelKey: "admin.nav.aiDashboard",
        description: "AI usage, quality and escalation summary",
        icon: "ai",
        permission: "ai.dashboard.view",
      },
      {
        href: "/admin/ai/usage",
        labelKey: "admin.nav.aiUsage",
        description: "Measured usage, estimated cost and alerts",
        icon: "aiUsage",
        permission: "ai.costs.view",
      },
      {
        href: "/admin/ai/knowledge",
        labelKey: "admin.nav.aiKnowledge",
        description: "Approved answers the assistant may use",
        icon: "aiKnowledge",
        permission: "ai.knowledge.view",
      },
      {
        href: "/admin/ai/settings",
        labelKey: "admin.nav.aiConfig",
        description: "Which assistant agent is live",
        icon: "aiConfig",
        permission: "ai.config.manage",
      },
      {
        href: "/admin/ai/conversations",
        labelKey: "admin.nav.aiConversations",
        description: "Voice sessions and their transcripts",
        icon: "aiChat",
        permission: "ai.conversations.view",
      },
      {
        href: "/admin/ai/escalations",
        labelKey: "admin.nav.aiEscalations",
        description: "Questions the assistant could not answer",
        icon: "aiEscalations",
        permission: "ai.escalations.manage",
      },
      {
        href: "/admin/ai/limits",
        labelKey: "admin.nav.aiLimits",
        description: "Interaction and spend caps",
        icon: "aiLimits",
        permission: "ai.limits.manage",
      },
    ],
  },
  {
    titleKey: "admin.nav.notificationsGroup",
    items: [
      {
        href: "/admin/notifications/broadcast",
        labelKey: "admin.nav.broadcast",
        description: "Send or schedule SMS, Email, and In-App broadcasts",
        icon: "notifications",
        permission: "notification.manage",
      },
      {
        href: "/admin/notifications/sms-logs",
        labelKey: "admin.nav.smsLogs",
        description: "Centralized SMS delivery history, status, and retries",
        icon: "notifications",
        permission: ["notification.manage", "sms.manage"],
      },
      {
        href: "/admin/notifications/in-app-logs",
        labelKey: "admin.nav.inAppLogs",
        description: "Centralized in-app notification history and read status",
        icon: "notifications",
      },
      {
        href: "/admin/notifications/email-logs",
        labelKey: "admin.nav.emailLogs",
        description: "Centralized email delivery history and retries",
        icon: "notifications",
        permission: "notification.manage",
      },
    ],
  },
  {
    titleKey: "admin.nav.dataReports",
    items: [
      {
        href: "/admin/reports",
        labelKey: "admin.nav.reports",
        icon: "reports",
        permission: "report.company_overview.view",
      },
      {
        href: "/admin/analytics",
        labelKey: "admin.nav.analytics",
        icon: "analytics",
        permission: "report.company_overview.view",
      },
    ],
  },
  {
    titleKey: "admin.nav.settingsGroup",
    items: [
      {
        href: "/admin/settings",
        labelKey: "admin.nav.generalSettings",
        icon: "settings",
        permission: ["role.manage", "user.manage"],
      },
      {
        href: "/admin/settings/countries",
        labelKey: "admin.nav.countries",
        icon: "settings",
        permission: "country.manage",
      },
      {
        href: "/admin/settings/shed-environments",
        labelKey: "admin.nav.farmSettings",
        icon: "farms",
        permission: "environment.manage",
      },
      {
        href: "/admin/settings/feed",
        labelKey: "admin.nav.feedSettings",
        description: "Measurement units and feed configuration",
        icon: "feed",
        permission: "feed.manage",
      },
      { href: "/admin/settings/payments", labelKey: "admin.nav.paymentSettings", icon: "settings", permission: "subscription.manage" },
      {
        href: "/admin/settings/notifications",
        labelKey: "admin.nav.notificationSettings",
        description: "Communication platforms, templates, automation, and schedules",
        icon: "notifications",
        permission: ["notification.manage", "sms.manage"],
      },
    ],
  },
  {
    titleKey: "admin.nav.systemManagement",
    items: [
      {
        href: "/admin/users",
        labelKey: "admin.nav.users",
        icon: "users",
        permission: "user.view",
      },
      {
        href: "/admin/roles",
        labelKey: "admin.nav.roles",
        icon: "roles",
        permission: "user.view",
      },
      {
        href: "/admin/privacy",
        labelKey: "admin.nav.consentPrivacy",
        icon: "privacy",
        permission: "consent.view",
      },
      {
        href: "/admin/activity-log",
        labelKey: "admin.nav.activityLog",
        icon: "activity",
        permission: "audit.view",
      },
      {
        href: "/admin/data-quality",
        labelKey: "admin.nav.dataQuality",
        icon: "quality",
        permission: "data.quality.view",
      },
      {
        href: "/admin/website",
        labelKey: "admin.nav.websiteHome",
        description: "Edit every home page section, hero banner, text and image",
        icon: "settings",
        permission: "website.manage",
      },
      {
        href: "/admin/website/cards",
        labelKey: "admin.nav.websiteCards",
        description: "Manage dynamic home cards and their detail pages",
        icon: "reports",
        permission: "website.manage",
      },
    ],
  },
];

/** Admin-area alias of the shared permission check. */
export function hasAdminPermission(
  roles: readonly string[],
  permissions: readonly string[],
  permission: string | readonly string[],
): boolean {
  return hasPermission(roles, permissions, permission);
}

/** Keeps only sections that still have a destination this user may see. */
export function visibleAdminNavigation(
  roles: readonly string[],
  permissions: readonly string[],
): AdminNavigationSection[] {
  return adminNavigation
    .map((section) => ({
      ...section,
      items: section.items.filter(
        (item) =>
          !item.permission || hasAdminPermission(roles, permissions, item.permission),
      ),
    }))
    .filter((section) => section.items.length > 0);
}

/**
 * Finds the implemented destination used by breadcrumbs for a pathname. The
 * longest href wins so `/admin/farmers/123` resolves to Farmers rather than
 * the dashboard root.
 */
export function findAdminNavigationItem(
  pathname: string,
): { section: AdminNavigationSection; item: AdminNavigationItem } | null {
  let best: {
    section: AdminNavigationSection;
    item: AdminNavigationItem & { href: string };
  } | null = null;

  for (const section of adminNavigation) {
    for (const item of section.items) {
      if (!item.href) continue;

      const isExact = pathname === item.href;
      // The dashboard root is only a breadcrumb for `/admin` itself. Planned
      // previews such as `/admin/animals` must not resolve through the root.
      const isChild = item.href !== "/admin" && pathname.startsWith(`${item.href}/`);

      if ((isExact || isChild) && (!best || item.href.length > best.item.href.length)) {
        best = { section, item: { ...item, href: item.href } };
      }
    }
  }

  return best;
}
