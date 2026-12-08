"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";

import { Card } from "@/components/ui/card";
import { useTranslation } from "@/hooks/use-translation";
import type { TranslationKey } from "@/lib/i18n";
import { formatBusinessDate, formatDateTime } from "@/lib/i18n/format";

export interface AdminDashboardRecents {
  farmers: Array<{ code: string; name: string; at: string | null }>;
  farms: Array<{ code: string; name: string; at: string | null }>;
  visits: Array<{ id: number; label: string; at: string | null; status: string | null }>;
  followups: Array<{ id: number; label: string; at: string | null; status: string | null }>;
}

const groups: Array<{
  key: keyof AdminDashboardRecents;
  titleKey: TranslationKey;
  href: string;
}> = [
  { key: "farmers", titleKey: "dash.recents.farmers", href: "/admin/farmers" },
  { key: "farms", titleKey: "dash.recents.farms", href: "/admin/farms" },
  { key: "visits", titleKey: "dash.recents.visits", href: "/admin/visits" },
  { key: "followups", titleKey: "dash.recents.followups", href: "/admin/followups" },
];

export function AdminDashboardRecents({ recents }: { recents: AdminDashboardRecents }) {
  const { t, locale } = useTranslation();

  const empty = groups.every((group) => recents[group.key].length === 0);
  if (empty) return null;

  return (
    <Card className="space-y-4">
      <h2 className="text-sm font-semibold text-ink">{t("dash.recents.title")}</h2>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {groups.map((group) => {
          const rows = recents[group.key];
          return (
            <div key={group.key} className="min-w-0">
              <div className="mb-2 flex items-center justify-between gap-2">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-muted">
                  {t(group.titleKey)}
                </h3>
                <Link
                  href={group.href}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand-700 hover:underline"
                >
                  {t("dash.recents.viewAll")}
                  <ArrowRight aria-hidden="true" className="size-3" />
                </Link>
              </div>
              {rows.length === 0 ? (
                <p className="text-xs text-muted">{t("dash.recents.empty")}</p>
              ) : (
                <ul className="space-y-1.5">
                  {rows.map((row) => {
                    const label = "name" in row ? row.name : row.label;
                    const href =
                      "code" in row
                        ? `${group.href}/${encodeURIComponent(row.code)}`
                        : `${group.href}/${row.id}`;
                    const date = row.at
                      ? row.at.length <= 10
                        ? formatBusinessDate(row.at, locale)
                        : formatDateTime(row.at, locale)
                      : null;

                    return (
                      <li key={href}>
                        <Link
                          href={href}
                          className="block truncate text-xs font-medium text-ink hover:text-brand-700"
                        >
                          {label}
                        </Link>
                        <p className="truncate text-[11px] text-muted">
                          {["status" in row ? row.status : null, date]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          );
        })}
      </div>
    </Card>
  );
}
