import type { TranslationKey } from "@/lib/i18n";

import { hasPermission } from "@/lib/auth/permissions";

export const appRoles = ["workspace", "admin", "staff", "farmer"] as const;

export type AppRole = (typeof appRoles)[number];

export type RoleNavIcon =
  | "overview"
  | "admin"
  | "staff"
  | "farmer"
  | "farms"
  | "milk"
  | "feed"
  | "farmers"
  | "visits"
  | "followups";

export interface RoleNavigationItem {
  href: string;
  labelKey: TranslationKey;
  icon: RoleNavIcon;
  /** Laravel permission(s) required to see this destination. */
  permission?: string | readonly string[];
}

/**
 * Navigation per workspace role. Laravel remains authoritative for every endpoint.
 */
export const roleNavigation: Record<AppRole, readonly RoleNavigationItem[]> = {
  workspace: [
    { href: "/admin", labelKey: "nav.adminOverview", icon: "admin" },
    { href: "/staff", labelKey: "nav.staffOverview", icon: "staff" },
    { href: "/farmer", labelKey: "nav.farmerOverview", icon: "farmer" },
  ],
  admin: [{ href: "/admin", labelKey: "nav.adminOverview", icon: "admin" }],
  staff: [
    { href: "/staff", labelKey: "nav.staffOverview", icon: "staff" },
    {
      href: "/staff/farmers",
      labelKey: "nav.assignedFarmers",
      icon: "farmers",
      permission: "farmer.view",
    },
    {
      href: "/staff/visits",
      labelKey: "nav.farmVisits",
      icon: "visits",
      permission: "visit.view",
    },
    {
      href: "/staff/followups",
      labelKey: "nav.followups",
      icon: "followups",
      permission: "followup.view",
    },
    {
      href: "/staff/milk",
      labelKey: "nav.milkProduction",
      icon: "milk",
      permission: "milk.view",
    },
    {
      href: "/staff/feed",
      labelKey: "nav.feedUsage",
      icon: "feed",
      permission: "feed.view",
    },
  ],
  farmer: [
    { href: "/farmer", labelKey: "nav.farmerOverview", icon: "farmer" },
    { href: "/farmer/farms", labelKey: "nav.myFarms", icon: "farms" },
    { href: "/farmer/milk", labelKey: "nav.milkProduction", icon: "milk" },
    { href: "/farmer/feed/records", labelKey: "nav.feedUsage", icon: "feed" },
  ],
};

/**
 * Keeps only destinations this user's permissions allow. The overview stays
 * visible so every staff member always has a landing page.
 */
export function visibleRoleNavigation(
  role: AppRole,
  roles: readonly string[],
  permissions: readonly string[],
): readonly RoleNavigationItem[] {
  return roleNavigation[role].filter(
    (item) =>
      !item.permission || hasPermission(roles, permissions, item.permission),
  );
}

export const roleLabelKeys: Record<AppRole, TranslationKey> = {
  workspace: "role.workspace.title",
  admin: "role.admin.title",
  staff: "role.staff.title",
  farmer: "role.farmer.title",
};
