import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { Button } from "@/components/ui/button";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { AdminListUnavailable, AdminPager } from "@/features/admin/admin-ui";
import { resolveEscalation } from "@/features/admin/ai/actions";
import { ActionResultBanner, StatusPill, timestamp } from "@/features/admin/ai/ai-ui";
import { loadAiEscalations } from "@/features/admin/ai/data";
import type { AiEscalationRow } from "@/features/admin/ai/types";
import { hasAdminPermission } from "@/features/navigation/admin-navigation";
import { requireRole } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = {
  title: "AI escalations · Admin",
  robots: { index: false, follow: false },
};

export default async function AdminAiEscalationsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireRole("admin", "/admin/ai/escalations");

  if (!hasAdminPermission(user.roles, user.permissions, "ai.escalations.manage")) {
    redirect("/forbidden");
  }

  const params = await searchParams;
  const first = (value: string | string[] | undefined) =>
    Array.isArray(value) ? (value[0] ?? "") : (value ?? "");

  const openOnly = first(params.open) !== "0";
  const page = Math.max(1, Number.parseInt(first(params.page), 10) || 1);

  const result = await loadAiEscalations({ status: "", openOnly, page });

  const columns: DataTableColumn<AiEscalationRow>[] = [
    {
      key: "farmer",
      header: "Farmer",
      cell: (row) => (
        <div className="min-w-0">
          <p className="truncate font-medium text-ink">
            {row.farmer?.full_name ?? "Unknown"}
          </p>
          <p className="font-mono text-xs text-muted">{row.farmer?.farmer_code ?? "—"}</p>
        </div>
      ),
    },
    {
      key: "reason",
      header: "Reason",
      cell: (row) => (
        <span className="text-sm capitalize text-ink">{row.reason.replace(/_/g, " ")}</span>
      ),
    },
    {
      key: "status",
      header: "Status",
      cell: (row) => <StatusPill value={row.status} />,
    },
    {
      key: "raised",
      header: "Raised",
      cell: (row) => <span className="text-xs text-muted">{timestamp(row.created_at)}</span>,
    },
    {
      key: "link",
      header: "",
      cell: (row) => (
        <Link
          href={`/admin/ai/conversations/${row.conversation_id}`}
          className="text-sm font-semibold text-brand-600 hover:underline"
        >
          Session
        </Link>
      ),
    },
    {
      key: "actions",
      header: "",
      align: "right",
      cell: (row) =>
        row.status === "resolved" ? (
          <span className="text-xs text-subtle">Resolved {timestamp(row.resolved_at)}</span>
        ) : (
          <form action={resolveEscalation} className="flex items-center justify-end gap-1.5">
            <input type="hidden" name="id" value={row.id} />
            <input type="hidden" name="status" value="resolved" />
            <input
              name="resolution_notes"
              placeholder="What was done"
              aria-label="Resolution notes"
              className="h-8 w-40 rounded-control border border-line bg-surface px-2 text-xs text-ink"
            />
            <Button type="submit" size="sm">
              Resolve
            </Button>
          </form>
        ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="AI assistant"
        title="Escalations"
        description="Questions the assistant passed to a human — health concerns, low confidence, or a farmer asking for staff."
      />

      <ActionResultBanner outcome={first(params.action)} />

      <div className="flex flex-wrap gap-2 border-b border-line pb-2">
        <Link
          href="/admin/ai/escalations"
          aria-current={openOnly ? "page" : undefined}
          className={
            openOnly
              ? "rounded-control bg-brand-50 px-3 py-1.5 text-sm font-medium text-brand-600"
              : "rounded-control px-3 py-1.5 text-sm font-medium text-muted hover:bg-canvas hover:text-ink"
          }
        >
          Open
        </Link>
        <Link
          href="/admin/ai/escalations?open=0"
          aria-current={!openOnly ? "page" : undefined}
          className={
            !openOnly
              ? "rounded-control bg-brand-50 px-3 py-1.5 text-sm font-medium text-brand-600"
              : "rounded-control px-3 py-1.5 text-sm font-medium text-muted hover:bg-canvas hover:text-ink"
          }
        >
          All
        </Link>
      </div>

      {result.status !== "ok" ? (
        <AdminListUnavailable status={result.status} />
      ) : (
        <div className="space-y-3">
          <DataTable
            columns={columns}
            rows={result.rows}
            rowKey={(row) => String(row.id)}
            caption="AI escalations"
            empty={<EmptyState compact title="Nothing waiting — no escalations" />}
          />
          <AdminPager
            basePath="/admin/ai/escalations"
            query={openOnly ? {} : { open: "0" }}
            page={result.page}
            lastPage={result.lastPage}
            total={result.total}
          />
        </div>
      )}
    </div>
  );
}
