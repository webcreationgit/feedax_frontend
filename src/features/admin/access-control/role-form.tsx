"use client";

import { ArrowLeft, Check, ChevronDown, ChevronRight, Info, Save, Search } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState } from "react";

import { Alert } from "@/components/ui/alert";
import { Button, buttonStyles } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { useTranslation } from "@/hooks/use-translation";
import { cn } from "@/utils/cn";

import { createRoleAction, updateRoleAction } from "./actions";
import { PERMISSION_MODULES, SYSTEM_PERMISSIONS } from "./catalog";
import type { SystemRole } from "./types";

interface RoleFormProps {
  initialRole?: SystemRole;
  isEditing?: boolean;
}

export function RoleForm({ initialRole, isEditing = false }: RoleFormProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const toast = useToast();

  const [name, setName] = useState(initialRole?.name ?? "");
  const [selectedPermissions, setSelectedPermissions] = useState<string[]>(
    initialRole?.permissions ?? [],
  );
  const [state, formAction, isPending] = useActionState(
    isEditing && initialRole
      ? updateRoleAction.bind(null, initialRole.name)
      : createRoleAction,
    null,
  );
  useEffect(() => {
    if (state?.success) {
      toast.success(state.message);
      const flag = isEditing ? "updated" : "created";
      const roleName = state.roleName ?? name.trim().toLowerCase().replace(/[\s-]+/g, "_");
      router.push(`/admin/roles?${flag}=${encodeURIComponent(roleName)}`);
    }
  }, [state, isEditing, name, router, toast]);

  const [search, setSearch] = useState("");
  const [expandedModules, setExpandedModules] = useState<Record<string, boolean>>(
    PERMISSION_MODULES.reduce((acc, mod) => ({ ...acc, [mod]: true }), {}),
  );

  const togglePermission = (permName: string) => {
    setSelectedPermissions((prev) =>
      prev.includes(permName) ? prev.filter((p) => p !== permName) : [...prev, permName],
    );
  };

  const selectModule = (module: string) => {
    const modulePerms = SYSTEM_PERMISSIONS.filter((p) => p.module === module).map((p) => p.name);
    setSelectedPermissions((prev) => Array.from(new Set([...prev, ...modulePerms])));
  };

  const deselectModule = (module: string) => {
    const modulePerms = new Set(SYSTEM_PERMISSIONS.filter((p) => p.module === module).map((p) => p.name));
    setSelectedPermissions((prev) => prev.filter((p) => !modulePerms.has(p)));
  };

  const toggleModuleExpand = (module: string) => {
    setExpandedModules((prev) => ({ ...prev, [module]: !prev[module] }));
  };


  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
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
            <h1 className="text-xl font-bold tracking-tight text-ink sm:text-2xl">
              {isEditing ? `Edit Role: ${initialRole?.name}` : "Create New Role"}
            </h1>
            <p className="mt-0.5 text-xs text-muted">
              Configure role identity, descriptive scope and functional module permissions.
            </p>
          </div>
        </div>
      </div>

      {state && !state.success && (
        <Alert tone="danger" title={t("common.error")}>
          {state.message}
        </Alert>
      )}

      {initialRole?.isSystem && (
        <Alert tone="warning" title="Protected System Role">
          <div className="flex items-start gap-2">
            <Info className="size-4 shrink-0 mt-0.5" />
            <span>
              This is an authoritative system role defined in DATABASE.md §3.1. Removing core permissions may affect platform operation.
            </span>
          </div>
        </Alert>
      )}

      <form action={formAction} className="space-y-6">
        {selectedPermissions.map((permission) => (
          <input key={permission} type="hidden" name="permissions" value={permission} />
        ))}
        <Card className="border border-line bg-surface p-6 space-y-4">
          <h2 className="text-sm font-bold text-ink">Role Information</h2>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Role Identifier / Key" htmlFor="role-name" required>
              <Input
                id="role-name"
                name="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                disabled={isEditing}
                placeholder="e.g. regional_coordinator"
                className="font-mono h-10"
              />
            </FormField>


          </div>
        </Card>

        {/* Permissions Selection Card */}
        <Card className="border border-line bg-surface p-6 space-y-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-line pb-4">
            <div>
              <h2 className="text-sm font-bold text-ink">Assigned Permissions</h2>
              <p className="mt-0.5 text-xs text-muted">
                Selected {selectedPermissions.length} of {SYSTEM_PERMISSIONS.length} permissions
              </p>
            </div>

            <div className="flex items-center gap-2">
              <div className="relative w-full sm:w-64">
                <Search className="absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-subtle" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Filter permissions..."
                  className="h-8 w-full rounded-lg border border-line-strong bg-canvas/40 pl-8 pr-2.5 text-xs text-ink placeholder:text-subtle focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500/20"
                />
              </div>
            </div>
          </div>

          <div className="space-y-4">
            {PERMISSION_MODULES.map((module) => {
              const modulePerms = SYSTEM_PERMISSIONS.filter(
                (p) =>
                  p.module === module &&
                  (!search ||
                    p.name.toLowerCase().includes(search.toLowerCase()) ||
                    p.description.toLowerCase().includes(search.toLowerCase())),
              );

              if (modulePerms.length === 0) return null;

              const isExpanded = expandedModules[module] ?? true;

              return (
                <div key={module} className="rounded-control border border-line bg-canvas/30 overflow-hidden">
                  <div className="flex items-center justify-between bg-surface px-4 py-3 border-b border-line">
                    <button
                      type="button"
                      onClick={() => toggleModuleExpand(module)}
                      className="flex items-center gap-2 text-left text-xs font-bold uppercase tracking-wider text-ink hover:text-brand-700"
                    >
                      {isExpanded ? <ChevronDown className="size-4" /> : <ChevronRight className="size-4" />}
                      <span>{module}</span>
                      <span className="rounded-full bg-canvas px-2 py-0.5 text-[10px] font-semibold text-muted">
                        {modulePerms.filter((p) => selectedPermissions.includes(p.name)).length} / {modulePerms.length}
                      </span>
                    </button>

                    <div className="flex items-center gap-2 text-xs">
                      <button
                        type="button"
                        onClick={() => selectModule(module)}
                        className="text-brand-700 font-medium hover:underline text-[11px]"
                      >
                        Select all
                      </button>
                      <span className="text-line-strong">|</span>
                      <button
                        type="button"
                        onClick={() => deselectModule(module)}
                        className="text-muted hover:text-ink text-[11px]"
                      >
                        Clear
                      </button>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="p-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                      {modulePerms.map((perm) => {
                        const isChecked = selectedPermissions.includes(perm.name);
                        return (
                          <label
                            key={perm.name}
                            onClick={() => togglePermission(perm.name)}
                            className={cn(
                              "flex items-start gap-2.5 rounded-lg border p-2.5 cursor-pointer transition-colors select-none",
                              isChecked
                                ? "border-brand-500 bg-brand-50/40 text-brand-900"
                                : "border-line bg-surface text-ink hover:bg-canvas hover:border-line-strong",
                            )}
                          >
                            <span
                              className={cn(
                                "grid size-4 shrink-0 place-items-center rounded border mt-0.5 transition-colors",
                                isChecked
                                  ? "border-brand-600 bg-brand-600 text-white"
                                  : "border-line-strong bg-surface",
                              )}
                            >
                              {isChecked && <Check className="size-3" />}
                            </span>
                            <div className="min-w-0 flex-1">
                              <p className="font-mono text-xs font-semibold leading-tight text-ink">{perm.name}</p>
                              <p className="mt-0.5 text-[11px] leading-snug text-muted">{perm.description}</p>
                            </div>
                          </label>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </Card>

        <div className="flex items-center justify-end gap-3 pt-2">
          <Link href="/admin/roles" className={buttonStyles({ variant: "ghost", size: "md" })}>
            {t("common.cancel")}
          </Link>
          <Button
            type="submit"
            disabled={isPending}
            className="inline-flex items-center gap-2 bg-brand-600 px-6 font-medium text-white shadow-sm hover:bg-brand-700"
          >
            <Save className="size-4" />
            <span>{isPending ? "Saving…" : t("common.save")}</span>
          </Button>
        </div>
      </form>
    </div>
  );
}
