"use client";

import {
  ListChecks,
  Milk,
  PawPrint,
  UserCheck,
  UserCog,
  Users,
  Warehouse,
  Wheat,
} from "lucide-react";

import { StatCard } from "@/components/ui/stat-card";
import { useTranslation } from "@/hooks/use-translation";
import { formatNumber } from "@/lib/i18n/format";

import { UnavailableValue } from "./dashboard-ui";
import type { AdminDashboardData } from "./types";

export function AdminDashboardStats({ data }: { data: AdminDashboardData }) {
  const { locale, t } = useTranslation();
  const { metrics, period } = data;
  const periodLabel = period.days === 30 ? t("dash.period30") : t("dash.period7");
  const number = (value: number | null) =>
    value === null ? <UnavailableValue /> : formatNumber(value, locale);

  return (
    <section
      aria-label={t("dash.admin.title")}
      className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"
    >
      <StatCard
        label={t("dash.stats.totalFarmers")}
        value={number(metrics.totalFarmers)}
        icon={<Users />}
        tone="green"
      />
      <StatCard
        label={t("dash.stats.activeFarmers")}
        value={number(metrics.activeFarmers)}
        icon={<UserCheck />}
        tone="blue"
      />
      <StatCard
        label={t("dash.stats.totalFarms")}
        value={number(metrics.totalFarms)}
        icon={<Warehouse />}
        tone="blue"
      />
      <StatCard
        label={t("dash.stats.totalAnimals")}
        value={number(metrics.totalAnimals)}
        icon={<PawPrint />}
        tone="violet"
      />
      <StatCard
        label={t("dash.stats.totalStaff")}
        value={number(metrics.totalStaff)}
        icon={<UserCog />}
        tone="orange"
      />
      <StatCard
        label={t("dash.stats.milkProduction")}
        value={
          metrics.milkLitres === null ? (
            <UnavailableValue />
          ) : (
            `${formatNumber(metrics.milkLitres, locale, {
              maximumFractionDigits: 2,
            })} L`
          )
        }
        hint={periodLabel}
        icon={<Milk />}
        tone="amber"
      />
      <StatCard
        label={t("dash.stats.feedRecords")}
        value={number(metrics.feedRecords)}
        hint={periodLabel}
        icon={<Wheat />}
        tone="slate"
      />
      <StatCard
        label={t("dash.stats.pendingFollowups")}
        value={number(metrics.pendingFollowups)}
        hint={t("dash.stats.pendingHint")}
        icon={<ListChecks />}
        tone="red"
      />
    </section>
  );
}
