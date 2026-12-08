import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { InfoHint } from "@/components/ui/tooltip";
import { cn } from "@/utils/cn";

interface PageHeaderProps {
  title: string;
  /** Optional plain-English explanation shown in a tooltip next to the title. */
  tooltip?: string;
  /** Translated supporting copy. */
  description?: string;
  /** Optional small uppercase label above the title. */
  eyebrow?: string;
  /** Renders a back link when supplied; label must be translated. */
  back?: { href: string; label: string };
  actions?: ReactNode;
  className?: string;
}

export function PageHeader({
  title,
  tooltip,
  description,
  eyebrow,
  back,
  actions,
  className,
}: PageHeaderProps) {
  return (
    <header
      className={cn(
        "flex flex-wrap items-start justify-between gap-4 border-b border-line pb-5",
        className,
      )}
    >
      <div className="min-w-0">
        {back && (
          <Link
            href={back.href}
            className="mb-2 inline-flex items-center gap-1.5 rounded text-xs font-medium text-muted transition-colors hover:text-brand-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600/40"
          >
            <ArrowLeft aria-hidden="true" className="size-3.5" />
            {back.label}
          </Link>
        )}
        {eyebrow && (
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-brand-600">
            {eyebrow}
          </p>
        )}
        <div className="mt-1.5 flex items-center gap-1.5">
          <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            {title}
          </h1>
          {(tooltip ?? description) && (
            <InfoHint text={tooltip ?? description ?? ""} position="bottom" />
          )}
        </div>
        {description && (
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
            {description}
          </p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2 pt-1">{actions}</div>}
    </header>
  );
}
