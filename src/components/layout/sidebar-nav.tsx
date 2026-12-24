"use client";

import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";

import { Tooltip } from "@/components/ui/tooltip";
import { cn } from "@/utils/cn";

export interface SidebarNavItem {
  /** Translated navigation label. */
  label: string;
  /** Optional plain-English tooltip shown on hover/focus. */
  description?: string;
  href?: string;
  icon?: ReactNode;
  children?: SidebarNavItem[];
  /** Optional short status such as "Soon" for a planned destination. */
  badge?: string;
  /** Client-side action (for example sign-out) rendered as a button. */
  onSelect?: () => void;
}

export interface SidebarNavSection {
  /** Optional translated section heading. */
  title?: string;
  items: SidebarNavItem[];
}

/**
 * Top-level overview links such as /admin must not stay active on every nested
 * admin page. Deeper links still stay active for their own child routes.
 */
export const isActiveRoute = (pathname: string, href: string): boolean => {
  if (pathname === href) return true;

  const segments = href.split("/").filter(Boolean);

  if (segments.length <= 1) return false;

  return pathname.startsWith(`${href}/`);
};

/** Create routes that belong to a list page rather than a sibling prefix. */
const NAV_PATH_ALIASES: Record<string, string> = {
  "/farmer/feed": "/farmer/feed/records",
  "/farmer/feed/create": "/farmer/feed/records",
};

export function canonicalizeNavPath(pathname: string): string {
  return NAV_PATH_ALIASES[pathname] ?? pathname;
}

export function collectNavHrefs(sections: readonly SidebarNavSection[]): string[] {
  return sections.flatMap((section) =>
    section.items.flatMap((item) => [
      ...(item.href ? [item.href] : []),
      ...(item.children ?? []).flatMap((child) => (child.href ? [child.href] : [])),
    ]),
  );
}

/** Prefer the longest matching nav href so sibling prefixes do not stay highlighted. */
export function isBestActiveRoute(
  pathname: string,
  href: string,
  hrefs: readonly string[],
): boolean {
  const path = canonicalizeNavPath(pathname);
  if (!isActiveRoute(path, href)) return false;

  return !hrefs.some(
    (other) =>
      other !== href && other.length > href.length && isActiveRoute(path, other),
  );
}

const itemBaseStyles =
  "relative flex items-center gap-3 px-4 h-10 min-h-[40px] text-[14px] font-normal leading-[40px] font-['Nunito',sans-serif] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/40 [&_svg]:size-4 [&_svg]:shrink-0";

const farmerItemBaseStyles =
  "relative mx-2 flex h-10 min-h-[40px] items-center gap-3 rounded-xl px-3 text-[14px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600/40 [&_svg]:size-4 [&_svg]:shrink-0";

function itemStyles(variant: "default" | "farmer") {
  return variant === "farmer" ? farmerItemBaseStyles : itemBaseStyles;
}

function activeStyles(isActive: boolean, variant: "default" | "farmer" = "default") {
  if (variant === "farmer") {
    return isActive
      ? "bg-brand-700 text-white shadow-sm"
      : "text-ink hover:bg-white hover:text-brand-800";
  }

  return isActive
    ? "bg-brand-50 text-brand-600 font-medium before:absolute before:left-0 before:top-0 before:bottom-0 before:w-1 before:bg-brand-600"
    : "text-ink hover:bg-canvas hover:text-ink";
}

interface SidebarGroupProps {
  item: SidebarNavItem;
  pathname: string;
  navHrefs: readonly string[];
  onNavigate?: () => void;
  collapsed?: boolean;
  variant?: "default" | "farmer";
  /** Only one group may be expanded at a time; the parent owns that state. */
  open: boolean;
  onToggle: () => void;
}

