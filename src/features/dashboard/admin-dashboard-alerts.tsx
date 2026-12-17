"use client";

import { History } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { useTranslation } from "@/hooks/use-translation";
import { formatDateTime, formatNumber } from "@/lib/i18n/format";

import { dashboardLabel, dashboardTone } from "./labels";
import { MiniMetric, Panel, UnavailableValue } from "./dashboard-ui";
import type { AdminDashboardData, DataQualityFlag } from "./types";

function FlagRow({ flag }: { flag: DataQualityFlag }) {
  const { t, locale } = useTranslation();

  return (
    <li className="flex flex-wrap items-start justify-between gap-2 px-5 py-3">
      <div className="min-w-0">
        <p className="text-sm font-semibold text-ink">
          {dashboardLabel(t, "flagType", flag.flag_type)}
        </p>
        {flag.created_at && (
          <p className="mt-0.5 text-[11px] text-muted">
            {t("dash.flag.detected")}: {formatDateTime(flag.created_at, locale)}
          </p>
        )}
      </div>
      <Badge tone={dashboardTone(flag.severity)}>
        {dashboardLabel(t, "severity", flag.severity)}
      </Badge>
    </li>
  );
}

function AlertMetric({ label, value }: { label: string; value: number | null }) {
  const { locale } = useTranslation();

  return (
    <MiniMetric label={label}>
      {value === null ? <UnavailableValue /> : formatNumber(value, locale)}
    </MiniMetric>
  );
}

export function AdminDashboardAlerts({ data }: { data: AdminDashboardData }) {
  const { locale, t } = useTranslation();
  const pending = data.metrics.pendingFollowups;
  const overdue = data.staff?.summary.followupsOverdueNow ?? null;
  const flags = data.metrics.openFlags;
  const alertsAvailable = pending !== null || overdue !== null || flags !== null;
  const alertsEmpty = pending === 0 && overdue === 0 && flags === 0;

  return (
    <div className="space-y-4">
      <div className="grid gap-4 xl:grid-cols-2">
        <Panel title={t("dash.alerts.title")}>
          {!alertsAvailable ? (
            <div className="px-5 py-6">
              <UnavailableValue />
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-2 p-4 sm:grid-cols-3">
                <AlertMetric label={t("dash.alerts.pending")} value={pending} />
                <AlertMetric label={t("dash.alerts.overdue")} value={overdue} />
                <AlertMetric label={t("dash.alerts.flags")} value={flags} />
              </div>
              {alertsEmpty && (
                <div className="border-t border-line">
                  <EmptyState compact title={t("dash.alerts.empty")} />
                </div>
              )}
            </>
          )}
        </Panel>

        <Panel title={t("dash.recent.title")}>
          <EmptyState compact icon={<History />} title={t("dash.recent.unavailable")} />
        </Panel>
      </div>

      <Panel
        title={t("dash.flags.title")}
        action={
          data.flags ? (
            <Badge tone="info">{formatNumber(data.flags.length, locale)}</Badge>
          ) : undefined
        }
      >
        {!data.flags ? (
          <div className="px-5 py-6">
            <UnavailableValue />
          </div>
        ) : data.flags.length === 0 ? (
          <EmptyState compact title={t("dash.flags.empty")} />
        ) : (
          <ul className="divide-y divide-line">
            {data.flags.map((flag) => (
              <FlagRow key={flag.id} flag={flag} />
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
