"use client";

import { KeyRound, Shield, ShieldCheck, Users } from "lucide-react";
import Link from "next/link";

import { buttonStyles } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { StatCard } from "@/components/ui/stat-card";
import { useTranslation } from "@/hooks/use-translation";
import { formatNumber } from "@/lib/i18n/format";
import { cn } from "@/utils/cn";

import { MatrixTable } from "./matrix-table";
import type { AccessControlStats } from "./types";

interface AccessControlViewProps {
  stats: AccessControlStats;
}

export function AccessControlView({ stats }: AccessControlViewProps) {
  const { t, locale } = useTranslation();

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("admin.nav.accessControl")}
        description="Comprehensive role-based authorization matrix, permissions catalog and security boundaries."
        eyebrow={t("role.admin.title")}
        actions={
          <div className="flex items-center gap-2">
            <Link
              href="/admin/users"
              className={cn(
                buttonStyles({ variant: "secondary", size: "sm" }),
                "rounded-lg border-line-strong bg-surface text-ink hover:bg-canvas",
              )}
            >
              <Users className="size-4" />
              <span>Users</span>
            </Link>
            <Link
              href="/admin/roles"
              className={cn(
                buttonStyles({ variant: "secondary", size: "sm" }),
                "rounded-lg border-line-strong bg-surface text-ink hover:bg-canvas",
              )}
            >
              <Shield className="size-4" />
              <span>Roles</span>
            </Link>
            <Link
              href="/admin/permissions"
              className={cn(
                buttonStyles({ variant: "secondary", size: "sm" }),
                "rounded-lg border-line-strong bg-surface text-ink hover:bg-canvas",
              )}
            >
              <KeyRound className="size-4" />
              <span>Permissions</span>
            </Link>
          </div>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard
          label="Canonical Roles"
          value={formatNumber(stats.totalRoles, locale)}
          tone="green"
          icon={<ShieldCheck className="size-5 text-emerald-600" />}
        />
        <StatCard
          label="Total Permissions"
          value={formatNumber(stats.totalPermissions, locale)}
          tone="blue"
          icon={<KeyRound className="size-5 text-brand-600" />}
        />
        <StatCard
          label="Assigned Users"
          value={formatNumber(stats.totalUsers, locale)}
          tone="slate"
          icon={<Users className="size-5 text-slate-600" />}
        />
        <StatCard
          label="Authorization Guard"
          value="web / sanctum"
          tone="slate"
          icon={<Shield className="size-5 text-slate-500" />}
        />
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-ink">Role-Permission Authorization Matrix</h2>
          <span className="text-xs text-muted">Authoritative Spatie matrix defined in DATABASE.md §3.1</span>
        </div>
        <MatrixTable />
      </div>
    </div>
  );
}
