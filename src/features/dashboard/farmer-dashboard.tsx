"use client";

import {
  Baby,
  CalendarClock,
  ChevronRight,
  ClipboardList,
  HeartPulse,
  Milk,
  PlusCircle,
  Sprout,
  Stethoscope,
  Syringe,
  Warehouse,
} from "lucide-react";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { StatCard } from "@/components/ui/stat-card";
import { useTranslation } from "@/hooks/use-translation";
import { formatBusinessDate, formatNumber } from "@/lib/i18n/format";

import { MiniMetric, Panel, UnavailableValue } from "./dashboard-ui";
import { dashboardLabel, dashboardTone } from "./labels";
import { farmerTotals } from "./summary";
import type { FarmerDashboardData, FarmerFarmSummary } from "./types";

function FarmCard({ row }: { row: FarmerFarmSummary }) {
  const { t, locale } = useTranslation();
  const { farm, animals, milk, feed } = row;

  const milkHint = milk
    ? `${formatNumber(milk.recorded_days, locale)} ${t("dash.farm.recordedDays")}`
    : null;

  return (
    <Card className="flex h-full flex-col justify-between">
      <div>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <Link
              href={`/farmer/farms/${encodeURIComponent(farm.farm_code)}`}
              className="text-base font-bold text-ink transition-colors hover:text-brand-600"
            >
              {farm.farm_name}
            </Link>
            <p className="mt-0.5 font-mono text-[11px] text-muted">{farm.farm_code}</p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {farm.farm_type && (
              <Badge tone="violet">{dashboardLabel(t, "farmType", farm.farm_type)}</Badge>
            )}
            {farm.farm_status && (
              <Badge tone={dashboardTone(farm.farm_status)}>
                {dashboardLabel(t, "farmStatus", farm.farm_status)}
              </Badge>
            )}
          </div>
        </div>

        <div className="mt-4 grid gap-2 sm:grid-cols-3">
          <MiniMetric label={t("dash.farm.animals")}>
            {animals ? formatNumber(animals.total_animals, locale) : <UnavailableValue />}
          </MiniMetric>
          <MiniMetric label={t("dash.farm.milk7")} hint={milkHint}>
            {milk ? (
              `${formatNumber(milk.total_litres, locale, { maximumFractionDigits: 2 })} L`
            ) : (
              <UnavailableValue />
            )}
          </MiniMetric>
          <MiniMetric label={t("dash.stats.feedRecords")}>
            {feed ? (
              formatNumber(
                feed.groups.reduce((sum, group) => sum + group.record_count, 0),
                locale,
              )
            ) : (
              <UnavailableValue />
            )}
          </MiniMetric>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
        <Link
          href={`/farmer/milk?tab=add&farm=${encodeURIComponent(farm.farm_code)}`}
          className="text-xs font-semibold text-brand-600 hover:underline"
        >
          + {t("farmer.panel.recordMilk")}
        </Link>
        <Link
          href={`/farmer/farms/${encodeURIComponent(farm.farm_code)}`}
          className="inline-flex items-center gap-1 rounded-lg bg-[#f3fbf7] px-3 py-1.5 text-xs font-bold text-[#008755] transition-colors hover:bg-[#e5f7ee]"
        >
          {t("farmer.panel.viewDetails")}
          <ChevronRight className="size-3.5" aria-hidden="true" />
        </Link>
      </div>
    </Card>
  );
}

