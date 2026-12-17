import type { ComponentProps } from "react";

import { buttonStyles, type ButtonVariant } from "@/components/ui/button";
import { Tooltip, type TooltipPosition } from "@/components/ui/tooltip";
import { cn } from "@/utils/cn";

type IconButtonProps = Omit<ComponentProps<"button">, "aria-label"> & {
  /** Required accessible name; icon-only buttons have no visible text. */
  label: string;
  variant?: ButtonVariant;
  size?: "sm" | "md";
  tooltipPosition?: TooltipPosition;
  className?: string;
};

const sizeStyles = {
  sm: "size-8",
  md: "size-9",
} as const;

export function IconButton({
  label,
  variant = "ghost",
  size = "md",
  tooltipPosition = "bottom",
  className,
  type = "button",
  ...props
}: IconButtonProps) {
  return (
    <Tooltip content={label} position={tooltipPosition}>
      <button
        type={type}
        aria-label={label}
        className={cn(
          buttonStyles({ variant, size: "icon" }),
          sizeStyles[size],
          className,
        )}
        {...props}
      />
    </Tooltip>
  );
}
