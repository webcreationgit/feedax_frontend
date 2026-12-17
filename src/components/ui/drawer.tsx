"use client";

import { X } from "lucide-react";
import { useEffect, type ReactNode } from "react";

import { cn } from "@/utils/cn";

interface SlideDrawerProps {
  open: boolean;
  onClose: () => void;
  title: string;
  size?: "md" | "lg" | "xl";
  footer?: ReactNode;
  children: ReactNode;
}

const sizeClasses: Record<"md" | "lg" | "xl", string> = {
  md: "max-w-lg",
  lg: "max-w-2xl",
  xl: "max-w-4xl",
};

/** Right-aligned slide-over drawer matching the Restronp admin workspace. */
export function SlideDrawer({
  open,
  onClose,
  title,
  size = "xl",
  footer,
  children,
}: SlideDrawerProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/40 font-['Nunito',sans-serif]"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
      <div
        className={cn(
          "relative z-10 flex h-full w-full flex-col bg-surface shadow-2xl",
          sizeClasses[size],
        )}
      >
        <div className="flex items-center gap-3 border-b border-line px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="grid size-7 cursor-pointer place-items-center rounded text-muted transition-colors hover:bg-gray-100 hover:text-gray-800"
            aria-label="Close"
          >
            <X className="size-4" />
          </button>
          <h2 className="text-[15px] font-semibold text-ink">{title}</h2>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>

        {footer && (
          <div className="flex items-center justify-end gap-2.5 border-t border-line bg-surface px-6 py-3">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
