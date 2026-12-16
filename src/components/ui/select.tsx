import { ChevronDown } from "lucide-react";
import type { ComponentProps } from "react";

import { fieldStyles } from "@/components/ui/input";
import { cn } from "@/utils/cn";

type SelectProps = ComponentProps<"select"> & { invalid?: boolean };

export function Select({ className, invalid = false, children, ...props }: SelectProps) {
  return (
    <div className="relative w-full">
      <select
        aria-invalid={invalid || undefined}
        className={fieldStyles({
          invalid,
          className: cn("min-h-10 appearance-none pr-9", className),
        })}
        {...props}
      >
        {children}
      </select>
      <ChevronDown
        aria-hidden="true"
        className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-subtle"
      />
    </div>
  );
}
