"use client";

import type { ReactNode } from "react";

import { Card } from "@/components/ui/card";
import { useTranslation } from "@/hooks/use-translation";
import { cn } from "@/utils/cn";

export function UnavailableValue() {
  const { t } = useTranslation();

  return <span className="text-xs font-medium text-muted">{t("dash.unavailable")}</span>;
}

export function Panel({
  title,
  action,
  children,
  className,
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Card padded={false} className={cn("overflow-hidden", className)}>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-5 py-3.5">
        <h2 className="text-sm font-semibold text-ink">{title}</h2>
        {action}
      </div>
      {children}
    </Card>
  );
}

export function MiniMetric({
  label,
  children,
  hint,
}: {
  label: string;
  children: ReactNode;
  hint?: ReactNode;
}) {
  return (
    <div className="min-w-0 rounded-control border border-line/70 bg-canvas px-3 py-2.5">
      <p className="truncate text-[11px] font-medium uppercase tracking-wide text-muted">
        {label}
      </p>
      <div className="mt-1 truncate text-sm font-bold text-ink">{children}</div>
      {hint && <p className="mt-0.5 truncate text-[11px] text-muted">{hint}</p>}
    </div>
  );
}
