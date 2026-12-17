"use client";

import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";

import {
  buttonStyles,
  type ButtonSize,
  type ButtonVariant,
} from "@/components/ui/button";
import { cn } from "@/utils/cn";

export interface DropdownMenuItem {
  id?: string | number;
  label: string;
  /** Optional second line, used by informational menus such as notifications. */
  description?: string;
  icon?: ReactNode;
  href?: string;
  onSelect?: () => void;
  disabled?: boolean;
  tone?: "default" | "danger";
}

export type DropdownMenuEntry = DropdownMenuItem | { separator: true };

interface DropdownMenuProps {
  /** Accessible trigger name; also used as visible text unless iconOnly. */
  triggerLabel: string;
  entries: DropdownMenuEntry[];
  triggerIcon?: ReactNode;
  iconOnly?: boolean;
  variant?: ButtonVariant;
  size?: ButtonSize;
  align?: "start" | "end";
  className?: string;
  panelClassName?: string;
}

export function DropdownMenu({
  triggerLabel,
  entries,
  triggerIcon,
  iconOnly = false,
  variant = "secondary",
  size = "md",
  align = "end",
  className,
  panelClassName,
}: DropdownMenuProps) {
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (!wrapperRef.current?.contains(event.target as Node)) setOpen(false);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    const firstItem = menuRef.current?.querySelector<HTMLElement>(
      '[role="menuitem"]:not([aria-disabled="true"])',
    );
    firstItem?.focus();

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const moveFocus = (direction: 1 | -1) => {
    const items = Array.from(
      menuRef.current?.querySelectorAll<HTMLElement>(
        '[role="menuitem"]:not([aria-disabled="true"])',
      ) ?? [],
    );

    if (items.length === 0) return;

    const currentIndex = items.indexOf(document.activeElement as HTMLElement);
    const nextIndex =
      currentIndex === -1 ? 0 : (currentIndex + direction + items.length) % items.length;

    items[nextIndex]?.focus();
  };

  return (
    <div ref={wrapperRef} className={cn("relative inline-flex", className)}>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={iconOnly ? triggerLabel : undefined}
        className={buttonStyles({
          variant,
          size: iconOnly ? "icon" : size,
        })}
      >
        {triggerIcon}
        {!iconOnly && <span>{triggerLabel}</span>}
        {!iconOnly && (
          <ChevronDown
            aria-hidden="true"
            className={cn("size-3.5 transition-transform", open && "rotate-180")}
          />
        )}
      </button>

      {open && (
        <div
          ref={menuRef}
          role="menu"
          aria-label={triggerLabel}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown") {
              event.preventDefault();
              moveFocus(1);
            }
            if (event.key === "ArrowUp") {
              event.preventDefault();
              moveFocus(-1);
            }
          }}
          className={cn(
            "absolute top-full z-50 mt-2 w-52 rounded-xl border border-line bg-surface p-1 shadow-elevated",
            align === "end" ? "right-0" : "left-0",
            panelClassName,
          )}
        >
          {entries.map((entry, index) => {
            if ("separator" in entry) {
              return (
                <div
                  key={`separator-${index}`}
                  role="separator"
                  className="my-1 h-px bg-line"
                />
              );
            }

            const itemClassName = cn(
              "flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-sm font-medium transition-colors focus:outline-none focus-visible:bg-canvas",
              entry.disabled && "pointer-events-none opacity-50",
              entry.tone === "danger"
                ? "text-danger-700 hover:bg-danger-50"
                : "text-ink hover:bg-canvas",
              "[&_svg]:size-4 [&_svg]:shrink-0",
            );

            if (entry.href && !entry.disabled) {
              return (
                <Link
                  key={entry.id ?? `${entry.label}-${index}`}
                  href={entry.href}
                  role="menuitem"
                  tabIndex={-1}
                  className={itemClassName}
                  onClick={() => setOpen(false)}
                >
                  {entry.icon}
                  <span className="min-w-0">
                    <span className="block truncate">{entry.label}</span>
                    {entry.description && (
                      <span className="mt-0.5 block text-xs font-normal leading-snug text-muted">
                        {entry.description}
                      </span>
                    )}
                  </span>
                </Link>
              );
            }

            return (
              <button
                key={entry.id ?? `${entry.label}-${index}`}
                type="button"
                role="menuitem"
                tabIndex={-1}
                aria-disabled={entry.disabled || undefined}
                disabled={entry.disabled}
                onClick={() => {
                  setOpen(false);
                  entry.onSelect?.();
                }}
                className={itemClassName}
              >
                {entry.icon}
                <span className="min-w-0">
                  <span className="block truncate">{entry.label}</span>
                  {entry.description && (
                    <span className="mt-0.5 block text-left text-xs font-normal leading-snug text-muted">
                      {entry.description}
                    </span>
                  )}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
