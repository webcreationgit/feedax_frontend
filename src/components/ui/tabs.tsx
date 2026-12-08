"use client";

import { useRef, type KeyboardEvent } from "react";

import { cn } from "@/utils/cn";

export interface TabItem<T extends string = string> {
  id: T;
  label: string;
}

interface TabStripProps<T extends string> {
  items: readonly TabItem<T>[];
  value: T;
  onChange: (value: T) => void;
  /** Names the tab list for screen readers; tabs alone give no context. */
  ariaLabel: string;
  variant?: "pill" | "underline";
  className?: string;
}

const PILL_BASE = "shrink-0 rounded-xl border px-4 py-2.5 text-sm font-bold transition-colors";
const PILL_ACTIVE = "border-transparent bg-brand-600 text-white shadow-xs";
const PILL_IDLE = "border-line bg-surface text-muted hover:text-ink";

const UNDERLINE_BASE =
  "whitespace-nowrap border-b-2 px-4 py-2.5 text-sm font-medium transition-colors";
const UNDERLINE_ACTIVE = "border-brand-600 font-semibold text-brand-700";
const UNDERLINE_IDLE = "border-transparent text-muted hover:text-ink";

/**
 * One tab strip for the whole app.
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
  variant = "pill",
  className,
}: TabStripProps<T>) {
  const tabs = useRef<Array<HTMLButtonElement | null>>([]);
  const isPill = variant === "pill";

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
      className={cn(
        isPill ? "flex gap-2 overflow-x-auto pb-1" : "flex overflow-x-auto border-b border-line",
        className,
      )}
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
              isPill ? PILL_BASE : UNDERLINE_BASE,
              active
                ? isPill
                  ? PILL_ACTIVE
                  : UNDERLINE_ACTIVE
                : isPill
                  ? PILL_IDLE
                  : UNDERLINE_IDLE,
            )}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
