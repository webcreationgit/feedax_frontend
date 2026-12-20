"use client";

import { useQueryClient } from "@tanstack/react-query";
import {
  flexRender,
  getCoreRowModel,
  useReactTable,
  type ColumnDef,
  type VisibilityState,
} from "@tanstack/react-table";
import { Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition, type ReactNode } from "react";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { SearchInput } from "@/components/ui/search-input";
import { useToast } from "@/components/ui/toast";
import { InfoHint } from "@/components/ui/tooltip";
import { deleteUserAction } from "@/features/admin/users/actions";
import { dashboardLabel } from "@/features/dashboard/labels";
import { useTranslation } from "@/hooks/use-translation";
import { formatBusinessDate, formatNumber } from "@/lib/i18n/format";
import { queryKeys, type AdminFarmerListFilters } from "@/lib/query/query-keys";
import { cn } from "@/utils/cn";

import {
  AdminFilterField,
  AdminFilters,
  AdminListUnavailable,
  AdminPager,
  adminSelectClassName,
} from "./admin-ui";
import { adminAddressLabel, primaryAddress } from "./format";
import {
  RestronpActions,
  RestronpSnCell,
  RestronpStatusPill,
  statusToneForValue,
} from "./restronp-ui";
import type { AdminFarmerRow } from "./types";
import { useAdminFarmers } from "./use-admin-farmers-query";

const PAGE_SIZE = 20;

const membershipStatuses = [
  "pending",
  "active",
  "suspended",
  "inactive",
  "closed",
] as const;
const farmerTypes = ["feedax", "non_feedax", "unknown"] as const;

/**
 * Admin farmer directory on TanStack Table with server-side paging.
 *
 * Search, membership/type filters and page stay in the URL (each combination
 * is prefetched by the server and cached by TanStack Query), so pager links,
 * the back button and shared URLs behave as before. The table manages column
 * visibility locally; sorting is omitted because the API returns newest-first
 * with no sort parameters, and faking a sort on one page would mislead staff.
 */
