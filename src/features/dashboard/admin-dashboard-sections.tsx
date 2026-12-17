"use client";

import type { ReactNode } from "react";

import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { useTranslation } from "@/hooks/use-translation";
import { formatNumber } from "@/lib/i18n/format";

import { MiniMetric, Panel, UnavailableValue } from "./dashboard-ui";
import type {
  AdminDashboardData,
  AdminFeedSummary,
  AdminMilkSummary,
  AdminStaffSummary,
  StaffActivityRow,
} from "./types";

type MetricFormat = "number" | "litres" | "percent";

interface OverviewMetric {
  label: string;
  value: number | null;
  format?: MetricFormat;
}

function MetricValue({
  value,
  format = "number",
}: {
  value: number | null;
  format?: MetricFormat;
}) {
  const { locale } = useTranslation();

  if (value === null) return <UnavailableValue />;

  if (format === "percent") {
    return `${formatNumber(value, locale, { maximumFractionDigits: 1 })}%`;
  }

  const formatted = formatNumber(value, locale, {
    maximumFractionDigits: format === "litres" ? 2 : 0,
  });

  return format === "litres" ? `${formatted} L` : formatted;
}

function MetricPanel({
  title,
  metrics,
  children,
}: {
  title: string;
  metrics: OverviewMetric[];
  children?: ReactNode;
}) {
  const available = metrics.some((metric) => metric.value !== null);

  return (
    <Panel title={title}>
      {available ? (
        <>
          <div className="grid grid-cols-2 gap-2 p-4 sm:grid-cols-3">
            {metrics.map((metric) => (
              <MiniMetric key={metric.label} label={metric.label}>
                <MetricValue value={metric.value} format={metric.format} />
              </MiniMetric>
            ))}
          </div>
          {children}
        </>
      ) : (
        <div className="px-5 py-6">
          <UnavailableValue />
        </div>
      )}
    </Panel>
  );
}

function MilkSection({ milk }: { milk: AdminMilkSummary | null }) {
  const { t } = useTranslation();

  return (
    <MetricPanel
      title={t("dash.milk.title")}
      metrics={[
        {
          label: t("dash.milk.total"),
          value: milk?.totalLitres ?? null,
          format: "litres",
        },
        {
          label: t("dash.milk.records"),
          value: milk?.records ?? null,
        },
        {
          label: t("dash.milk.coverage"),
          value: milk?.coveragePct ?? null,
          format: "percent",
        },
        {
          label: t("dash.milk.missingDays"),
          value: milk?.missingDays ?? null,
        },
        {
          label: t("dash.milk.farmsReporting"),
          value: milk?.farmsReporting ?? null,
        },
      ]}
    />
  );
}

function FeedSection({ feed }: { feed: AdminFeedSummary | null }) {
  const { locale, t } = useTranslation();
  const unitEntries = Object.entries(feed?.totalsByBaseUnit ?? {});

  return (
    <MetricPanel
      title={t("dash.feed.title")}
      metrics={[
        {
          label: t("dash.feed.records"),
          value: feed?.recordsIncluded ?? null,
        },
        {
          label: t("dash.feed.excluded"),
          value: feed?.recordsExcluded ?? null,
        },
        {
          label: t("dash.feed.groups"),
          value: feed?.groups ?? null,
        },
      ]}
    >
      <div className="border-t border-line px-4 py-3">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">
          {t("dash.feed.units")}
        </p>
        {unitEntries.length === 0 ? (
          <p className="mt-1.5 text-xs text-muted">{t("dash.feed.noUnits")}</p>
        ) : (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {unitEntries.map(([unit, quantity]) => (
              <Badge key={unit} tone="neutral">
                {formatNumber(quantity, locale, { maximumFractionDigits: 2 })} {unit}
              </Badge>
            ))}
          </div>
        )}
      </div>
    </MetricPanel>
  );
}

