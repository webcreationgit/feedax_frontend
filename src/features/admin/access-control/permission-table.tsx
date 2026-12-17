"use client";

import { KeyRound, Search, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { DataTableColumn } from "@/components/ui/data-table";
import { DataTable } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { dashboardLabel } from "@/features/dashboard/labels";
import { useTranslation } from "@/hooks/use-translation";
import { cn } from "@/utils/cn";

import { CANONICAL_ROLES, PERMISSION_MODULES, SYSTEM_PERMISSIONS } from "./catalog";
import type { SystemPermission } from "./types";

export function PermissionTable() {
  const { t } = useTranslation();
  const [selectedModule, setSelectedModule] = useState<string>("all");
  const [search, setSearch] = useState("");

  const filteredPermissions = SYSTEM_PERMISSIONS.filter((perm) => {
    const matchesModule = selectedModule === "all" || perm.module === selectedModule;
    const matchesSearch =
      !search ||
      perm.name.toLowerCase().includes(search.toLowerCase()) ||
      perm.description.toLowerCase().includes(search.toLowerCase());

    return matchesModule && matchesSearch;
  });

  const getRolesForPermission = (permName: string): string[] => {
    return CANONICAL_ROLES.filter((r) => r.permissions.includes(permName)).map((r) => r.name);
  };

  const columns: DataTableColumn<SystemPermission>[] = [
    {
      key: "name",
      header: "Permission Identifier",
      cell: (row) => (
        <div className="flex items-center gap-2.5">
          <KeyRound className="size-4 shrink-0 text-brand-600" />
          <span className="font-mono text-xs font-semibold text-ink">{row.name}</span>
        </div>
      ),
    },
    {
      key: "module",
      header: "Module",
      cell: (row) => (
        <Badge tone="neutral" className="text-[11px]">
          {row.module}
        </Badge>
      ),
    },
    {
      key: "description",
      header: "Description",
      cell: (row) => (
        <p className="max-w-md text-xs leading-relaxed text-muted">{row.description}</p>
      ),
    },
    {
      key: "guard",
      header: "Guard",
      cell: (row) => <span className="font-mono text-xs text-subtle">{row.guard}</span>,
    },
    {
      key: "roles",
      header: "Roles Holding Permission",
      cell: (row) => {
        const holdingRoles = getRolesForPermission(row.name);
        return (
          <div className="flex flex-wrap gap-1 max-w-xs">
            {holdingRoles.map((r) => (
              <Link
                key={r}
                href={`/admin/roles/${r}`}
                className="inline-block rounded bg-canvas px-1.5 py-0.5 text-[10px] font-medium text-ink hover:bg-brand-50 hover:text-brand-700 transition-colors"
              >
                {dashboardLabel(t, "role", r)}
              </Link>
            ))}
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <PageHeader
          title={t("admin.nav.permissions")}
          description="Catalogue of system permissions enforced by Laravel gates and middleware policies."
          eyebrow={t("role.admin.title")}
          actions={
            <div className="flex items-center gap-2">
              <Badge tone="brand">{SYSTEM_PERMISSIONS.length} permissions</Badge>
              <Link
                href="/admin/access-control"
                className={cn(
                  buttonStyles({ variant: "secondary", size: "md" }),
                  "inline-flex items-center gap-1.5 border-brand-200 bg-brand-50 font-medium text-brand-700 hover:bg-brand-100",
                )}
              >
                <ShieldCheck className="size-4" />
                <span>View Access Matrix</span>
              </Link>
            </div>
          }
        />
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-control border border-line bg-surface p-3">
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-subtle" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search permissions by code or description..."
            className="h-9 w-full rounded-lg border border-line-strong bg-surface pl-9 pr-3 text-sm text-ink placeholder:text-subtle focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
          />
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="module-filter" className="text-xs font-semibold uppercase text-muted">
            Module:
          </label>
          <select
            id="module-filter"
            value={selectedModule}
            onChange={(e) => setSelectedModule(e.target.value)}
            className="h-9 rounded-lg border border-line-strong bg-surface px-2.5 text-xs text-ink focus:border-brand-500 focus:outline-none"
          >
            <option value="all">All Modules ({SYSTEM_PERMISSIONS.length})</option>
            {PERMISSION_MODULES.map((m) => {
              const count = SYSTEM_PERMISSIONS.filter((p) => p.module === m).length;
              return (
                <option key={m} value={m}>
                  {m} ({count})
                </option>
              );
            })}
          </select>
        </div>
      </div>

      <Card padded={false} className="overflow-hidden border border-line bg-surface">
        <DataTable
          columns={columns}
          rows={filteredPermissions}
          rowKey={(row) => row.name}
          caption="System permissions catalogue"
          empty={<EmptyState compact title="No permissions match the selected filter." />}
        />
      </Card>
    </div>
  );
}
