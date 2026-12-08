"use client";

import { ArrowLeft, Crown, Pencil, Plus, Search, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { Alert } from "@/components/ui/alert";
import { Card } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useToast } from "@/components/ui/toast";
import type { DataTableColumn } from "@/components/ui/data-table";
import { DataTable } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { dashboardLabel } from "@/features/dashboard/labels";
import { useTranslation } from "@/hooks/use-translation";
import { cn } from "@/utils/cn";

import { deleteRoleAction } from "./actions";
import type { SystemRole } from "./types";

interface RoleTableProps {
  roles: SystemRole[];
  notice?: string | null;
}

export function RoleTable({ roles, notice }: RoleTableProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const toast = useToast();
  const [search, setSearch] = useState("");
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<SystemRole | null>(null);
  const [isDeleting, startDelete] = useTransition();

  const filteredRoles = roles.filter((role) => {
    const q = search.toLowerCase();
    return (
      role.name.toLowerCase().includes(q) ||
      role.description.toLowerCase().includes(q) ||
      dashboardLabel(t, "role", role.name).toLowerCase().includes(q)
    );
  });

  const confirmRemoveRole = () => {
    if (!pendingDelete) return;
    const role = pendingDelete;
    startDelete(async () => {
      const result = await deleteRoleAction(role.name);
      if (result.success) {
        setDeleteError(null);
        setPendingDelete(null);
        toast.success(result.message);
        router.refresh();
      } else {
        setDeleteError(result.message);
        toast.error(result.message);
        setPendingDelete(null);
      }
    });
  };

  const columns: DataTableColumn<SystemRole>[] = [
    {
      key: "sn",
      header: "S.N",
      cell: (row) => (
        <span className="font-mono text-xs text-muted">
          {roles.findIndex((r) => r.id === row.id) + 1}
        </span>
      ),
    },
    {
      key: "name",
      header: "Role Name",
      cell: (row) => (
        <Link
          href={`/admin/roles/${row.id}`}
          className="inline-flex items-center gap-1.5 text-left text-[13px] font-medium text-ink hover:text-brand-600"
        >
          <span>{dashboardLabel(t, "role", row.name)}</span>
          {row.isSystem && (
            <Crown className="size-3.5 text-amber-500" aria-hidden="true" />
          )}
        </Link>
      ),
    },
    {
      key: "description",
      header: "Description",
      cell: (row) => (
        <p className="max-w-xl truncate text-[13px] text-[#000000a6]">{row.description}</p>
      ),
    },
    {
      key: "actions",
      header: "Action",
      cell: (row) => (
        <div className="flex items-center gap-1.5">
          <Link
            href={`/admin/roles/${row.id}/edit`}
            className="grid size-7 place-items-center rounded bg-brand-600 text-white transition-colors hover:bg-brand-700"
            title={row.isSystem ? "View permissions (locked)" : "Edit Role"}
            aria-label={`Edit ${row.name}`}
          >
            <Pencil className="size-3.5" />
          </Link>
          <button
            type="button"
            disabled={row.isSystem || isDeleting}
            onClick={() => {
              setDeleteError(null);
              setPendingDelete(row);
            }}
            className={cn(
              "grid size-7 place-items-center rounded transition-colors",
              row.isSystem
                ? "cursor-not-allowed border border-line bg-gray-100 text-subtle"
                : "cursor-pointer bg-[#ff4d4f] text-white hover:bg-[#ff3537]",
            )}
            title={row.isSystem ? "System role cannot be deleted" : "Delete Role"}
            aria-label={row.isSystem ? "System role locked" : `Delete ${row.name}`}
          >
            <Trash2 className="size-3.5" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4 font-['Nunito',sans-serif]">
      <div className="flex items-center gap-2">
        <Link
          href="/admin"
          className="grid size-7 place-items-center rounded text-ink transition-colors hover:bg-gray-100"
          aria-label={t("common.back")}
        >
          <ArrowLeft className="size-4" />
        </Link>
        <h1 className="text-base font-bold text-ink">{t("admin.nav.roles")}</h1>
      </div>

      {notice && <Alert tone="success">{notice}</Alert>}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full sm:w-80 lg:w-96">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search"
            className="h-9 w-full rounded-control border border-line bg-surface pl-3 pr-9 text-sm text-ink placeholder:text-subtle focus:border-brand-600 focus:outline-none"
          />
          <Search className="pointer-events-none absolute right-2.5 top-1/2 size-4 -translate-y-1/2 text-subtle" />
        </div>

        <Link
          href="/admin/roles/create"
          className="ml-auto inline-flex shrink-0 items-center gap-1.5 rounded-control bg-brand-600 px-4 py-1.5 text-sm font-medium text-white transition-colors hover:bg-brand-700"
        >
          <Plus className="size-4" />
          <span>New</span>
        </Link>
      </div>

      <Card padded={false} className="overflow-hidden rounded-[6px] border border-line bg-surface">
        <DataTable
          showDragHandle
          columns={columns}
          rows={filteredRoles}
          rowKey={(row) => row.id}
          caption="Roles & Permissions"
          empty={<EmptyState compact title="No roles match your search." />}
        />
      </Card>
      <div className="flex items-center justify-end gap-2 pt-1 text-xs text-muted">
        <span className="grid size-7 place-items-center rounded border border-brand-600 bg-surface font-semibold text-brand-600">
          1
        </span>
        <span className="rounded border border-line bg-surface px-2.5 py-1 text-muted">
          10 / page
        </span>
      </div>

      {deleteError && <Alert tone="danger">{deleteError}</Alert>}
      <ConfirmDialog
        open={pendingDelete !== null}
        title={pendingDelete ? `Delete role "${pendingDelete.name}"?` : "Delete role?"}
        description="This permanently removes the role. Users on this role must be reassigned first. This cannot be undone."
        confirmLabel="Delete role"
        loading={isDeleting}
        onCancel={() => {
          if (!isDeleting) setPendingDelete(null);
        }}
        onConfirm={confirmRemoveRole}
      />
    </div>
  );
}
