import { Upload } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";

import { cn } from "@/utils/cn";

type FileUploadProps = Omit<ComponentProps<"input">, "type"> & {
  /** Translated primary label. */
  label: string;
  /** Translated format or size hint. */
  hint?: string;
  icon?: ReactNode;
  className?: string;
};

export function FileUpload({
  label,
  hint,
  icon,
  className,
  disabled,
  id,
  ...props
}: FileUploadProps) {
  return (
    <label
      htmlFor={id}
      className={cn(
        "flex w-full cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-line-strong bg-canvas/50 px-4 py-6 text-center transition-colors hover:border-brand-300 hover:bg-brand-50/40 focus-within:border-brand-500 focus-within:ring-2 focus-within:ring-brand-500/20",
        disabled && "cursor-not-allowed opacity-60",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className="grid size-9 place-items-center rounded-full bg-surface text-brand-600 shadow-card [&_svg]:size-4"
      >
        {icon ?? <Upload />}
      </span>
      <span className="mt-1 text-sm font-medium text-ink">{label}</span>
      {hint && <span className="text-xs text-muted">{hint}</span>}
      <input id={id} type="file" disabled={disabled} className="sr-only" {...props} />
    </label>
  );
}
