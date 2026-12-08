"use client";

import { ArrowLeft, Pencil } from "lucide-react";
import Link from "next/link";

import { buttonStyles } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { adminRegionName } from "@/features/admin/format";
import { RestronpStatusPill, statusToneForValue } from "@/features/admin/restronp-ui";
import type { AdminStaffDetail } from "@/features/admin/types";
import { dashboardLabel } from "@/features/dashboard/labels";
import { useTranslation } from "@/hooks/use-translation";
import { formatBusinessDate, formatNumber } from "@/lib/i18n/format";
import { cn } from "@/utils/cn";

export function StaffDetailsView({
  staff,
  workload,
}: {
  staff: AdminStaffDetail;
  workload?: Record<string, unknown>;
}) {
  const { t, locale } = useTranslation();

  const workloadStats: Array<{ key: string; label: string; href?: string }> = [
    { key: "visits", label: "Visits", href: `/admin/visits?staff=${staff.id}` },
    { key: "completed_visits", label: "Completed visits" },
    { key: "missed_visits", label: "Missed visits" },
    { key: "followups_created", label: "Follow-ups", href: `/admin/followups?staff=${staff.id}` },
    { key: "followups_done", label: "Follow-ups done" },
    { key: "followups_overdue_now", label: "Overdue now" },
    { key: "farmers_served", label: "Farmers served" },
  ];

  return (
    <div className="space-y-5 font-['Nunito',sans-serif]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            href="/admin/staff"
            className={cn(
              buttonStyles({ variant: "ghost", size: "icon" }),
              "size-9 rounded-lg border border-line bg-surface text-muted hover:text-ink",
            )}
            aria-label={t("common.back")}
          >
            <ArrowLeft className="size-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold text-ink">
                {staff.user?.name ?? staff.employee_code}
              </h1>
              <span className="rounded border border-line bg-canvas px-2 py-0.5 font-mono text-xs text-muted">
                {staff.employee_code}
              </span>
              {staff.employment_status && (
                <RestronpStatusPill
                  label={dashboardLabel(t, "employmentStatus", staff.employment_status)}
                  tone={statusToneForValue(staff.employment_status)}
                />
              )}
            </div>
            <p className="mt-0.5 text-xs text-muted">{t("admin.staff.details")}</p>
          </div>
        </div>

        <Link
          href={`/admin/staff/${staff.id}/edit`}
          className="inline-flex items-center gap-1.5 rounded-control bg-brand-600 px-3.5 py-2 text-sm font-medium text-white transition-colors hover:bg-brand-700"
        >
          <Pencil className="size-4" />
          <span>{t("admin.actions.edit")}</span>
        </Link>
      </div>

      <Card className="border border-line bg-surface p-6">
        <dl className="grid gap-4 sm:grid-cols-2 text-sm">
          <div>
            <dt className="text-xs text-muted">{t("admin.columns.employee")}</dt>
            <dd className="mt-0.5 font-mono font-medium">{staff.employee_code}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted">{t("admin.columns.user")}</dt>
            <dd className="mt-0.5">
              {staff.user ? (
                <Link
                  href={`/admin/users/${staff.user.id}`}
                  className="font-medium text-brand-600 hover:underline"
                >
                  {staff.user.name} ({staff.user.mobile})
                </Link>
              ) : (
                t("admin.value.notSet")
              )}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted">{t("admin.staff.designationLabel")}</dt>
            <dd className="mt-0.5">{staff.designation ?? t("admin.value.notSet")}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted">{t("admin.staff.departmentLabel")}</dt>
            <dd className="mt-0.5">{staff.department ?? t("admin.value.notSet")}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted">{t("admin.columns.region")}</dt>
            <dd className="mt-0.5">
              {adminRegionName(staff.region, locale) || t("admin.value.notSet")}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted">{t("admin.columns.supervisor")}</dt>
            <dd className="mt-0.5 font-mono">
              {staff.supervisor?.employee_code ?? t("admin.value.notSet")}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted">{t("admin.columns.hired")}</dt>
            <dd className="mt-0.5">
              {staff.joining_date
                ? formatBusinessDate(staff.joining_date, locale)
                : t("admin.value.notSet")}
            </dd>
          </div>
        </dl>
      </Card>

      <Card className="border border-line bg-surface p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-ink">
            {t("admin.staff.workloadTitle")}
          </h2>
          <Link
            href={`/admin/reports/staff?staff_id=${staff.id}`}
            className="text-xs font-semibold text-brand-600 hover:underline"
          >
            {t("admin.staff.workloadReport")}
          </Link>
        </div>
        {workload ? (
          <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {workloadStats.map((stat) => {
              const value = workload[stat.key];
              const content = (
                <>
                  <dt className="text-xs text-muted">{stat.label}</dt>
                  <dd className="mt-0.5 text-lg font-bold text-ink">
                    {typeof value === "number" ? formatNumber(value, locale) : "—"}
                  </dd>
                </>
              );
              return stat.href ? (
                <Link
                  key={stat.key}
                  href={stat.href}
                  className="rounded-control border border-line p-3 transition-colors hover:border-brand-600"
                >
                  {content}
                </Link>
              ) : (
                <div key={stat.key} className="rounded-control border border-line p-3">
                  {content}
                </div>
              );
            })}
          </dl>
        ) : (
          <p className="text-sm text-muted">{t("admin.staff.workloadUnavailable")}</p>
        )}
      </Card>
    </div>
  );
}
