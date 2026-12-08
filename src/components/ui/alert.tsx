import { AlertCircle, AlertTriangle, CheckCircle2, Info } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/utils/cn";

export type AlertTone = "info" | "success" | "warning" | "danger";

const toneStyles: Record<
  AlertTone,
  { wrapper: string; title: string; body: string; icon: typeof Info }
> = {
  info: {
    wrapper: "border-info-200 bg-info-50",
    title: "text-info-700",
    body: "text-info-700/85",
    icon: Info,
  },
  success: {
    wrapper: "border-brand-200 bg-brand-50",
    title: "text-brand-800",
    body: "text-brand-800/85",
    icon: CheckCircle2,
  },
  warning: {
    wrapper: "border-warning-200 bg-warning-50",
    title: "text-warning-700",
    body: "text-warning-700/85",
    icon: AlertTriangle,
  },
  danger: {
    wrapper: "border-danger-200 bg-danger-50",
    title: "text-danger-700",
    body: "text-danger-800/85",
    icon: AlertCircle,
  },
};

interface AlertProps {
  tone?: AlertTone;
  title?: string;
  children?: ReactNode;
  /** Right-aligned action, e.g. a retry button. */
  action?: ReactNode;
  className?: string;
}

export function Alert({ tone = "info", title, children, action, className }: AlertProps) {
  const styles = toneStyles[tone];
  const Icon = styles.icon;

  return (
    <div
      role={tone === "danger" ? "alert" : "status"}
      className={cn(
        "flex flex-wrap items-center gap-3 rounded-control border px-3 py-2.5",
        styles.wrapper,
        className,
      )}
    >
      <Icon aria-hidden="true" className={cn("size-4 shrink-0", styles.title)} />
      <div className="min-w-0 flex-1">
        {title && <p className={cn("text-sm font-semibold", styles.title)}>{title}</p>}
        {children && (
          <div className={cn("text-xs leading-relaxed", styles.body)}>{children}</div>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
