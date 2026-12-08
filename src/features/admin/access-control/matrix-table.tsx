"use client";

import { Check, Search } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { Card } from "@/components/ui/card";
import { dashboardLabel } from "@/features/dashboard/labels";
import { useTranslation } from "@/hooks/use-translation";

import { CANONICAL_ROLES, PERMISSION_MODULES, SYSTEM_PERMISSIONS } from "./catalog";

export function MatrixTable() {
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

  return (
    <Card className="border border-line bg-surface p-0 overflow-hidden">
      <div className="flex flex-col gap-3 p-4 border-b border-line bg-surface sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-subtle" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search permissions..."
            className="h-8 w-full rounded-lg border border-line-strong bg-canvas/40 pl-8 pr-3 text-xs text-ink placeholder:text-subtle focus:border-brand-500 focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="matrix-module-filter" className="text-xs font-semibold text-muted uppercase">
            Filter Module:
          </label>
          <select
            id="matrix-module-filter"
            value={selectedModule}
            onChange={(e) => setSelectedModule(e.target.value)}
            className="h-8 rounded-lg border border-line-strong bg-surface px-2.5 text-xs text-ink shadow-sm focus:border-brand-500 focus:outline-none"
          >
            <option value="all">All Modules ({SYSTEM_PERMISSIONS.length})</option>
            {PERMISSION_MODULES.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="border-b border-line bg-canvas/60 text-muted uppercase tracking-wider text-[10px]">
              <th className="sticky left-0 z-10 bg-canvas/90 px-4 py-3 font-bold min-w-[240px]">
                Permission
              </th>
              {CANONICAL_ROLES.map((role) => (
                <th key={role.id} className="px-3 py-3 font-bold text-center min-w-[100px]">
                  <Link
                    href={`/admin/roles/${role.id}`}
                    className="hover:text-brand-700 hover:underline transition-colors block"
                  >
                    {dashboardLabel(t, "role", role.name)}
                  </Link>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line text-ink">
            {filteredPermissions.map((perm) => (
              <tr key={perm.name} className="hover:bg-canvas/30 transition-colors">
                <td className="sticky left-0 z-10 bg-surface px-4 py-2.5 shadow-sm border-r border-line">
                  <p className="font-mono font-semibold text-xs text-ink">{perm.name}</p>
                  <p className="text-[11px] text-muted truncate max-w-xs">{perm.description}</p>
                </td>
                {CANONICAL_ROLES.map((role) => {
                  const hasPermission = role.permissions.includes(perm.name);
                  return (
                    <td key={role.id} className="px-3 py-2.5 text-center">
                      {hasPermission ? (
                        <span className="inline-grid size-5 place-items-center rounded-control bg-emerald-50 text-emerald-600 mx-auto">
                          <Check className="size-3.5 stroke-[2.5]" />
                        </span>
                      ) : (
                        <span className="text-subtle/50 text-sm">—</span>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
