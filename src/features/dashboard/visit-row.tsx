"use client";

import { Badge } from "@/components/ui/badge";
import { useTranslation } from "@/hooks/use-translation";
import { formatDateTime } from "@/lib/i18n/format";

import { dashboardLabel, dashboardTone } from "./labels";
import type { FarmVisit } from "./types";

export function VisitRow({ visit }: { visit: FarmVisit }) {
  const { t, locale } = useTranslation();
  const title = visit.farm?.farm_name ?? visit.farmer?.full_name ?? `#${visit.id}`;

  return (
    <li className="px-5 py-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-ink">{title}</p>
          <p className="mt-0.5 text-xs text-muted">
            {[
              visit.farmer?.full_name,
              visit.visit_type && dashboardLabel(t, "visitType", visit.visit_type),
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {visit.visit_type && (
            <Badge tone="violet">
              {dashboardLabel(t, "visitType", visit.visit_type)}
            </Badge>
          )}
          {visit.status && (
            <Badge tone={dashboardTone(visit.status)}>
              {dashboardLabel(t, "visitStatus", visit.status)}
            </Badge>
          )}
        </div>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted">
        {visit.visit_date && <span>{formatDateTime(visit.visit_date, locale)}</span>}
        {visit.staff?.name && (
          <span>
            {t("dash.visit.staff")}: {visit.staff.name}
          </span>
        )}
      </div>
    </li>
  );
}
