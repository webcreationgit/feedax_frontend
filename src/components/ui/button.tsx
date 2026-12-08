import type { ComponentProps } from "react";

import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/utils/cn";

export type ButtonVariant =
  "primary" | "secondary" | "outline" | "ghost" | "danger" | "dangerSoft";

export type ButtonSize = "sm" | "md" | "lg" | "icon";

const baseStyles =
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-control font-semibold transition-[background-color,border-color,box-shadow] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600/50 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4";

const variantStyles: Record<ButtonVariant, string> = {
  primary:
    "bg-brand-600 text-white shadow-card hover:bg-brand-700 active:bg-brand-800",
  secondary:
    "border border-line bg-surface text-ink shadow-card hover:border-line-strong hover:bg-canvas",
  outline:
    "border border-brand-200 bg-surface text-brand-700 hover:border-brand-300 hover:bg-brand-50",
  ghost: "text-muted hover:bg-canvas hover:text-ink",
  danger: "bg-danger-600 text-white shadow-card hover:bg-danger-700",
  dangerSoft: "border border-danger-200 bg-danger-50 text-danger-700 hover:bg-danger-100",
};

const sizeStyles: Record<ButtonSize, string> = {
  sm: "min-h-8 px-3 py-1 text-xs",
  md: "min-h-10 px-4 py-1.5 text-sm",
  lg: "min-h-11 px-6 py-2 text-sm",
  icon: "p-0",
};

interface ButtonStyleOptions {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
}

/** Shared classes so links and buttons look identical. */
export function buttonStyles({
  variant = "primary",
  size = "md",
  className,
}: ButtonStyleOptions = {}) {
  return cn(baseStyles, variantStyles[variant], sizeStyles[size], className);
}

type ButtonProps = ComponentProps<"button"> &
  ButtonStyleOptions & {
    /** Shows a spinner and blocks repeated submissions. */
    loading?: boolean;
  };

export function Button({
  variant = "primary",
  size = "md",
  className,
  loading = false,
  disabled,
  type = "button",
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={buttonStyles({ variant, size, className })}
      {...props}
    >
      {loading && <Spinner className="size-4" />}
      {children}
    </button>
  );
}
