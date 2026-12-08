"use client";

import { AlertTriangle, CalendarClock, ClipboardList, Users } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { StatCard } from "@/components/ui/stat-card";
import { useTranslation } from "@/hooks/use-translation";
import { formatBusinessDate, formatNumber } from "@/lib/i18n/format";

import { Panel, UnavailableValue } from "./dashboard-ui";
import { dashboardLabel, dashboardTone } from "./labels";
import type { StaffDashboardData, StaffFollowup } from "./types";
import { VisitRow } from "./visit-row";

function FollowupRow({ followup }: { followup: StaffFollowup }) {
  const { t, locale } = useTranslation();

  return (
    <li className="px-5 py-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-ink">{followup.title}</p>
          {followup.farmer && (
            <p className="mt-0.5 text-xs text-muted">
              {followup.farmer.full_name} · {followup.farmer.farmer_code}
            </p>
          )}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {followup.priority && (
            <Badge tone={dashboardTone(followup.priority)}>
              {dashboardLabel(t, "priority", followup.priority)}
            </Badge>
          )}
          {followup.status && (
            <Badge tone={dashboardTone(followup.status)}>
              {dashboardLabel(t, "followupStatus", followup.status)}
            </Badge>
          )}
          {followup.is_overdue && (
            <Badge tone="danger">{t("dash.followup.overdue")}</Badge>
          )}
        </div>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted">
        {followup.due_date && (
          <span>
            {t("dash.followup.due")}: {formatBusinessDate(followup.due_date, locale)}
          </span>
        )}
        {followup.farm && <span>{followup.farm.farm_name}</span>}
      </div>
    </li>
  );
}

export function StaffDashboardView({ data }: { data: StaffDashboardData }) {
  const { t, locale } = useTranslation();
  const { counts, followups, visits } = data;
  const number = (value: number | null) =>
    value === null ? <UnavailableValue /> : formatNumber(value, locale);

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("dash.staff.title")}
        description={t("dash.staff.description")}
        eyebrow={t("role.staff.title")}
      />

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label={t("dash.stats.assignedFarmers")}
          value={number(counts.farmers)}
          icon={<Users />}
          tone="green"
        />
        <StatCard
          label={t("dash.stats.openFollowups")}
          value={number(counts.openFollowups)}
          icon={<ClipboardList />}
          tone="blue"
        />
        <StatCard
          label={t("dash.stats.overdueFollowups")}
          value={number(counts.overdueFollowups)}
          icon={<AlertTriangle />}
          tone="red"
        />
        <StatCard
          label={t("dash.stats.scheduledVisits")}
          value={number(counts.plannedVisits)}
          icon={<CalendarClock />}
          tone="violet"
        />
      </section>

      <div className="grid gap-4 xl:grid-cols-2">
        <Panel
          title={t("dash.followups.title")}
          action={
            followups ? (
              <Badge tone="info">{formatNumber(followups.length, locale)}</Badge>
            ) : undefined
          }
        >
          {!followups ? (
            <div className="px-5 py-6">
              <UnavailableValue />
            </div>
          ) : followups.length === 0 ? (
            <EmptyState compact title={t("dash.followups.empty")} />
          ) : (
            <ul className="divide-y divide-line">
              {followups.map((followup) => (
                <FollowupRow key={followup.id} followup={followup} />
              ))}
            </ul>
          )}
        </Panel>

        <Panel
          title={t("dash.visits.title")}
          action={
            visits ? (
              <Badge tone="info">{formatNumber(visits.length, locale)}</Badge>
            ) : undefined
          }
        >
          {!visits ? (
            <div className="px-5 py-6">
              <UnavailableValue />
            </div>
          ) : visits.length === 0 ? (
            <EmptyState compact title={t("dash.visits.empty")} />
          ) : (
            <ul className="divide-y divide-line">
              {visits.map((visit) => (
                <VisitRow key={visit.id} visit={visit} />
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}