export function AdminFarmersQueryTable({
  filters,
  query,
  basePath = "/admin/farmers",
  canCreate = true,
  canEdit = true,
}: {
  filters: AdminFarmerListFilters;
  query: Record<string, string>;
  basePath?: string;
  canCreate?: boolean;
  canEdit?: boolean;
}) {
  const { t, locale } = useTranslation();
  const isNe = locale === "ne";
  const toast = useToast();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [deleteTarget, setDeleteTarget] = useState<AdminFarmerRow | null>(null);
  const [deletedCodes, setDeletedCodes] = useState<string[]>([]);
  const [deleting, startDelete] = useTransition();
  const { data, isPending } = useAdminFarmers(filters);
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});

  const columns = useMemo<ColumnDef<AdminFarmerRow>[]>(
    () => [
      {
        id: "sn",
        header: () => <InfoHint text="Serial Number" position="bottom" />,
        cell: ({ row }) => <RestronpSnCell value={row.original.farmer_code} />,
      },
      {
        id: "farmer",
        header: () => t("admin.columns.farmer"),
        cell: ({ row }) => {
          const address = primaryAddress(row.original.addresses);
          const detailHref = `${basePath}/${encodeURIComponent(row.original.farmer_code)}`;

          return (
            <div className="min-w-0">
              <Link
                href={detailHref}
                className="truncate font-semibold text-ink transition-colors hover:text-brand-600"
              >
                {row.original.full_name}
              </Link>
              <p className="mt-0.5 truncate text-[11px] text-muted">
                {adminAddressLabel(address, locale) || t("admin.value.notSet")}
              </p>
            </div>
          );
        },
      },
      {
        id: "mobile",
        header: () => t("admin.columns.mobile"),
        cell: ({ row }) => (
          <span dir="ltr" className="font-mono text-xs">
            {row.original.mobile}
          </span>
        ),
      },
      {
        id: "type",
        header: () => t("admin.columns.type"),
        cell: ({ row }) =>
          row.original.farmer_type ? (
            dashboardLabel(t, "farmerType", row.original.farmer_type)
          ) : (
            <span className="text-muted">{t("admin.value.notSet")}</span>
          ),
      },
      {
        id: "membership",
        header: () => t("admin.columns.membership"),
        cell: ({ row }) => {
          const status = row.original.membership_status;

          if (!status) {
            return <span className="text-muted">{t("admin.value.notSet")}</span>;
          }

          return status === "active" ? (
            <span className="text-xs text-brand-600">
              {dashboardLabel(t, "membership", status)}
            </span>
          ) : (
            <RestronpStatusPill
              label={dashboardLabel(t, "membership", status)}
              tone={statusToneForValue(status)}
            />
          );
        },
      },
      {
        id: "farms",
        header: () => "Farms",
        cell: ({ row }) =>
          row.original.farms_count !== undefined ? (
            <span className="font-semibold text-ink">
              {formatNumber(row.original.farms_count, locale)}
            </span>
          ) : (
            <span className="text-muted">{t("admin.value.notSet")}</span>
          ),
      },
      {
        id: "registered",
        header: () => t("admin.columns.registration"),
        cell: ({ row }) =>
          row.original.registration_date ? (
            formatBusinessDate(row.original.registration_date, locale)
          ) : (
            <span className="text-muted">{t("admin.value.notSet")}</span>
          ),
      },
      {
        id: "actions",
        header: () => t("admin.columns.actions"),
        cell: ({ row }) => {
          const encoded = encodeURIComponent(row.original.farmer_code);

          return (
            <div className="flex items-center gap-1.5">
              <RestronpActions
                viewHref={`${basePath}/${encoded}`}
                viewLabel={t("admin.actions.view")}
                editHref={canEdit ? `${basePath}/${encoded}/edit` : undefined}
                editLabel={t("admin.actions.edit")}
              />
              {canEdit && row.original.primary_user?.id && (
                <button
                  type="button"
                  onClick={() => setDeleteTarget(row.original)}
                  className="grid size-7 cursor-pointer place-items-center rounded bg-[#ff4d4f] text-white transition-colors hover:bg-[#ff3537]"
                  title={isNe ? "स्थायी रूपमा मेटाउनुहोस्" : "Delete farmer permanently"}
                >
                  <Trash2 className="size-3.5" />
                </button>
              )}
            </div>
          );
        },
      },
    ],
    [basePath, canEdit, isNe, locale, t],
  );

  const rows = useMemo(
    () =>
      data?.status === "ok"
        ? data.rows.filter((r) => !deletedCodes.includes(r.farmer_code))
        : [],
    [data, deletedCodes],
  );

  const table = useReactTable({
    data: rows,
    columns,
    state: { columnVisibility },
    onColumnVisibilityChange: setColumnVisibility,
    // The server owns paging; the table renders the current page only.
    manualPagination: true,
    autoResetPageIndex: false,
    getCoreRowModel: getCoreRowModel(),
  });

  const columnLabels: Record<string, ReactNode> = {
    sn: "No.",
    farmer: t("admin.columns.farmer"),
    mobile: t("admin.columns.mobile"),
    type: t("admin.columns.type"),
    membership: t("admin.columns.membership"),
    farms: "Farms",
    registered: t("admin.columns.registration"),
    actions: t("admin.columns.actions"),
  };

  return (
    <div className="space-y-4 font-['Nunito',sans-serif]">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-1.5">
            <h1 className="text-xl font-bold tracking-tight text-ink">
              {t("admin.farmers.title")}
            </h1>
            <InfoHint text={t("admin.farmers.description")} position="bottom" />
          </div>
          <p className="text-xs text-muted">{t("admin.farmers.description")}</p>
        </div>
        <div className="flex items-center gap-3">
          {data?.status === "ok" && (
            <span className="text-xs font-medium text-muted">
              {t("admin.list.total")}:{" "}
              <span className="font-bold text-ink">
                {formatNumber(data.total, locale)}
              </span>
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-end justify-between gap-3 pt-1">
        <div className="min-w-0 flex-1">
          <AdminFilters action={basePath} resetHref={basePath}>
            <SearchInput
              label={t("admin.filters.search")}
              name="q"
              defaultValue={filters.q}
              placeholder={t("admin.filters.searchFarmers")}
              className="sm:w-80 lg:w-96"
            />
            <AdminFilterField
              label={t("admin.filters.membership")}
              htmlFor="farmer-membership"
            >
              <select
                id="farmer-membership"
                name="membership"
                defaultValue={filters.membershipStatus}
                className={adminSelectClassName}
              >
                <option value="">{t("admin.filters.all")}</option>
                {membershipStatuses.map((status) => (
                  <option key={status} value={status}>
                    {dashboardLabel(t, "membership", status)}
                  </option>
                ))}
              </select>
            </AdminFilterField>
            <AdminFilterField label={t("admin.filters.type")} htmlFor="farmer-type">
              <select
                id="farmer-type"
                name="type"
                defaultValue={filters.farmerType}
                className={adminSelectClassName}
              >
                <option value="">{t("admin.filters.all")}</option>
                {farmerTypes.map((type) => (
                  <option key={type} value={type}>
                    {dashboardLabel(t, "farmerType", type)}
                  </option>
                ))}
              </select>
            </AdminFilterField>
          </AdminFilters>
        </div>

        {canCreate && (
          <Link
            href={`${basePath}/create`}
            className="ml-auto inline-flex shrink-0 items-center gap-1.5 rounded-control bg-brand-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-brand-700"
          >
            <Plus className="size-4" />
            <span>{t("admin.farmers.newFarmer")}</span>
          </Link>
        )}
      </div>

      {!data ? (
        <Card padded={false} className="overflow-hidden border border-line bg-surface">
          <div aria-busy="true" className="space-y-2 p-4">
            {[0, 1, 2, 3].map((index) => (
              <div
                key={index}
                className="h-12 animate-pulse rounded-control bg-canvas"
              />
            ))}
          </div>
        </Card>
      ) : data.status !== "ok" ? (
        <AdminListUnavailable status={data.status} />
      ) : (
        <div>
          <Card
            padded={false}
            className="overflow-hidden rounded-[6px] border border-line bg-surface"
          >
            {rows.length === 0 ? (
              <EmptyState compact title={t("admin.farmers.empty")} />
            ) : (
              <div className="w-full overflow-x-auto">
                <table className="w-full min-w-[40rem] border-collapse text-sm">
                  <caption className="sr-only">{t("admin.farmers.title")}</caption>
                  <thead>
                    <tr className="border-b border-line bg-canvas">
                      {table.getHeaderGroups().map((headerGroup) =>
                        headerGroup.headers.map((header) => (
                          <th
                            key={header.id}
                            scope="col"
                            className="whitespace-nowrap border-r border-line/70 px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-muted last:border-r-0"
                          >
                            {header.isPlaceholder
                              ? null
                              : flexRender(
                                  header.column.columnDef.header,
                                  header.getContext(),
                                )}
                          </th>
                        )),
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {table.getRowModel().rows.map((row) => (
                      <tr
                        key={row.id}
                        className="border-b border-line/70 bg-surface transition-colors last:border-b-0 hover:bg-brand-50/60"
                      >
                        {row.getVisibleCells().map((cell) => (
                          <td
                            key={cell.id}
                            className="border-r border-line/70 px-4 py-3.5 align-middle text-ink last:border-r-0"
                          >
                            {flexRender(
                              cell.column.columnDef.cell,
                              cell.getContext(),
                            )}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <fieldset className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-line px-4 py-2">
              <legend className="sr-only">{t("admin.table.columns")}</legend>
              {table.getVisibleLeafColumns().length > 0 &&
                table.getAllLeafColumns().map((column) => (
                  <label
                    key={column.id}
                    className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-muted"
                  >
                    <input
                      type="checkbox"
                      checked={column.getIsVisible()}
                      onChange={column.getToggleVisibilityHandler()}
                      className="size-3.5 accent-brand-600"
                    />
                    {columnLabels[column.id] ?? column.id}
                  </label>
                ))}
            </fieldset>
          </Card>

          <div
            className={cn(isPending && "pointer-events-none opacity-60")}
            aria-busy={isPending || undefined}
          >
            <AdminPager
              basePath={basePath}
              query={query}
              page={data.page}
              lastPage={data.lastPage}
              total={data.total}
              perPage={PAGE_SIZE}
            />
          </div>
        </div>
      )}

      <Dialog
        open={Boolean(deleteTarget)}
        onClose={() => !deleting && setDeleteTarget(null)}
        title={isNe ? "किसान स्थायी रूपमा मेटाउनुहोस्" : "Permanently Delete Farmer"}
        footer={
          deleteTarget?.primary_user?.id ? (
            <>
              <Button
                type="button"
                variant="secondary"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
              >
                {isNe ? "रद्द" : "Cancel"}
              </Button>
              <Button
                type="button"
                variant="danger"
                loading={deleting}
                onClick={() => {
                  const userId = deleteTarget.primary_user!.id;
                  const targetCode = deleteTarget.farmer_code;
                  startDelete(async () => {
                    const res = await deleteUserAction(userId);
                    if (res.success) {
                      setDeletedCodes((prev) => [...prev, targetCode]);
                      setDeleteTarget(null);
                      toast.success(res.message);
                      void queryClient.invalidateQueries({
                        queryKey: queryKeys.admin.farmersRoot,
                      });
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
        {deleteTarget && (
          <div className="space-y-3 text-sm">
            <Alert tone="danger">
              {isNe
                ? "चेतावनी: यो कार्य पूर्ववत गर्न सकिँदैन। यस किसानको खाता, सबै फार्म, पशु, दूध, दाना, स्वास्थ्य, खोप, र भुक्तानी अभिलेखहरू स्थायी रूपमा मेटिनेछन्।"
                : "Warning: This action is permanent and cannot be undone. This farmer's user account and all farm, animal, milk, feed, health, vaccination, and payment records will be permanently deleted."}
            </Alert>
            <p className="text-ink">
              <strong>{deleteTarget.full_name}</strong> ({deleteTarget.farmer_code} · {deleteTarget.mobile})
            </p>
          </div>
        )}
      </Dialog>
    </div>
  );
}
