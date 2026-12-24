"use client";

import { X } from "lucide-react";
import { useEffect, useId, useRef, type ReactNode } from "react";

import { cn } from "@/utils/cn";

type DialogSize = "sm" | "md" | "lg";
type DialogPlacement = "center" | "start" | "bottom";

const sizeStyles: Record<DialogSize, string> = {
  sm: "max-w-sm",
  md: "max-w-lg",
  lg: "max-w-2xl",
};

interface DialogProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
  /** Accessible name when no visible title is rendered. */
  label?: string;
  children: ReactNode;
  footer?: ReactNode;
  size?: DialogSize;
  /**
   * "start" renders a left-side sheet used for mobile navigation; "bottom"
   * renders a bottom sheet used by the farmer "More" menu.
   */
  placement?: DialogPlacement;
  closeLabel?: string;
  /** Override the default `px-5 py-4` content padding, e.g. for drawers. */
  bodyClassName?: string;
  className?: string;
}

/**
 * Native <dialog> modal: the platform provides focus trapping, Escape
 * handling and top-layer rendering, so no custom focus-trap code is needed.
 */
export function Dialog({
  open,
  onClose,
  title,
  description,
  label,
  children,
  footer,
  size = "md",
  placement = "center",
  closeLabel = "Close",
  bodyClassName,
  className,
}: DialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();
  const isDrawer = placement === "start";
  const isBottomSheet = placement === "bottom";

  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={title ? titleId : undefined}
      aria-describedby={description ? descriptionId : undefined}
      aria-label={!title ? label : undefined}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className={cn(
        "border border-line bg-surface p-0 text-ink shadow-elevated backdrop:bg-ink/40",
        isDrawer
          ? "m-0 mr-auto h-dvh max-h-dvh w-72 max-w-[85vw] rounded-none rounded-r-xl"
          : isBottomSheet
            ? "m-0 mt-auto h-auto max-h-[85dvh] w-full max-w-none rounded-none rounded-t-2xl"
            : cn("m-auto w-[calc(100%-2rem)] rounded-[var(--radius-dialog)]", sizeStyles[size]),
        className,
      )}
    >
      <div
        className={cn("flex flex-col", isDrawer ? "h-full max-h-none" : "max-h-[85dvh]")}
      >
        {(title || description) && (
          <div className="flex items-start justify-between gap-3 border-b border-line px-5 py-4">
            <div className="min-w-0">
              {title && (
                <h2 id={titleId} className="text-base font-semibold text-ink">
                  {title}
                </h2>
              )}
              {description && (
                <p id={descriptionId} className="mt-1 text-xs leading-relaxed text-muted">
                  {description}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={closeLabel}
              className="grid size-8 shrink-0 place-items-center rounded-md text-muted transition-colors hover:bg-canvas hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600/40"
            >
              <X aria-hidden="true" className="size-4" />
            </button>
          </div>
        )}

        <div
          className={cn("min-h-0 flex-1 overflow-y-auto", bodyClassName ?? "px-5 py-4")}
        >
          {children}
        </div>

        {footer && (
          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line px-5 py-3">
            {footer}
          </div>
        )}
      </div>
    </dialog>
  );
}