function StaffActivityItem({ row }: { row: StaffActivityRow }) {
  const { locale, t } = useTranslation();

  return (
    <li className="px-5 py-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-ink">
            {row.staff_name ?? row.employee_code}
          </p>
          <p className="mt-0.5 font-mono text-[11px] text-muted">{row.employee_code}</p>
        </div>
        {row.followups_overdue_now > 0 && (
          <Badge tone="danger">
            {t("dash.staffActivity.overdue")}:{" "}
            {formatNumber(row.followups_overdue_now, locale)}
          </Badge>
        )}
      </div>
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted">
        <span>
          {t("dash.staffActivity.visits")}: {formatNumber(row.visits, locale)}
        </span>
        <span>
          {t("dash.staffActivity.completed")}:{" "}
          {formatNumber(row.completed_visits, locale)}
        </span>
        <span>
          {t("dash.staffActivity.open")}: {formatNumber(row.followups_open, locale)}
        </span>
      </div>
    </li>
  );
}

function StaffSection({
  summary,
  rows,
  activeStaff,
}: {
  summary: AdminStaffSummary | null;
  rows: StaffActivityRow[] | null;
  activeStaff: number | null;
}) {
  const { locale, t } = useTranslation();
  const visibleRows = rows?.slice(0, 5) ?? null;

  return (
    <Panel
      title={t("dash.staffActivity.title")}
      action={
        rows ? <Badge tone="info">{formatNumber(rows.length, locale)}</Badge> : undefined
      }
    >
      {!summary ? (
        <div className="px-5 py-6">
          <UnavailableValue />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-2 p-4 sm:grid-cols-3 lg:grid-cols-6">
            <MiniMetric label={t("dash.staff.active")}>
              <MetricValue value={activeStaff} />
            </MiniMetric>
            <MiniMetric label={t("dash.staff.inScope")}>
              <MetricValue value={summary.staffInScope} />
            </MiniMetric>
            <MiniMetric label={t("dash.staffActivity.visits")}>
              <MetricValue value={summary.visits} />
            </MiniMetric>
            <MiniMetric label={t("dash.staffActivity.completed")}>
              <MetricValue value={summary.completedVisits} />
            </MiniMetric>
            <MiniMetric label={t("dash.staff.farmersServed")}>
              <MetricValue value={summary.farmersServed} />
            </MiniMetric>
            <MiniMetric label={t("dash.staffActivity.overdue")}>
              <MetricValue value={summary.followupsOverdueNow} />
            </MiniMetric>
          </div>

          {!visibleRows || visibleRows.length === 0 ? (
            <div className="border-t border-line">
              <EmptyState compact title={t("dash.staffActivity.empty")} />
            </div>
          ) : (
            <ul className="divide-y divide-line border-t border-line">
              {visibleRows.map((row) => (
                <StaffActivityItem key={row.employee_code} row={row} />
              ))}
            </ul>
          )}
        </>
      )}
    </Panel>
  );
}

export function AdminDashboardSections({ data }: { data: AdminDashboardData }) {
  const { t } = useTranslation();
  const { periodMetrics, metrics } = data;

  return (
    <div className="space-y-4">
      <div className="grid gap-4 xl:grid-cols-2">
        <MetricPanel
          title={t("dash.farmers.title")}
          metrics={[
            {
              label: t("dash.farmers.total"),
              value: metrics.totalFarmers,
            },
            {
              label: t("dash.farmers.active"),
              value: metrics.activeFarmers,
            },
            {
              label: t("dash.farmers.new"),
              value: periodMetrics.farmersRegistered,
            },
          ]}
        />
        <MetricPanel
          title={t("dash.livestock.title")}
          metrics={[
            {
              label: t("dash.livestock.total"),
              value: metrics.totalAnimals,
            },
            {
              label: t("dash.livestock.active"),
              value: metrics.activeAnimals,
            },
            {
              label: t("dash.livestock.new"),
              value: periodMetrics.animalsRegistered,
            },
          ]}
        />
        <MilkSection milk={data.milk} />
        <FeedSection feed={data.feed} />
      </div>

      <StaffSection
        summary={data.staff?.summary ?? null}
        rows={data.staff?.rows ?? null}
        activeStaff={metrics.activeStaff}
      />
    </div>
  );
}
