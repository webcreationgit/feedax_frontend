"use client";

import {
  Award,
  Bell,
  BookOpen,
  Bot,
  Gauge,
  MessagesSquare,
  Receipt,
  SlidersHorizontal,
  TriangleAlert,
  ChartColumn,
  ClipboardList,
  Dna,
  Headset,
  HeartPulse,
  LayoutDashboard,
  ListChecks,
  LockKeyhole,
  Milk,
  PawPrint,
  ScrollText,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Sprout,
  UserCog,
  Users,
  Warehouse,
  Wheat,
  CalendarCheck2,
  ChevronRight,
  User as UserIcon,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";

import { LanguageSwitcher } from "@/components/common/language-switcher";
import { AppHeader } from "@/components/layout/app-header";
import { FarmerBottomNav } from "@/components/layout/farmer-bottom-nav";
import { HeaderNotifications } from "@/components/layout/header-notifications";
import { ProfileMenu } from "@/components/layout/profile-menu";
import { Sidebar } from "@/components/layout/sidebar";
import type { SidebarNavItem, SidebarNavSection } from "@/components/layout/sidebar-nav";
import { Alert } from "@/components/ui/alert";
import { Avatar } from "@/components/ui/avatar";
import { Breadcrumbs, type BreadcrumbItem } from "@/components/ui/breadcrumbs";
import { Dialog } from "@/components/ui/dialog";
import { IconButton } from "@/components/ui/icon-button";
import { Tooltip } from "@/components/ui/tooltip";
import type { HeaderNotificationSummary } from "@/features/admin/notifications";
import type { DisplayRuntimeSettings } from "@/features/admin/settings/types";
import {
  findAdminNavigationItem,
  visibleAdminNavigation,
  type AdminNavIcon,
} from "@/features/navigation/admin-navigation";
import { farmerNavIcons } from "@/features/navigation/farmer-nav-icons";
import { farmerNavigation } from "@/features/navigation/farmer-navigation";
import {
  roleLabelKeys,
  visibleRoleNavigation,
  type AppRole,
  type RoleNavIcon,
} from "@/features/navigation/role-navigation";
import { useLogout } from "@/hooks/use-logout";
import { useTranslation } from "@/hooks/use-translation";
import { canAccessPath } from "@/lib/auth/roles";
import type { AuthUser } from "@/lib/auth/types";
import { cn } from "@/utils/cn";

const navIcons: Record<RoleNavIcon, ReactNode> = {
  overview: <LayoutDashboard aria-hidden="true" />,
  admin: <ShieldCheck aria-hidden="true" />,
  staff: <ClipboardList aria-hidden="true" />,
  farmer: <Sprout aria-hidden="true" />,
  farms: <Warehouse aria-hidden="true" />,
  milk: <Milk aria-hidden="true" />,
  feed: <Wheat aria-hidden="true" />,
  farmers: <Users aria-hidden="true" />,
  visits: <CalendarCheck2 aria-hidden="true" />,
  followups: <ListChecks aria-hidden="true" />,
};

const adminNavIcons: Record<AdminNavIcon, ReactNode> = {
  overview: <LayoutDashboard aria-hidden="true" />,
  farmers: <Users aria-hidden="true" />,
  farms: <Warehouse aria-hidden="true" />,
  staff: <ClipboardList aria-hidden="true" />,
  users: <UserCog aria-hidden="true" />,
  quality: <ShieldAlert aria-hidden="true" />,
  animals: <PawPrint aria-hidden="true" />,
  health: <HeartPulse aria-hidden="true" />,
  reproduction: <Dna aria-hidden="true" />,
  feed: <Wheat aria-hidden="true" />,
  milk: <Milk aria-hidden="true" />,
  visits: <CalendarCheck2 aria-hidden="true" />,
  followups: <ListChecks aria-hidden="true" />,
  loyalty: <Award aria-hidden="true" />,
  support: <Headset aria-hidden="true" />,
  notifications: <Bell aria-hidden="true" />,
  reports: <ChartColumn aria-hidden="true" />,
  analytics: <ChartColumn aria-hidden="true" />,
  roles: <ShieldCheck aria-hidden="true" />,
  privacy: <LockKeyhole aria-hidden="true" />,
  activity: <ScrollText aria-hidden="true" />,
  settings: <Settings aria-hidden="true" />,
  ai: <Bot aria-hidden="true" />,
  aiChat: <MessagesSquare aria-hidden="true" />,
  aiKnowledge: <BookOpen aria-hidden="true" />,
  aiEscalations: <TriangleAlert aria-hidden="true" />,
  aiUsage: <Receipt aria-hidden="true" />,
  aiLimits: <Gauge aria-hidden="true" />,
  aiConfig: <SlidersHorizontal aria-hidden="true" />,
};

interface DashboardShellProps {
  children: ReactNode;
  /** Determines the visible navigation set and the role label. */
  role?: AppRole;
  /** Authenticated user resolved from the HttpOnly session server-side. */
  user: AuthUser;
  /** Public farmer code shown in the farmer sidebar identity card. */
  farmerCode?: string | null;
  /** Photo URL for the farmer identity card; initials are shown without one. */
  farmerPhotoSrc?: string | null;
  /** Personal header notifications loaded server-side for the admin shell. */
  headerNotifications?: HeaderNotificationSummary;
  /** Platform display/branding/maintenance settings loaded server-side. */
  displaySettings?: DisplayRuntimeSettings | null;
}

export function DashboardShell({
  children,
  role = "workspace",
  user,
  farmerCode = null,
  farmerPhotoSrc = null,
  headerNotifications,
  displaySettings = null,
}: DashboardShellProps) {
  const pathname = usePathname();
  const { t, locale } = useTranslation();
  const { logout } = useLogout();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  const isAdmin = role === "admin";
  const isFarmer = role === "farmer";
  const canCollapse = isAdmin || isFarmer;
  const roleLabel = t(roleLabelKeys[role]);

  // Permission-gated destinations (staff area) are filtered against the
  // session permissions; the workspace preview is filtered by area access.
  const visibleItems = visibleRoleNavigation(
    role,
    user.roles,
    user.permissions ?? [],
  ).filter(
    (item) => role !== "workspace" || canAccessPath(item.href, user.roles),
  );

  const sections: SidebarNavSection[] =
    role === "admin"
      ? [
          {
            items: visibleAdminNavigation(
              user.roles,
              user.permissions,
            ).flatMap<SidebarNavItem>((section) => {
              if (section.titleKey === "admin.nav.main") {
                return section.items.map((item) => ({
                  href: item.href,
                  label: t(item.labelKey),
                  description: item.description,
                  icon: adminNavIcons[item.icon],
                  badge: item.planned ? t("admin.nav.soon") : undefined,
                }));
              }

              const settingsItem =
                section.titleKey === "admin.nav.administration"
                  ? section.items.find((i) => i.icon === "settings")
                  : undefined;
              const groupItems = settingsItem
                ? section.items.filter((i) => i.icon !== "settings")
                : section.items;

              const result: SidebarNavItem[] = [];
              if (groupItems.length > 0) {
                result.push({
                  label: t(section.titleKey),
                  icon: adminNavIcons[groupItems[0].icon],
                  children: groupItems.map((item) => ({
                    href: item.href,
                    label: t(item.labelKey),
                    description: item.description,
                    icon: adminNavIcons[item.icon],
                    badge: item.planned ? t("admin.nav.soon") : undefined,
                  })),
                });
              }

              if (settingsItem) {
                result.push({
                  href: settingsItem.href,
                  label: t(settingsItem.labelKey),
                  description: settingsItem.description,
                  icon: adminNavIcons[settingsItem.icon],
                  badge: settingsItem.planned ? t("admin.nav.soon") : undefined,
                });
              }

              return result;
            }),
          },
        ]
      : isFarmer
        ? farmerNavigation.map((section) => ({
            title: t(section.titleKey),
            items: section.items.map((item) => ({
              href: item.href,
              label: t(item.labelKey),
              icon: farmerNavIcons[item.icon],
              badge: item.planned ? t("farmer.nav.soon") : undefined,
              onSelect: item.action === "logout" ? () => void logout() : undefined,
            })),
          }))
        : [
            {
              title: t("nav.workspace"),
              items: visibleItems.map((item) => ({
                href: item.href,
                label: t(item.labelKey),
                icon: navIcons[item.icon],
              })),
            },
          ];

  const currentAdminItem = isAdmin ? findAdminNavigationItem(pathname) : null;
  const currentLabel = currentAdminItem
    ? t(currentAdminItem.item.labelKey)
    : t("nav.adminOverview");
  const breadcrumbItems: BreadcrumbItem[] = [
    { label: t("nav.admin"), href: "/admin" },
    ...(currentAdminItem && currentAdminItem.item.href !== "/admin"
      ? [{ label: t(currentAdminItem.section.titleKey) }, { label: currentLabel }]
      : [{ label: currentLabel }]),
  ];

  const userFooter = (
    <div className="flex items-center justify-between gap-2.5 rounded-control border border-line bg-canvas p-2.5 transition-colors hover:bg-line/40">
      <div className="flex min-w-0 items-center gap-2.5">
        <div className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-600 text-white">
          <UserIcon className="size-4.5" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-ink">
            {user.name}
          </p>
          <p className="truncate text-xs capitalize text-muted">{roleLabel}</p>
        </div>
      </div>
      <ChevronRight className="size-4 shrink-0 text-muted/60" />
    </div>
  );

  /** Farmer identity card: photo or initials, name and public farmer code. */
  const farmerIdentity = (
    <div className={cn("shrink-0", collapsed ? "px-1 pt-3" : "px-3 pt-3")}>
      <Link
        href="/farmer/profile"
        className={cn(
          "flex items-center gap-2.5 rounded-control border border-line bg-canvas transition-colors hover:bg-line/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600/50",
          collapsed ? "justify-center p-2" : "p-2.5",
        )}
      >
        <Avatar name={user.name} src={farmerPhotoSrc} size="md" />
        <div className={collapsed ? "sr-only" : "min-w-0"}>
          <p className="truncate text-sm font-semibold text-ink">
            {user.name}
          </p>
          <p className="truncate text-xs text-muted">
            {farmerCode ? `${t("farmer.nav.farmerId")} · ${farmerCode}` : roleLabel}
          </p>
        </div>
      </Link>
    </div>
  );

  const headerActions = (
    <>
      {isAdmin && !user.twoFactorEnabled && (
        <Tooltip
          content={`${t("auth.admin2fa.title")}: ${t("auth.admin2fa.description")}`}
          position="bottom"
        >
          <Link
            href="/admin/settings?tab=data_system"
            aria-label={t("auth.admin2fa.title")}
            className="inline-flex h-9 items-center gap-1.5 rounded-control border border-warning-200 bg-warning-50 px-2.5 text-xs font-semibold text-warning-700 transition-colors hover:bg-warning-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600/50"
          >
            <ShieldAlert
              className="size-4 shrink-0 text-warning-600"
              aria-hidden="true"
            />
            <span className="hidden md:inline">
              {locale === "ne" ? "2FA सेटअप" : "2FA Setup"}
            </span>
          </Link>
        </Tooltip>
      )}
      <LanguageSwitcher />
      {headerNotifications ? (
        <HeaderNotifications summary={headerNotifications} />
      ) : (
        <IconButton label={t("header.notifications")} disabled>
          <Bell aria-hidden="true" />
        </IconButton>
      )}
      {isAdmin || isFarmer ? (
        <ProfileMenu
          name={user.name}
          profileHref={isFarmer ? "/farmer/profile" : undefined}
        />
      ) : (
        <Avatar name={user.name} size="sm" className="hidden sm:inline-grid" />
      )}
    </>
  );

  const logoSrc = displaySettings?.has_company_logo ? "/api/photos/settings/logo" : null;
  const maintenanceActive = Boolean(displaySettings?.maintenance_mode);
  const maintenanceText =
    locale === "ne"
      ? displaySettings?.maintenance_message_ne ||
        "प्रणाली हाल मर्मत मोडमा छ। छिट्टै सेवा पुनः सञ्चालन हुनेछ।"
      : displaySettings?.maintenance_message_en ||
        "Platform maintenance mode is currently active.";

  return (
    <div className="min-h-dvh bg-canvas">
      <aside
        className={`fixed inset-y-0 left-0 z-40 hidden border-r border-line transition-[width] duration-200 lg:block ${
          canCollapse && collapsed ? "w-20" : "w-64"
        }`}
      >
        <Sidebar
          sections={sections}
          homeHref={isAdmin ? "/admin" : isFarmer ? "/farmer" : "/"}
          navLabel={t("nav.main")}
          identity={isFarmer ? farmerIdentity : undefined}
          /** The farmer identity card sits at the top and the header already
           * carries the language switcher, so no duplicate footer control. */
          footer={isFarmer ? undefined : userFooter}
          collapsed={canCollapse && collapsed}
          platformName={displaySettings?.platform_name}
          companyName={displaySettings?.company_name}
          logoSrc={logoSrc}
        />
      </aside>

      <div
        className={`transition-[padding] duration-200 ${
          canCollapse && collapsed ? "lg:pl-20" : "lg:pl-64"
        }`}
      >
        <AppHeader
          onMenuClick={() => setMobileOpen(true)}
          menuLabel={t("header.openNavigation")}
          showMenuButton={!isFarmer}
          onToggleSidebar={
            canCollapse ? () => setCollapsed((value) => !value) : undefined
          }
          sidebarCollapsed={collapsed}
          sidebarToggleLabel={
            collapsed ? t("header.expandSidebar") : t("header.collapseSidebar")
          }
          actions={headerActions}
        >
          {isAdmin ? (
            <>
              <Breadcrumbs
                items={breadcrumbItems}
                label={t("header.breadcrumb")}
                className="hidden sm:block"
              />
              <span className="truncate text-sm font-semibold text-ink sm:hidden">
                {currentLabel}
              </span>
            </>
          ) : isFarmer ? (
            <span className="truncate text-sm font-semibold text-ink">
              {locale === "ne" ? `नमस्ते, ${user.name}` : `Welcome, ${user.name}`}
            </span>
          ) : (
            <span className="truncate text-sm font-semibold text-ink">
              {locale === "ne" ? `नमस्ते, ${user.name}` : `Welcome, ${user.name}`}
            </span>
          )}
        </AppHeader>

        <main
          className={cn(
            "mx-auto w-full max-w-[1400px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8",
            isFarmer && "pb-24 lg:pb-8",
          )}
        >
          {maintenanceActive && (
            <Alert
              tone="warning"
              title={
                locale === "ne"
                  ? "मर्मत मोड सक्रिय (Maintenance Mode)"
                  : "Maintenance Mode Active"
              }
              className="mb-4"
            >
              {maintenanceText}
            </Alert>
          )}
          {children}
        </main>
      </div>

      {isFarmer && <FarmerBottomNav name={user.name} />}

      {!isFarmer && (
        <Dialog
          open={mobileOpen}
          onClose={() => setMobileOpen(false)}
          placement="start"
          label={t("nav.main")}
          bodyClassName="p-0"
          closeLabel={t("common.close")}
        >
          <Sidebar
            sections={sections}
            homeHref={isAdmin ? "/admin" : "/"}
            navLabel={t("nav.main")}
            onNavigate={() => setMobileOpen(false)}
            closeButton={
              <IconButton
                label={t("header.closeNavigation")}
                onClick={() => setMobileOpen(false)}
              >
                <X aria-hidden="true" />
              </IconButton>
            }
            footer={userFooter}
            platformName={displaySettings?.platform_name}
            companyName={displaySettings?.company_name}
            logoSrc={logoSrc}
          />
        </Dialog>
      )}
    </div>
  );
}