export function FarmerDashboardView({ data }: { data: FarmerDashboardData }) {
  const { t, locale } = useTranslation();
  const {
    profile,
    farms,
    todayMilk,
    recentFeed = [],
    upcomingVaccinations = [],
    upcomingCheckups = [],
    upcomingCalvings = [],
    counts,
  } = data;

  if (!profile) {
    return (
      <div className="space-y-5">
        <PageHeader
          title={t("dash.farmer.title")}
          description={t("dash.farmer.description")}
          eyebrow={t("app.tagline")}
        />
        <Card padded={false}>
          <EmptyState
            title={t("dash.noProfile.title")}
            description={t("dash.noProfile.description")}
          />
        </Card>
      </div>
    );
  }

  const totals = farmerTotals(farms);
  const dueVaccinationCount = counts?.dueVaccinations ?? upcomingVaccinations.length;
  const upcomingCheckupCount = counts?.upcomingCheckups ?? upcomingCheckups.length;
  const expectedCalvingCount = counts?.expectedCalvings ?? upcomingCalvings.length;

  const quickActions = [
    {
      href: "/farmer/milk?tab=add",
      label: t("farmer.panel.recordMilk"),
      icon: Milk,
      tone: "bg-[#e9f8f1] text-[#008755] border-[#bfe8d3] hover:bg-[#daf3e7]",
    },
    {
      href: "/farmer/feed?tab=add",
      label: t("farmer.panel.addFeed"),
      icon: ClipboardList,
      tone: "bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100",
    },
    {
      href: "/farmer/health?tab=add-health",
      label: t("farmer.panel.addHealth"),
      icon: HeartPulse,
      tone: "bg-rose-50 text-rose-800 border-rose-200 hover:bg-rose-100",
    },
    {
      href: "/farmer/reproduction?tab=add",
      label: t("farmer.panel.addReproduction"),
      icon: Baby,
      tone: "bg-violet-50 text-violet-800 border-violet-200 hover:bg-violet-100",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="rounded-2xl border border-[#cce9d8] bg-gradient-to-br from-[#f4fbf7] via-white to-[#edf7f2] p-5 shadow-xs sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-wider text-[#008755]">
              {t("app.name")}
            </p>
            <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
              {t("farmer.panel.welcome")}, {profile.full_name}
            </h1>
            <p className="mt-1 max-w-2xl text-sm text-muted">
              {t("farmer.panel.welcomeSubtitle")}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {profile.membership_status && (
              <Badge tone={dashboardTone(profile.membership_status)}>
                {dashboardLabel(t, "membership", profile.membership_status)}
              </Badge>
            )}
            <Badge tone="neutral">{profile.farmer_code}</Badge>
          </div>
        </div>

        {/* Quick Action Buttons */}
        <div className="mt-5">
          <p className="mb-2.5 text-xs font-bold uppercase tracking-wider text-muted">
            {t("farmer.panel.quickActions")}
          </p>
          <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
            {quickActions.map((action) => {
              const Icon = action.icon;
              return (
                <Link
                  key={action.href}
                  href={action.href}
                  className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-3 text-sm font-bold shadow-2xs transition-colors ${action.tone}`}
                >
                  <Icon className="size-5 shrink-0" aria-hidden="true" />
                  <span className="truncate">{action.label}</span>
                </Link>
              );
            })}
          </div>
        </div>
      </div>

      {/* Primary Summary Cards */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
        <StatCard
          label={t("dash.stats.farms")}
          value={formatNumber(totals.farms, locale)}
          icon={<Warehouse />}
          tone="green"
        />
        <StatCard
          label={t("dash.stats.animals")}
          value={
            totals.animals === null ? (
              <UnavailableValue />
            ) : (
              formatNumber(totals.animals, locale)
            )
          }
          icon={<Sprout />}
          tone="blue"
        />
        <StatCard
          label={t("farmer.panel.todayMilk")}
          value={
            todayMilk
              ? `${formatNumber(todayMilk.totalLitres, locale, { maximumFractionDigits: 2 })} L`
              : "0 L"
          }
          hint={
            todayMilk
              ? `${formatNumber(todayMilk.morningLitres, locale)} / ${formatNumber(
                  todayMilk.eveningLitres,
                  locale,
                )} L`
              : undefined
          }
          icon={<Milk />}
          tone="violet"
        />
        <StatCard
          label={t("farmer.panel.upcomingVaccines")}
          value={formatNumber(dueVaccinationCount, locale)}
          icon={<Syringe />}
          tone={dueVaccinationCount > 0 ? "amber" : "green"}
        />
        <StatCard
          label={t("farmer.panel.upcomingCheckups")}
          value={formatNumber(upcomingCheckupCount, locale)}
          icon={<Stethoscope />}
          tone="blue"
        />
        <StatCard
          label={t("farmer.panel.upcomingCalvings")}
          value={formatNumber(expectedCalvingCount, locale)}
          icon={<CalendarClock />}
          tone="violet"
        />
      </section>

      {/* Activity Reminders Grid */}
      <div className="grid gap-4 lg:grid-cols-2">
        {/* Upcoming Vaccinations */}
        <Panel
          title={t("farmer.panel.upcomingVaccines")}
          action={
            <Link
              href="/farmer/health?tab=vaccines"
              className="text-xs font-bold text-brand-600 hover:underline"
            >
              {t("farmer.panel.viewDetails")}
            </Link>
          }
        >
          {upcomingVaccinations.length === 0 ? (
            <p className="text-sm text-muted">
              {t("farmer.health.dueEmpty")}
            </p>
          ) : (
            <ul className="divide-y divide-line">
              {upcomingVaccinations.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-ink">
                      {item.vaccine_name}
                    </p>
                    <p className="truncate text-xs text-muted">
                      {item.animal_name || item.animal_code || "—"}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <Badge tone={item.is_due ? "warning" : "info"}>
                      {item.next_due_date
                        ? formatBusinessDate(item.next_due_date, locale)
                        : "—"}
                    </Badge>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        {/* Upcoming Animal Health Follow-ups */}
        <Panel
          title={t("farmer.panel.upcomingCheckups")}
          action={
            <Link
              href="/farmer/health"
              className="text-xs font-bold text-brand-600 hover:underline"
            >
              {t("farmer.panel.viewDetails")}
            </Link>
          }
        >
          {upcomingCheckups.length === 0 ? (
            <p className="text-sm text-muted">{t("farmer.health.upcomingEmpty")}</p>
          ) : (
            <ul className="divide-y divide-line">
              {upcomingCheckups.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-ink">
                      {item.animal_name || item.animal_code || "—"}
                    </p>
                    <p className="truncate text-xs text-muted">
                      {item.diagnosis || item.health_category || "—"}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <Badge tone="info">
                      {item.next_checkup_date
                        ? formatBusinessDate(item.next_checkup_date, locale)
                        : "—"}
                    </Badge>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        {/* Upcoming Expected Calving Dates */}
        <Panel
          title={t("farmer.panel.upcomingCalvings")}
          action={
            <Link
              href="/farmer/reproduction?tab=pregnancies"
              className="text-xs font-bold text-brand-600 hover:underline"
            >
              {t("farmer.panel.viewDetails")}
            </Link>
          }
        >
          {upcomingCalvings.length === 0 ? (
            <p className="text-sm text-muted">
              {t("farmer.reproduction.pregnanciesEmpty")}
            </p>
          ) : (
            <ul className="divide-y divide-line">
              {upcomingCalvings.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-ink">
                      {item.animal_name || item.animal_code || "—"}
                    </p>
                    <p className="truncate font-mono text-xs text-muted">
                      {item.animal_code || ""}
                    </p>
                  </div>
                  <Badge tone="violet">
                    {item.expected_calving_date
                      ? formatBusinessDate(item.expected_calving_date, locale)
                      : "—"}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        {/* Recent Feed Records */}
        <Panel
          title={t("farmer.panel.recentFeed")}
          action={
            <Link
              href="/farmer/feed"
              className="text-xs font-bold text-brand-600 hover:underline"
            >
              {t("farmer.panel.viewDetails")}
            </Link>
          }
        >
          {recentFeed.length === 0 ? (
            <p className="text-sm text-muted">{t("dash.farm.noFeed")}</p>
          ) : (
            <ul className="divide-y divide-line">
              {recentFeed.map((item) => {
                const targetLabel =
                  item.animal?.animal_name ||
                  item.animal?.animal_code ||
                  item.animal_group?.group_name ||
                  item.farm_name ||
                  item.farm_code ||
                  "—";
                return (
                  <li
                    key={item.id}
                    className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-ink">
                        {item.feed_name_snapshot}
                      </p>
                      <p className="truncate text-xs text-muted">{targetLabel}</p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-sm font-bold text-ink">
                        {formatNumber(item.quantity, locale)}{" "}
                        {item.measurement_unit?.unit_symbol ?? item.base_unit ?? ""}
                      </p>
                      {item.start_date && (
                        <p className="text-[11px] text-muted">
                          {formatBusinessDate(item.start_date, locale)}
                        </p>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>
      </div>

      {/* My Farms Summary Cards */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold tracking-tight text-ink">
              {t("farmer.panel.myFarmsTitle")}
            </h2>
            <p className="mt-0.5 text-xs text-muted">{t("dash.period7")}</p>
          </div>
          <Link
            href="/farmer/farms"
            className="inline-flex items-center gap-1 text-xs font-bold text-brand-600 hover:underline"
          >
            {t("farmer.panel.allFarms")}
            <ChevronRight className="size-3.5" aria-hidden="true" />
          </Link>
        </div>

        {farms.length === 0 ? (
          <Panel title={t("dash.farms.title")}>
            <EmptyState
              compact
              title={t("farmer.panel.noFarms")}
              icon={<PlusCircle className="size-6" />}
            />
          </Panel>
        ) : (
          <div className="grid gap-4 xl:grid-cols-2">
            {farms.map((row) => (
              <FarmCard key={row.farm.farm_code} row={row} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
