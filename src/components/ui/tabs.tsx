"use client";

import Link from "next/link";
import { useRef, type KeyboardEvent, type ReactNode } from "react";

import { cn } from "@/utils/cn";

export interface TabItem<T extends string = string> {
  id: T;
  label: string;
  icon?: ReactNode;
}

export interface TabLinkItem {
  id: string;
  label: string;
  href: string;
  icon?: ReactNode;
}

interface TabStripProps<T extends string> {
  items: readonly TabItem<T>[];
  value: T;
  onChange: (value: T) => void;
  /** Names the tab list for screen readers; tabs alone give no context. */
  ariaLabel: string;
  /** Kept for backwards compatibility. All tabs use the same segmented style. */
  variant?: "pill" | "underline";
  className?: string;
}

export const TAB_BAR_CLASS =
  "flex w-full overflow-x-auto rounded-control border border-brand-800 bg-surface";

export const TAB_ITEM_BASE_CLASS =
  "inline-flex min-w-max flex-1 basis-0 shrink-0 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap border-r border-brand-800 px-4 py-2.5 text-center text-sm font-bold transition-colors last:border-r-0 focus-visible:relative focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-brand-900 disabled:cursor-not-allowed disabled:opacity-50";

export const TAB_ITEM_ACTIVE_CLASS = "bg-brand-800 text-white";
export const TAB_ITEM_IDLE_CLASS = "bg-surface text-brand-800 hover:bg-brand-50";

/**
 * One segmented tab strip for the whole app (dark FEEDAX brand-800 theme).
 *
 * Uses the WAI-ARIA tabs pattern: a roving tabindex means Tab moves into the
 * list once and the arrow keys move between tabs, which is what keyboard and
 * screen-reader users expect. Only the selected tab is in the tab order.
 */
export function TabStrip<T extends string>({
  items,
  value,
  onChange,
  ariaLabel,
  className,
}: TabStripProps<T>) {
  const tabs = useRef<Array<HTMLButtonElement | null>>([]);

  function selectAt(index: number) {
    const item = items[index];

    if (item === undefined) return;

    onChange(item.id);
    tabs.current[index]?.focus();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    switch (event.key) {
      case "ArrowRight":
      case "ArrowDown":
        event.preventDefault();
        selectAt((index + 1) % items.length);
        break;
      case "ArrowLeft":
      case "ArrowUp":
        event.preventDefault();
        selectAt((index - 1 + items.length) % items.length);
        break;
      case "Home":
        event.preventDefault();
        selectAt(0);
        break;
      case "End":
        event.preventDefault();
        selectAt(items.length - 1);
        break;
      default:
        break;
    }
  }

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn(TAB_BAR_CLASS, className)}
    >
      {items.map((item, index) => {
        const active = item.id === value;

        return (
          <button
            key={item.id}
            ref={(node) => {
              tabs.current[index] = node;
            }}
            type="button"
            role="tab"
            aria-selected={active}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(item.id)}
            onKeyDown={(event) => handleKeyDown(event, index)}
            className={cn(
              TAB_ITEM_BASE_CLASS,
              active ? TAB_ITEM_ACTIVE_CLASS : TAB_ITEM_IDLE_CLASS,
            )}
          >
            {item.icon}
            {item.label}
          </button>
        );
      })}
    </div>
  );
}

/**
 * URL-backed segmented tab strip sharing the exact same dark brand-800 theme
 * for server-filtered pages (such as Verification Queue, Product Catalog, and
 * Dashboard Period switchers).
 */
export function TabLinkStrip({
  items,
  activeId,
  ariaLabel,
  className,
}: {
  items: readonly TabLinkItem[];
  activeId: string;
  ariaLabel: string;
  className?: string;
}) {
  return (
    <nav aria-label={ariaLabel} className={cn(TAB_BAR_CLASS, className)}>
      {items.map((item) => {
        const active = item.id === activeId;

        return (
          <Link
            key={item.id}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              TAB_ITEM_BASE_CLASS,
              active ? TAB_ITEM_ACTIVE_CLASS : TAB_ITEM_IDLE_CLASS,
            )}
          >
            {item.icon}
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
