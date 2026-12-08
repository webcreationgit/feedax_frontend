"use client";

import { ArrowLeft, CheckCircle2, Edit, Lock, ShieldCheck, Users } from "lucide-react";
import Link from "next/link";

import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { dashboardLabel } from "@/features/dashboard/labels";
import { useTranslation } from "@/hooks/use-translation";
import { formatNumber } from "@/lib/i18n/format";
import { cn } from "@/utils/cn";

import type { AdminUserRow } from "../types";
import { PERMISSION_MODULES, SYSTEM_PERMISSIONS } from "./catalog";
import type { SystemRole } from "./types";

interface RoleDetailsViewProps {
  role: SystemRole;
  assignedUsers: AdminUserRow[];
}

export function RoleDetailsView({ role, assignedUsers }: RoleDetailsViewProps) {
  const { t, locale } = useTranslation();

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Link
            href="/admin/roles"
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
              <h1 className="text-xl font-bold tracking-tight text-ink sm:text-2xl">
                {dashboardLabel(t, "role", role.name)}
              </h1>
              {role.isSystem && (
                <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                  <Lock className="size-3 text-slate-400" />
                  System Role
                </span>
              )}
            </div>
            <p className="mt-0.5 font-mono text-xs text-muted">Role identifier: {role.name}</p>
          </div>
        </div>

        <Link
          href={`/admin/roles/${role.id}/edit`}
          className={cn(
            buttonStyles({ variant: "secondary", size: "sm" }),
            "inline-flex items-center gap-1.5 rounded-lg border-line-strong bg-surface text-ink hover:bg-canvas",
          )}
        >
          <Edit className="size-4" />
          <span>Edit Role Permissions</span>
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Role Overview */}
        <Card className="border border-line bg-surface p-6 space-y-4 lg:col-span-1">
          <div className="flex items-center gap-3">
            <span className="grid size-12 place-items-center rounded-2xl border border-brand-200 bg-brand-50 text-brand-700">
              <ShieldCheck className="size-7" />
            </span>
            <div>
              <h2 className="text-base font-bold text-ink">{dashboardLabel(t, "role", role.name)}</h2>
              <p className="text-xs text-muted">Guard: web</p>
            </div>
          </div>

          <p className="text-xs leading-relaxed text-muted border-t border-line pt-3">
            {role.description}
          </p>

          <div className="border-t border-line pt-3 space-y-2 text-xs">
            <div className="flex justify-between text-muted">
              <span>Configured Permissions</span>
              <span className="font-semibold text-ink">{role.permissions.length}</span>
            </div>
            <div className="flex justify-between text-muted">
              <span>Assigned Active Users</span>
              <span className="font-semibold text-ink">{formatNumber(assignedUsers.length, locale)}</span>
            </div>
          </div>
        </Card>

        {/* Assigned Users */}
        <Card className="border border-line bg-surface p-6 space-y-4 lg:col-span-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Users className="size-5 text-brand-600" />
              <h2 className="text-sm font-bold text-ink">Assigned Users ({assignedUsers.length})</h2>
            </div>
            <Link
              href={`/admin/users?role=${role.name}`}
              className="text-xs font-semibold text-brand-700 hover:underline"
            >
              View in User Table →
            </Link>
          </div>

          {assignedUsers.length === 0 ? (
            <p className="text-xs text-muted py-4">No users are currently assigned to this role.</p>
          ) : (
            <div className="divide-y divide-line rounded-control border border-line overflow-hidden">
              {assignedUsers.map((u) => (
                <div key={u.id} className="flex items-center justify-between p-3 bg-surface hover:bg-canvas/40 transition-colors">
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar name={u.name} size="sm" />
                    <div className="min-w-0">
                      <Link
                        href={`/admin/users/${u.id}`}
                        className="text-xs font-semibold text-ink hover:text-brand-600 truncate block"
                      >
                        {u.name}
                      </Link>
                      <p className="font-mono text-[11px] text-muted">{u.mobile}</p>
                    </div>
                  </div>
                  <Badge tone={u.status === "active" ? "success" : "neutral"}>
                    {u.status ?? "inactive"}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Permissions Breakdown by Module */}
      <Card className="border border-line bg-surface p-6 space-y-6">
        <div>
          <h2 className="text-base font-bold text-ink">Permissions Breakdown</h2>
          <p className="mt-0.5 text-xs text-muted">
            Functional permissions granted to any user assigned the {role.name} role.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {PERMISSION_MODULES.map((module) => {
            const modulePerms = SYSTEM_PERMISSIONS.filter((p) => p.module === module);
            const granted = modulePerms.filter((p) => role.permissions.includes(p.name));

            if (granted.length === 0) return null;

            return (
              <div key={module} className="rounded-control border border-line bg-canvas/30 p-4 space-y-3">
                <div className="flex items-center justify-between border-b border-line pb-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-ink">{module}</h3>
                  <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[10px] font-semibold text-brand-700">
                    {granted.length} / {modulePerms.length}
                  </span>
                </div>

                <ul className="space-y-1.5 text-xs">
                  {granted.map((p) => (
                    <li key={p.name} className="flex items-start gap-2">
                      <CheckCircle2 className="size-3.5 shrink-0 text-emerald-600 mt-0.5" />
                      <div>
                        <span className="font-mono font-semibold text-ink">{p.name}</span>
                        <p className="text-[11px] text-muted">{p.description}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}
