import { Menu } from "lucide-react";
import type { ReactNode } from "react";

import { IconButton } from "@/components/ui/icon-button";
import { cn } from "@/utils/cn";

interface AppHeaderProps {
  onMenuClick: () => void;
  /** Accessible name for the mobile navigation trigger; translated. */
  menuLabel: string;
  /** Shells that use a mobile bottom bar hide the drawer trigger at `lg` down. */
  showMenuButton?: boolean;
  /** Desktop-only collapse control, enabled by shells with a collapsible rail. */
  onToggleSidebar?: () => void;
  sidebarCollapsed?: boolean;
  sidebarToggleLabel?: string;
  actions?: ReactNode;
  /** Optional breadcrumb or page context on the left. */
  children?: ReactNode;
  className?: string;
}

export function AppHeader({
  onMenuClick,
  menuLabel,
  showMenuButton = true,
  onToggleSidebar,
  sidebarCollapsed = false,
  sidebarToggleLabel,
  actions,
  children,
  className,
}: AppHeaderProps) {
  return (
    <header
      className={cn(
        "sticky top-0 z-30 border-b border-line bg-surface/95 backdrop-blur",
        className,
      )}
    >
      <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-2">
          {showMenuButton && (
            <IconButton label={menuLabel} onClick={onMenuClick} className="lg:hidden">
              <Menu aria-hidden="true" />
            </IconButton>
          )}
          {onToggleSidebar && sidebarToggleLabel && (
            <IconButton
              label={sidebarToggleLabel}
              onClick={onToggleSidebar}
              className="hidden lg:inline-flex"
              aria-pressed={sidebarCollapsed}
            >
              <Menu aria-hidden="true" />
            </IconButton>
          )}
          {children}
        </div>
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">{actions}</div>
      </div>
    </header>
  );
}
