import { cn } from "@/utils/cn";

interface ProgressProps {
  /** Current value between 0 and max. */
  value: number;
  max?: number;
  /** Required accessible name for the progress bar. */
  label: string;
  className?: string;
}

export function Progress({ value, max = 100, label, className }: ProgressProps) {
  const percentage = Math.min(100, Math.max(0, (value / max) * 100));

  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={max}
      className={cn(
        "h-2 w-full overflow-hidden rounded-full bg-canvas ring-1 ring-inset ring-line",
        className,
      )}
    >
      <div
        className="h-full rounded-full bg-brand-600 transition-[width]"
        style={{ width: `${percentage}%` }}
      />
    </div>
  );
}
