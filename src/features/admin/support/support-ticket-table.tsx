"use client";

import Link from "next/link";

import type { DataTableColumn } from "@/components/ui/data-table";
import { SearchInput } from "@/components/ui/search-input";
import {
  AdminFilterField,
  AdminFilters,
  adminSelectClassName,
} from "@/features/admin/admin-ui";
import {
  RestronpActions,
  RestronpDirectory,
  RestronpSnCell,
  RestronpStatusPill,
  statusToneForValue,
} from "@/features/admin/restronp-ui";
import type { AdminListResult } from "@/features/admin/types";
import { dashboardLabel } from "@/features/dashboard/labels";
import { useTranslation } from "@/hooks/use-translation";
import { formatDateTime } from "@/lib/i18n/format";

import type { AdminSupportFilters, AdminSupportTicket } from "./types";

const ticketStatuses = ["open", "in_progress", "resolved", "closed"] as const;
const ticketPriorities = ["low", "normal", "high", "urgent"] as const;

export function SupportTicketTable({
  result,
  filters,
  query,
  categories = [],
  staffOptions = [],
}: {
  result: AdminListResult<AdminSupportTicket>;
  filters: AdminSupportFilters;
  query: Record<string, string>;
  categories?: Array<{ id: number; name_ne: string; name_en: string | null }>;
  staffOptions?: Array<{ user: { id: number; name: string } | null; employee_code: string }>;
}) {
  const { t, locale } = useTranslation();

  const columns: DataTableColumn<AdminSupportTicket>[] = [
    {
      key: "sn",
      header: "S.N",
      cell: (r) => <RestronpSnCell value={r.ticket_number ?? r.id} />,
    },
    {
      key: "subject",
      header: t("admin.columns.subject"),
      cell: (r) => (
        <div className="min-w-0 max-w-sm">
          <Link
            href={`/admin/support/${r.id}`}
            className="truncate font-semibold text-ink hover:text-brand-600"
          >
            {r.subject}
          </Link>
          <p className="mt-0.5 text-[11px] text-muted">
            {r.farmer_code ?? `Farmer #${r.farmer_id}`} · {r.channel ?? "app"}
          </p>
        </div>
      ),
    },
    {
      key: "category",
      header: t("admin.columns.category"),
      cell: (r) =>
        r.category
          ? locale === "ne"
            ? r.category.name_ne
            : r.category.name_en
          : t("admin.value.notSet"),
    },
    {
      key: "priority",
      header: t("admin.columns.priority"),
      cell: (r) => (
        <RestronpStatusPill
          label={dashboardLabel(t, "priority", r.priority)}
          tone={statusToneForValue(r.priority)}
        />
      ),
    },
    {
      key: "status",
      header: t("admin.columns.status"),
      cell: (r) => (
        <RestronpStatusPill
          label={r.status.replace(/_/g, " ")}
          tone={statusToneForValue(r.status)}
        />
      ),
    },
    {
      key: "created",
      header: t("admin.columns.submittedAt"),
      cell: (r) =>
        r.created_at ? formatDateTime(r.created_at, locale) : t("admin.value.notSet"),
    },
    {
      key: "actions",
      header: t("admin.columns.actions"),
      cell: (r) => (
        <RestronpActions viewHref={`/admin/support/${r.id}`} viewLabel={t("admin.actions.view")} />
      ),
    },
  ];

  return (
    <RestronpDirectory
      title={t("admin.support.title")}
      description={t("admin.support.description")}
      basePath="/admin/support"
      query={query}
      result={result}
      columns={columns}
      rowKey={(r) => String(r.id)}
      emptyTitle={t("admin.support.empty")}
      filters={
        <AdminFilters action="/admin/support" resetHref="/admin/support">
          <SearchInput
            label={t("admin.filters.search")}
            name="q"
            defaultValue={filters.q}
            placeholder={t("admin.filters.search")}
            className="sm:w-80 lg:w-96"
          />
          <AdminFilterField label={t("admin.filters.status")} htmlFor="ticket-status">
            <select
              id="ticket-status"
              name="status"
              defaultValue={filters.status}
              className={adminSelectClassName}
            >
              <option value="">{t("admin.filters.all")}</option>
              {ticketStatuses.map((s) => (
                <option key={s} value={s}>
                  {s.replace(/_/g, " ")}
                </option>
              ))}
            </select>
          </AdminFilterField>
          <AdminFilterField label={t("admin.columns.priority")} htmlFor="ticket-priority">
            <select
              id="ticket-priority"
              name="priority"
              defaultValue={filters.priority}
              className={adminSelectClassName}
            >
              <option value="">{t("admin.filters.all")}</option>
              {ticketPriorities.map((p) => (
                <option key={p} value={p}>
                  {dashboardLabel(t, "priority", p)}
                </option>
              ))}
            </select>
          </AdminFilterField>
          {categories.length > 0 && (
            <AdminFilterField label={t("admin.columns.category")} htmlFor="ticket-category">
              <select
                id="ticket-category"
                name="category_id"
                defaultValue={filters.categoryId ?? ""}
                className={adminSelectClassName}
              >
                <option value="">{t("admin.filters.all")}</option>
                {categories.map((category) => (
                  <option key={category.id} value={String(category.id)}>
                    {category.name_en || category.name_ne}
                  </option>
                ))}
              </select>
            </AdminFilterField>
          )}
          {staffOptions.length > 0 && (
            <AdminFilterField label={t("admin.columns.assignedTo")} htmlFor="ticket-assignee">
              <select
                id="ticket-assignee"
                name="assigned_to_user_id"
                defaultValue={filters.assigneeUserId ?? ""}
                className={adminSelectClassName}
              >
                <option value="">{t("admin.filters.all")}</option>
                {staffOptions.map((staff) =>
                  staff.user ? (
                    <option key={staff.user.id} value={String(staff.user.id)}>
                      {staff.user.name} ({staff.employee_code})
                    </option>
                  ) : null,
                )}
              </select>
            </AdminFilterField>
          )}
          <AdminFilterField label={t("admin.columns.overdue")} htmlFor="ticket-overdue">
            <select
              id="ticket-overdue"
              name="overdue"
              defaultValue={filters.overdueOnly ? "1" : ""}
              className={adminSelectClassName}
            >
              <option value="">{t("admin.filters.all")}</option>
              <option value="1">{t("admin.filters.overdueOnly")}</option>
            </select>
          </AdminFilterField>
        </AdminFilters>
      }
    />
  );
}