function SidebarGroup({
  item,
  pathname,
  navHrefs,
  onNavigate,
  collapsed = false,
  variant = "default",
  open,
  onToggle,
}: SidebarGroupProps) {
  const children = item.children ?? [];
  const activeHref = children.reduce<string | undefined>((best, child) => {
    const href = child.href;
    return href &&
      href.length > (best?.length ?? 0) &&
      isBestActiveRoute(pathname, href, navHrefs)
      ? href
      : best;
  }, undefined);

  return (
    <li>
      <Tooltip
        content={collapsed ? item.label : undefined}
        position="top"
        className="w-full"
      >
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={open}
          className={cn(
            itemStyles(variant),
            "w-full justify-between",
            collapsed && "justify-center px-2",
            variant === "farmer"
              ? open || activeHref
                ? "bg-white text-brand-800 shadow-sm"
                : "text-ink hover:bg-white"
              : open || activeHref
                ? "text-ink font-medium"
                : "text-ink hover:bg-canvas hover:text-ink",
          )}
        >
          <span className="flex min-w-0 items-center gap-3">
            {item.icon}
            <span className={collapsed ? "sr-only" : "truncate"}>{item.label}</span>
          </span>
          <ChevronDown
            aria-hidden="true"
            className={cn(
              "!size-3.5 text-subtle transition-transform",
              open && "rotate-180",
              collapsed && "hidden",
            )}
          />
        </button>
      </Tooltip>

      {open && !collapsed && (
        <ul className="space-y-0.5">
          {children.map((child) => {
            const active = Boolean(child.href && child.href === activeHref);

            return (
              <li key={child.label}>
                {child.href ? (
                  <Tooltip
                    content={child.description}
                    position="top"
                    className="w-full"
                  >
                    <Link
                      href={child.href}
                      onClick={onNavigate}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        variant === "farmer"
                          ? "relative mx-2 flex h-9 items-center gap-2 rounded-lg pl-8 pr-3 text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600/40"
                          : "relative flex w-full items-center gap-2 pl-7 pr-3 h-10 min-h-[40px] text-[14px] font-normal leading-[40px] font-['Nunito',sans-serif] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/40",
                        active
                          ? variant === "farmer"
                            ? "bg-brand-700 text-white"
                            : "bg-brand-50 text-brand-600 font-medium before:absolute before:left-0 before:top-0 before:bottom-0 before:w-1 before:bg-brand-600"
                          : variant === "farmer"
                            ? "text-ink hover:bg-white"
                            : "text-ink hover:bg-emerald-50/40 hover:text-ink",
                      )}
                    >
                      <span
                        aria-hidden="true"
                        className={cn(
                          "font-mono text-xs select-none",
                          active ? "text-brand-600" : "text-subtle",
                        )}
                      >
                        └
                      </span>
                      <span className="truncate">{child.label}</span>
                    </Link>
                  </Tooltip>
                ) : (
                  <span className="flex items-center gap-2 pl-7 pr-3 h-10 min-h-[40px] text-[14px] leading-[40px] text-subtle font-['Nunito',sans-serif]">
                    <span aria-hidden="true" className="font-mono text-xs text-subtle select-none">
                      └
                    </span>
                    <span className="truncate">{child.label}</span>
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </li>
  );
}

interface SidebarNavProps {
  sections: SidebarNavSection[];
  onNavigate?: () => void;
  /** Desktop icon-only mode; the mobile drawer always remains expanded. */
  collapsed?: boolean;
  className?: string;
  variant?: "default" | "farmer";
}

export function SidebarNav({
  sections,
  onNavigate,
  collapsed = false,
  className,
  variant = "default",
}: SidebarNavProps) {
  const pathname = usePathname();
  const navHrefs = collectNavHrefs(sections);

  /** Label of the group holding the current route, so it opens by default. */
  const activeGroupLabel =
    sections
      .flatMap((section) => section.items)
      .find((item) =>
        (item.children ?? []).some(
          (child) => child.href && isBestActiveRoute(pathname, child.href, navHrefs),
        ),
      )?.label ?? null;

  // `undefined` means "follow the active route"; a label means the user chose
  // it; `null` means the user closed every group.
  // The choice is remembered against the route it was made on, so navigating
  // re-anchors the sidebar to the new page's group without an effect.
  const [chosenGroup, setChosenGroup] = useState<{
    pathname: string;
    value: string | null;
  } | null>(null);
  const openGroup =
    chosenGroup && chosenGroup.pathname === pathname ? chosenGroup.value : undefined;
  const openLabel = openGroup === undefined ? activeGroupLabel : openGroup;

  return (
    <div className={cn("space-y-5", className)}>
      {sections.map((section, sectionIndex) => (
        <div key={section.title ?? `section-${sectionIndex}`}>
          {section.title && !collapsed && (
            <p
              className={cn(
                "mb-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted",
                variant === "farmer" ? "px-5" : "px-3 font-['Nunito',sans-serif]",
              )}
            >
              {section.title}
            </p>
          )}
          {collapsed && sectionIndex > 0 && (
            <div aria-hidden="true" className="mx-auto mb-2 h-px w-8 bg-line" />
          )}
          <ul className="space-y-0.5">
            {section.items.map((item) =>
              item.children && item.children.length > 0 ? (
                <SidebarGroup
                  key={item.label}
                  item={item}
                  pathname={pathname}
                  navHrefs={navHrefs}
                  onNavigate={onNavigate}
                  collapsed={collapsed}
                  variant={variant}
                  open={openLabel === item.label}
                  onToggle={() =>
                    setChosenGroup({
                      pathname,
                      value: openLabel === item.label ? null : item.label,
                    })
                  }
                />
              ) : (
                <li key={item.label}>
                  {item.onSelect ? (
                    <Tooltip
                      content={collapsed ? item.description || item.label : item.description}
                      position={sectionIndex === 0 ? "bottom" : "top"}
                      className="w-full"
                    >
                      <button
                        type="button"
                        onClick={item.onSelect}
                        className={cn(
                          itemStyles(variant),
                          "w-full text-left text-ink hover:bg-canvas hover:text-ink",
                          collapsed && "justify-center px-2",
                        )}
                      >
                        {item.icon}
                        <span className={collapsed ? "sr-only" : "truncate"}>
                          {item.label}
                        </span>
                      </button>
                    </Tooltip>
                  ) : item.href ? (
                    <Tooltip
                      content={collapsed ? item.description || item.label : item.description}
                      position={sectionIndex === 0 ? "bottom" : "top"}
                      className="w-full"
                    >
                      <Link
                        href={item.href}
                        onClick={onNavigate}
                        aria-current={
                          isBestActiveRoute(pathname, item.href, navHrefs) ? "page" : undefined
                        }
                        className={cn(
                          itemStyles(variant),
                          "w-full",
                          activeStyles(isBestActiveRoute(pathname, item.href, navHrefs), variant),
                          collapsed && "justify-center px-2",
                        )}
                      >
                        {item.icon}
                        <span className={collapsed ? "sr-only" : "truncate"}>
                          {item.label}
                        </span>
                      </Link>
                    </Tooltip>
                  ) : (
                    <span
                      aria-disabled="true"
                      title={
                        collapsed && item.badge
                          ? `${item.label} · ${item.badge}`
                          : undefined
                      }
                      className={cn(
                        itemStyles(variant),
                        "cursor-not-allowed text-muted opacity-60",
                        collapsed && "justify-center px-2",
                      )}
                    >
                      {item.icon}
                      <span className={collapsed ? "sr-only" : "min-w-0 flex-1 truncate"}>
                        {item.label}
                      </span>
                      {!collapsed && item.badge && (
                        <span className="shrink-0 rounded-full border border-line bg-canvas px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-subtle">
                          {item.badge}
                        </span>
                      )}
                    </span>
                  )}
                </li>
              ),
            )}
          </ul>
        </div>
      ))}
    </div>
  );
}
