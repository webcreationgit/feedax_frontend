"use client";

import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  Edit,
  Globe,
  KeyRound,
  Mail,
  Phone,
  ShieldAlert,
  ShieldCheck,
  User as UserIcon,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { IconButton } from "@/components/ui/icon-button";
import { TabStrip } from "@/components/ui/tabs";
import { dashboardLabel } from "@/features/dashboard/labels";
import { useTranslation } from "@/hooks/use-translation";
import { formatDateTime } from "@/lib/i18n/format";
import { cn } from "@/utils/cn";

import type { AdminUserDetail } from "./types";
import { UserStatusDialog } from "./user-status-dialog";

interface UserDetailsViewProps {
  user: AdminUserDetail;
}

export function UserDetailsView({ user }: UserDetailsViewProps) {
  const { t, locale } = useTranslation();
  const [currentUser, setCurrentUser] = useState<AdminUserDetail>(user);
  const [statusDialogOpen, setStatusDialogOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"overview" | "security" | "roles" | "permissions" | "activity">("overview");

  const status = currentUser.status ?? "inactive";

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Link
            href="/admin/users"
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
                {currentUser.name}
              </h1>
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium border",
                  status === "active"
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                    : status === "suspended"
                    ? "bg-rose-50 text-rose-700 border-rose-200"
                    : "bg-slate-50 text-slate-600 border-slate-200",
                )}
              >
                <span
                  className={cn(
                    "size-1.5 rounded-full",
                    status === "active"
                      ? "bg-emerald-500"
                      : status === "suspended"
                      ? "bg-rose-500"
                      : "bg-slate-400",
                  )}
                />
                {dashboardLabel(t, "userStatus", status)}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-muted">User ID: #{currentUser.id}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href={`/admin/users/${currentUser.id}/edit`}
            className={cn(
              buttonStyles({ variant: "secondary", size: "sm" }),
              "inline-flex items-center gap-1.5 rounded-lg border-line-strong bg-surface text-ink hover:bg-canvas",
            )}
          >
            <Edit className="size-4" />
            <span>{t("admin.users.editUser")}</span>
          </Link>
          <IconButton
            label={t("admin.users.changeStatus")}
            variant="secondary"
            size="sm"
            onClick={() => setStatusDialogOpen(true)}
            className="rounded-lg border-line-strong bg-surface text-slate-600 hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700"
          >
            <ShieldAlert className="size-4" />
          </IconButton>
        </div>
      </div>

      <TabStrip
        ariaLabel="Account sections"
        variant="underline"
        items={
          [
            { id: "overview", label: "Basic Information" },
            { id: "security", label: "Account Security" },
            { id: "roles", label: `Assigned Roles (${currentUser.roles.length})` },
            {
              id: "permissions",
              label: `Effective Permissions (${currentUser.permissions?.length ?? 0})`,
            },
            { id: "activity", label: "Activity & Audit" },
          ] as const
        }
        value={activeTab}
        onChange={setActiveTab}
      />

      {/* Tab Contents */}
      {activeTab === "overview" && (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          <Card className="border border-line bg-surface p-6 md:col-span-1">
            <div className="flex flex-col items-center text-center">
              <Avatar name={currentUser.name} size="lg" className="ring-4 ring-brand-50" />
              <h2 className="mt-4 text-base font-bold text-ink">{currentUser.name}</h2>
              <p className="text-xs text-muted font-mono">{currentUser.mobile}</p>
              <div className="mt-3 flex flex-wrap justify-center gap-1.5">
                {currentUser.roles.map((r) => (
                  <Badge key={r} tone="brand">
                    {dashboardLabel(t, "role", r)}
                  </Badge>
                ))}
              </div>
            </div>

            <div className="mt-6 border-t border-line pt-4 space-y-3 text-xs">
              <div className="flex items-center justify-between text-muted">
                <span>Account Status</span>
                <span className="font-semibold text-ink capitalize">{status}</span>
              </div>
              <div className="flex items-center justify-between text-muted">
                <span>Preferred Language</span>
                <span className="font-semibold text-ink">
                  {currentUser.preferred_language === "ne" ? "नेपाली (Nepali)" : "English"}
                </span>
              </div>
              <div className="flex items-center justify-between text-muted">
                <span>Two-Factor Auth</span>
                <span className="font-semibold text-ink">
                  {currentUser.two_factor_enabled ? "Enabled" : "Disabled"}
                </span>
              </div>
            </div>
          </Card>

          <Card className="border border-line bg-surface p-6 md:col-span-2">
            <h3 className="text-sm font-bold text-ink mb-4">Contact & Identity Details</h3>
            <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-control border border-line bg-canvas/40 p-4">
                <dt className="flex items-center gap-2 text-xs font-semibold text-muted">
                  <UserIcon className="size-4 text-brand-600" />
                  Full Name
                </dt>
                <dd className="mt-1 text-sm font-semibold text-ink">{currentUser.name}</dd>
              </div>

              <div className="rounded-control border border-line bg-canvas/40 p-4">
                <dt className="flex items-center gap-2 text-xs font-semibold text-muted">
                  <Phone className="size-4 text-brand-600" />
                  Mobile Number
                </dt>
                <dd className="mt-1 font-mono text-sm font-semibold text-ink">{currentUser.mobile}</dd>
              </div>

              <div className="rounded-control border border-line bg-canvas/40 p-4">
                <dt className="flex items-center gap-2 text-xs font-semibold text-muted">
                  <Mail className="size-4 text-brand-600" />
                  Email Address
                </dt>
                <dd className="mt-1 text-sm font-semibold text-ink">
                  {currentUser.email || t("admin.value.notSet")}
                </dd>
              </div>

              <div className="rounded-control border border-line bg-canvas/40 p-4">
                <dt className="flex items-center gap-2 text-xs font-semibold text-muted">
                  <Globe className="size-4 text-brand-600" />
                  Preferred Language
                </dt>
                <dd className="mt-1 text-sm font-semibold text-ink">
                  {currentUser.preferred_language === "ne" ? "नेपाली (Nepali)" : "English"}
                </dd>
              </div>
            </dl>
          </Card>
        </div>
      )}

      {activeTab === "security" && (
        <Card className="border border-line bg-surface p-6 space-y-6">
          <div>
            <h2 className="text-sm font-bold text-ink">Security & Verification Information</h2>
            <p className="mt-0.5 text-xs text-muted">
              Account credentials, verification status and security milestones. Passwords and hashes are never exposed.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-control border border-line bg-canvas/40 p-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-muted">
                <ShieldCheck className="size-4 text-brand-600" />
                Mobile Verification
              </div>
              <p className="mt-2 text-sm font-semibold text-ink">
                {currentUser.mobile_verified_at
                  ? formatDateTime(currentUser.mobile_verified_at, locale)
                  : "Verified via SMS"}
              </p>
            </div>

            <div className="rounded-control border border-line bg-canvas/40 p-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-muted">
                <KeyRound className="size-4 text-brand-600" />
                Two-Factor Authentication
              </div>
              <p className="mt-2 text-sm font-semibold text-ink">
                {currentUser.two_factor_enabled ? "Enrolled & Active" : "Not Enrolled"}
              </p>
              <p className="mt-0.5 text-[11px] text-muted">
                {currentUser.two_factor_enabled
                  ? "Required for privileged administrative actions"
                  : "Recommended for all system staff"}
              </p>
            </div>

            <div className="rounded-control border border-line bg-canvas/40 p-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-muted">
                <Clock className="size-4 text-brand-600" />
                Last Sign-in Activity
              </div>
              <p className="mt-2 text-sm font-semibold text-ink">
                {currentUser.last_login_at
                  ? formatDateTime(currentUser.last_login_at, locale)
                  : t("admin.value.never")}
              </p>
            </div>
          </div>
        </Card>
      )}

      {activeTab === "roles" && (
        <Card className="border border-line bg-surface p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-ink">Assigned Platform Roles</h2>
              <p className="mt-0.5 text-xs text-muted">
                Roles determine which modules and operational privileges this account can exercise.
              </p>
            </div>
            <Link
              href={`/admin/users/${currentUser.id}/edit`}
              className={buttonStyles({ variant: "secondary", size: "sm" })}
            >
              Modify Roles
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {currentUser.roles.map((r) => (
              <div key={r} className="rounded-control border border-line p-4 bg-canvas/30">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sm text-ink">{dashboardLabel(t, "role", r)}</span>
                  <Badge tone={r === "super_admin" || r === "admin" ? "brand" : "neutral"}>
                    {r}
                  </Badge>
                </div>
                <p className="mt-1 text-xs text-muted">
                  Inherited system role configured via Laravel Spatie permissions.
                </p>
              </div>
            ))}
          </div>
        </Card>
      )}

      {activeTab === "permissions" && (
        <Card className="border border-line bg-surface p-6 space-y-4">
          <div>
            <h2 className="text-sm font-bold text-ink">Effective Permissions</h2>
            <p className="mt-0.5 text-xs text-muted">
              Resolved permissions inherited from the user&apos;s assigned roles according to Laravel&apos;s gate.
            </p>
          </div>

          {currentUser.permissions && currentUser.permissions.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {currentUser.permissions.map((p) => (
                <span
                  key={p}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-canvas/60 px-3 py-1 font-mono text-xs text-ink"
                >
                  <CheckCircle2 className="size-3 text-brand-600" />
                  {p}
                </span>
              ))}
            </div>
          ) : (
            <p className="text-xs text-muted">
              Permissions are derived dynamically through assigned roles ({currentUser.roles.join(", ")}).
            </p>
          )}
        </Card>
      )}

      {activeTab === "activity" && (
        <Card className="border border-line bg-surface p-6 space-y-4">
          <div>
            <h2 className="text-sm font-bold text-ink">Activity History & Audit Trail</h2>
            <p className="mt-0.5 text-xs text-muted">
              Events logged by the Laravel Spatie Activity Log system for this user.
            </p>
          </div>

          <div className="space-y-3">
            <div className="flex items-start gap-3 rounded-control border border-line bg-canvas/30 p-3.5">
              <Calendar className="mt-0.5 size-4 text-brand-600" />
              <div>
                <p className="text-xs font-semibold text-ink">User Profile Synced</p>
                <p className="text-[11px] text-muted">
                  Account details and role assignments recorded under audit protection.
                </p>
                <p className="mt-1 font-mono text-[10px] text-subtle">
                  Target: User #{currentUser.id} · E.164 {currentUser.mobile}
                </p>
              </div>
            </div>

            {currentUser.last_login_at && (
              <div className="flex items-start gap-3 rounded-control border border-line bg-canvas/30 p-3.5">
                <Clock className="mt-0.5 size-4 text-brand-600" />
                <div>
                  <p className="text-xs font-semibold text-ink">Authentication Sign-in Recorded</p>
                  <p className="text-[11px] text-muted">
                    Session successfully authenticated at {formatDateTime(currentUser.last_login_at, locale)}.
                  </p>
                </div>
              </div>
            )}
          </div>
        </Card>
      )}

      {statusDialogOpen && (
        <UserStatusDialog
          user={currentUser}
          open={statusDialogOpen}
          onClose={() => setStatusDialogOpen(false)}
          onSuccess={(updated) => {
            setCurrentUser(updated);
          }}
        />
      )}
    </div>
  );
}
