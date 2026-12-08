"use client";

import Link from "next/link";

import { Alert } from "@/components/ui/alert";
import { buttonStyles } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { useTranslation } from "@/hooks/use-translation";
import { formatBusinessDate } from "@/lib/i18n/format";

import { AdminDashboardAlerts } from "./admin-dashboard-alerts";
import { AdminDashboardSections } from "./admin-dashboard-sections";
import { AdminDashboardStats } from "./admin-dashboard-stats";
import type { AdminDashboardData } from "./types";

function PeriodFilter({ days }: { days: number }) {
  const { t } = useTranslation();
  const periods = [
    { days: 7, label: t("dash.period7"), href: "/admin" },
    { days: 30, label: t("dash.period30"), href: "/admin?days=30" },
  ] as const;

  return (
    <div
      role="group"
      aria-label={t("dash.periodFilter")}
      className="inline-flex rounded-lg border border-line bg-surface p-0.5"
    >
      {periods.map((period) => {
        const active = period.days === days;

        return (
          <Link
            key={period.days}
            href={period.href}
            aria-current={active ? "page" : undefined}
            className={buttonStyles({
              variant: active ? "secondary" : "ghost",
              size: "sm",
              className: active ? "shadow-none" : "",
            })}
          >
            {period.label}
          </Link>
        );
      })}
    </div>
  );
}

export function AdminDashboardView({ data }: { data: AdminDashboardData }) {
  const { locale, t } = useTranslation();
  const { period, periodMetrics, milk, feed } = data;
  const periodValues = [
    periodMetrics.farmersRegistered,
    periodMetrics.farmsCreated,
    periodMetrics.animalsRegistered,
  ];
  const periodIsEmpty =
    periodValues.some((value) => value !== null) &&
    periodValues.every((value) => value === 0) &&
    (milk?.records ?? 0) === 0 &&
    (feed?.recordsIncluded ?? 0) === 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("dash.admin.title")}
        description={t("dash.admin.description")}
        eyebrow={t("role.admin.title")}
        actions={
          <div className="flex flex-col items-start gap-2 sm:items-end">
            <PeriodFilter days={period.days} />
            <p className="text-[11px] text-muted">
              <span>{t("dash.reportingDate")}: </span>
              <time dateTime={period.reportingDate}>
                {formatBusinessDate(period.reportingDate, locale)}
              </time>
              <span className="mx-1.5" aria-hidden="true">
                ·
              </span>
              <span>
                {formatBusinessDate(period.from, locale, { dateStyle: "short" })}
                {" – "}
                {formatBusinessDate(period.to, locale, { dateStyle: "short" })}
              </span>
            </p>
          </div>
        }
      />

      <AdminDashboardStats data={data} />

      {periodIsEmpty && <Alert tone="info">{t("dash.overview.empty")}</Alert>}

      <AdminDashboardSections data={data} />
      <AdminDashboardAlerts data={data} />
    </div>
  );
}
