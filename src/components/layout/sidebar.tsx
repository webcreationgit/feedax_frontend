import Link from "next/link";
import type { ReactNode } from "react";

import { Logo } from "@/components/common/logo";
import { SidebarNav, type SidebarNavSection } from "@/components/layout/sidebar-nav";
import { cn } from "@/utils/cn";

interface SidebarProps {
  sections: SidebarNavSection[];
  /** Workspace home used by the logo; defaults to the public landing page. */
  homeHref?: string;
  /** Accessible name for the navigation landmark; translated. */
  navLabel: string;
  onNavigate?: () => void;
  /** Optional identity card shown under the branding (farmer name and ID). */
  identity?: ReactNode;
  /** Optional close control shown in the mobile drawer header. */
  closeButton?: ReactNode;
  footer?: ReactNode;
  /** Desktop icon-only rail. The mobile drawer always uses the full sidebar. */
  collapsed?: boolean;
  platformName?: string | null;
  companyName?: string | null;
  logoSrc?: string | null;
  className?: string;
}

export function Sidebar({
  sections,
  homeHref = "/",
  navLabel,
  onNavigate,
  identity,
  closeButton,
  footer,
  collapsed = false,
  platformName,
  companyName,
  logoSrc,
  className,
}: SidebarProps) {
  return (
    <div className={cn("flex h-full flex-col bg-surface", className)}>
      <div
        className={cn(
          "flex h-16 shrink-0 items-center gap-2 border-b border-line/60",
          collapsed ? "justify-center px-2" : "justify-between px-4",
        )}
      >
        <Link
          href={homeHref}
          aria-label={platformName ?? "FEEDAX – MERO KISAN"}
          className="min-w-0 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600/40 focus-visible:ring-offset-2"
        >
          <Logo
            compact={collapsed}
            platformName={platformName}
            companyName={companyName}
            logoSrc={logoSrc}
          />
        </Link>
        {closeButton}
      </div>

      {identity}

      <nav
        aria-label={navLabel}
        className={cn(
          "min-h-0 flex-1 overflow-y-auto pb-4 pt-2",
          collapsed ? "px-1" : "px-0",
        )}
      >
        <SidebarNav sections={sections} onNavigate={onNavigate} collapsed={collapsed} />
      </nav>

      {footer && !collapsed && (
        <div className="shrink-0 border-t border-line p-3">{footer}</div>
      )}
    </div>
  );
}
