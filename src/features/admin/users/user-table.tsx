"use client";

import { Eye, Pencil, Plus, ShieldAlert, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { DataTableColumn } from "@/components/ui/data-table";
import { DataTable } from "@/components/ui/data-table";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { SearchInput } from "@/components/ui/search-input";
import { useToast } from "@/components/ui/toast";
import { dashboardLabel } from "@/features/dashboard/labels";
import { useTranslation } from "@/hooks/use-translation";
import { formatNumber } from "@/lib/i18n/format";
import { cn } from "@/utils/cn";

import { AdminFilterField, AdminFilters, AdminPager, adminSelectClassName } from "../admin-ui";
import type { AdminUserFilters } from "../data";
import type { AdminListResult, AdminUserRow } from "../types";
import { deleteUserAction } from "./actions";
import { UserStatusDialog } from "./user-status-dialog";
import { UserSummaryCards } from "./user-summary-cards";
import type { UserSummaryStats } from "./types";

const userStatuses = ["active", "inactive", "suspended"] as const;
const roles = [
  "super_admin",
  "admin",
  "manager",
  "supervisor",
  "field_officer",
  "technical_officer",
  "support_staff",
  "data_analyst",
  "farmer",
] as const;

interface UserTableProps {
  result: AdminListResult<AdminUserRow>;
  filters: AdminUserFilters;
  query: Record<string, string>;
  stats: UserSummaryStats | null;
}

export function UserTable({ result, filters, query, stats }: UserTableProps) {
  const { t, locale } = useTranslation();
  const isNe = locale === "ne";
  const toast = useToast();
  const router = useRouter();
  const [selectedUserForStatus, setSelectedUserForStatus] = useState<AdminUserRow | null>(null);
  const [selectedUserForDelete, setSelectedUserForDelete] = useState<AdminUserRow | null>(null);
  const [deletedIds, setDeletedIds] = useState<number[]>([]);
  const [deleting, startDelete] = useTransition();

  const visibleRows = useMemo(
    () =>
      result.status === "ok"
        ? result.rows.filter((r) => !deletedIds.includes(r.id))
        : [],
    [result, deletedIds],
  );

  const columns: DataTableColumn<AdminUserRow>[] = [
    {
      key: "id",
      header: "S.N",
      cell: (_row, index) => (
        <span className="text-xs text-ink">
          {(result.status === "ok" ? (result.page - 1) * 20 : 0) + index + 1}
        </span>
      ),
    },
    {
      key: "user",
      header: t("admin.columns.user"),
      cell: (row) => (
        <div className="flex items-center gap-2.5">
          <div className="size-8 rounded-full bg-emerald-100 text-brand-600 grid place-items-center text-xs font-bold shrink-0">
            {row.name.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0">
            <Link
              href={`/admin/users/${row.id}`}
              className="truncate text-[13px] font-semibold text-ink transition-colors hover:text-brand-600"
            >
              {row.name}
            </Link>
            <p className="truncate text-[11px] text-muted">
              {row.email || t("admin.value.notSet")}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: "mobile",
      header: t("admin.columns.mobile"),
      cell: (row) => (
        <span dir="ltr" className="font-mono text-xs text-ink">
          {row.mobile}
        </span>
      ),
    },
    {
      key: "roles",
      header: t("admin.columns.roles"),
      cell: (row) =>
        row.roles.length === 0 ? (
          <span className="text-muted">{t("admin.value.notSet")}</span>
        ) : (
          <div className="flex flex-wrap gap-1">
            {row.roles.map((role) => (
              <span
                key={role}
                className={cn(
                  "inline-flex items-center rounded px-2 py-0.5 text-xs font-medium border",
                  role === "super_admin" || role === "admin"
                    ? "border-sky-300 bg-sky-50 text-sky-700"
                    : "border-line bg-gray-50 text-gray-700",
                )}
              >
                {dashboardLabel(t, "role", role)}
              </span>
            ))}
          </div>
        ),
    },
    {
      key: "status",
      header: t("admin.columns.status"),
      cell: (row) => {
        const status = row.status ?? "inactive";
        return (
          <span
            className={cn(
              "inline-flex items-center rounded border px-2.5 py-0.5 text-xs font-normal",
              status === "active"
                ? "border-emerald-400 bg-emerald-50 text-emerald-600"
                : status === "suspended"
                ? "border-rose-400 bg-rose-50 text-rose-600"
                : "border-line bg-gray-50 text-muted",
            )}
          >
            {dashboardLabel(t, "userStatus", status)}
          </span>
        );
      },
    },
    {
      key: "2fa",
      header: t("admin.columns.twoFactor"),
      cell: (row) => (
        <span
          className={cn(
            "inline-flex items-center rounded px-2 py-0.5 text-[11px] font-medium border",
            row.two_factor_enabled
              ? "border-emerald-300 bg-emerald-50 text-emerald-700"
              : "border-line bg-gray-50 text-muted",
          )}
        >
          {row.two_factor_enabled ? t("admin.value.enabled") : t("admin.value.disabled")}
        </span>
      ),
    },
    {
      key: "actions",
      header: t("admin.columns.actions"),
      cell: (row) => (
        <div className="flex items-center gap-1.5">
          <Link
            href={`/admin/users/${row.id}`}
            className="size-7 rounded bg-sky-500 hover:bg-sky-600 text-white grid place-items-center transition-colors"
            title={t("admin.users.viewDetails")}
          >
            <Eye className="size-3.5" />
          </Link>
          <Link
            href={`/admin/users/${row.id}/edit`}
            className="size-7 rounded bg-brand-600 hover:bg-brand-700 text-white grid place-items-center transition-colors"
            title={t("admin.users.editUser")}
          >
            <Pencil className="size-3.5" />
          </Link>
          <button
            type="button"
            onClick={() => setSelectedUserForStatus(row)}
            className="size-7 rounded bg-amber-500 hover:bg-amber-600 text-white grid place-items-center transition-colors cursor-pointer"
            title={t("admin.users.changeStatus")}
          >
            <ShieldAlert className="size-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setSelectedUserForDelete(row)}
            className="size-7 rounded bg-[#ff4d4f] hover:bg-[#ff3537] text-white grid place-items-center transition-colors cursor-pointer"
            title={isNe ? "स्थायी रूपमा मेटाउनुहोस्" : "Delete user permanently"}
          >
            <Trash2 className="size-3.5" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4 font-['Nunito',sans-serif]">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-ink">
            {t("admin.users.title")}
          </h1>
          <p className="text-xs text-muted">
            {t("admin.users.description")}
          </p>
        </div>
        {result.status === "ok" && (
          <span className="text-xs text-muted font-medium">
            {t("admin.list.total")}: <span className="font-bold text-ink">{formatNumber(result.total, locale)}</span>
          </span>
        )}
      </div>

      <UserSummaryCards stats={stats} />

      <div className="flex flex-wrap items-end justify-between gap-3 pt-1">
        <AdminFilters action="/admin/users" resetHref="/admin/users">
          <SearchInput
            label={t("admin.filters.search")}
            name="q"
            defaultValue={filters.q}
            placeholder={t("admin.filters.searchUsers")}
            className="sm:w-80 lg:w-96"
          />
          <AdminFilterField label={t("admin.filters.status")} htmlFor="user-status">
            <select
              id="user-status"
              name="status"
              defaultValue={filters.status}
              className={adminSelectClassName}
            >
              <option value="">{t("admin.filters.all")}</option>
              {userStatuses.map((status) => (
                <option key={status} value={status}>
                  {dashboardLabel(t, "userStatus", status)}
                </option>
              ))}
            </select>
          </AdminFilterField>
          <AdminFilterField label={t("admin.filters.role")} htmlFor="user-role">
            <select
              id="user-role"
              name="role"
              defaultValue={filters.role}
              className={adminSelectClassName}
            >
              <option value="">{t("admin.filters.all")}</option>
              {roles.map((role) => (
                <option key={role} value={role}>
                  {dashboardLabel(t, "role", role)}
                </option>
              ))}
            </select>
          </AdminFilterField>
        </AdminFilters>

        <Link
          href="/admin/users/create"
          className="ml-auto inline-flex shrink-0 items-center gap-1.5 rounded-control bg-brand-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-brand-700"
        >
          <Plus className="size-4" />
          <span>{t("admin.users.addUser")}</span>
        </Link>
      </div>

      {result.status === "ok" && (
        <div>
          <Card padded={false} className="overflow-hidden rounded-[6px] border border-line bg-surface">
            <DataTable
              showDragHandle
              columns={columns}
              rows={visibleRows}
              rowKey={(row) => String(row.id)}
              caption={t("admin.users.title")}
              empty={<EmptyState compact title={t("admin.users.empty")} />}
            />
          </Card>
          <AdminPager
            basePath="/admin/users"
            query={query}
            page={result.page}
            lastPage={result.lastPage}
            total={result.total}
          />
        </div>
      )}

      {selectedUserForStatus && (
        <UserStatusDialog
          user={selectedUserForStatus}
          open={Boolean(selectedUserForStatus)}
          onClose={() => setSelectedUserForStatus(null)}
          onSuccess={() => {
            router.refresh();
          }}
        />
      )}

      <Dialog
        open={Boolean(selectedUserForDelete)}
        onClose={() => !deleting && setSelectedUserForDelete(null)}
        title={isNe ? "प्रयोगकर्ता स्थायी रूपमा मेटाउनुहोस्" : "Permanently Delete User"}
        footer={
          selectedUserForDelete ? (
            <>
              <Button
                type="button"
                variant="secondary"
                disabled={deleting}
                onClick={() => setSelectedUserForDelete(null)}
              >
                {isNe ? "रद्द" : "Cancel"}
              </Button>
              <Button
                type="button"
                variant="danger"
                loading={deleting}
                onClick={() => {
                  const target = selectedUserForDelete;
                  startDelete(async () => {
                    const res = await deleteUserAction(target.id);
                    if (res.success) {
                      setDeletedIds((prev) => [...prev, target.id]);
                      setSelectedUserForDelete(null);
                      toast.success(res.message);
                      router.refresh();
                    } else {
                      toast.error(res.message);
                    }
                  });
                }}
              >
                <Trash2 className="mr-1.5 size-4" aria-hidden="true" />
                {isNe ? "स्थायी रूपमा मेटाउनुहोस्" : "Delete Permanently"}
              </Button>
            </>
          ) : undefined
        }
      >
        {selectedUserForDelete && (
          <div className="space-y-3 text-sm">
            <Alert tone="danger">
              {isNe
                ? "चेतावनी: यो कार्य पूर्ववत गर्न सकिँदैन। यस प्रयोगकर्ताका सबै फार्म, पशु, दूध, दाना, स्वास्थ्य, खोप, र भुक्तानी अभिलेखहरू स्थायी रूपमा मेटिनेछन्।"
                : "Warning: This action is permanent and cannot be undone. All farm, animal, milk, feed, health, vaccination, and payment records belonging to this user will be permanently deleted."}
            </Alert>
            <p className="text-ink">
              <strong>{selectedUserForDelete.name}</strong> ({selectedUserForDelete.mobile})
            </p>
          </div>
        )}
      </Dialog>
    </div>
  );
}
