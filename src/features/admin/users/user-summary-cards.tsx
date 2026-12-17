"use client";

import { CheckCircle2, ShieldCheck, UserCheck, Users, UserX } from "lucide-react";

import { StatCard } from "@/components/ui/stat-card";
import { useTranslation } from "@/hooks/use-translation";
import { formatNumber } from "@/lib/i18n/format";

import type { UserSummaryStats } from "./types";

export function UserSummaryCards({ stats }: { stats: UserSummaryStats | null }) {
  const { t, locale } = useTranslation();

  if (!stats) return null;

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      <StatCard
        label={t("admin.users.statsTotal")}
        value={formatNumber(stats.total, locale)}
        icon={<Users aria-hidden="true" className="size-5 text-brand-600" />}
      />
      <StatCard
        label={t("admin.users.statsActive")}
        value={formatNumber(stats.active, locale)}
        tone="green"
        icon={<CheckCircle2 aria-hidden="true" className="size-5 text-emerald-600" />}
      />
      <StatCard
        label={t("admin.users.statsInactive")}
        value={formatNumber(stats.inactive, locale)}
        tone="slate"
        icon={<UserX aria-hidden="true" className="size-5 text-slate-500" />}
      />
      <StatCard
        label={t("admin.users.statsSuspended")}
        value={formatNumber(stats.suspended, locale)}
        tone={stats.suspended > 0 ? "red" : "slate"}
        icon={<UserCheck aria-hidden="true" className="size-5 text-rose-600" />}
      />
      <StatCard
        label={t("admin.users.statsTwoFactor")}
        value={formatNumber(stats.twoFactorEnabled, locale)}
        tone="blue"
        icon={<ShieldCheck aria-hidden="true" className="size-5 text-brand-600" />}
      />
    </div>
  );
}
