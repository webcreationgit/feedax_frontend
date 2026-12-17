import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import {
  AdminFilterField,
  AdminFilters,
  AdminListUnavailable,
  AdminPager,
  adminSelectClassName,
} from "@/features/admin/admin-ui";
import { loadAiConversations } from "@/features/admin/ai/data";
import { duration, StatusPill, timestamp } from "@/features/admin/ai/ai-ui";
import type { AiConversationRow } from "@/features/admin/ai/types";
import { hasAdminPermission } from "@/features/navigation/admin-navigation";
import { requireRole } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = {
  title: "AI conversations · Admin",
  robots: { index: false, follow: false },
};

const statuses = ["", "active", "ended", "escalated"] as const;

export default async function AdminAiConversationsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireRole("admin", "/admin/ai/conversations");

  if (!hasAdminPermission(user.roles, user.permissions, "ai.conversations.view")) {
    redirect("/forbidden");
  }

  const params = await searchParams;
  const first = (value: string | string[] | undefined) =>
    Array.isArray(value) ? (value[0] ?? "") : (value ?? "");

  const status = first(params.status);
  const q = first(params.q).slice(0, 100);
  const page = Math.max(1, Number.parseInt(first(params.page), 10) || 1);

  const result = await loadAiConversations({
    q,
    status: (statuses as readonly string[]).includes(status) ? status : "",
    page,
  });

  const columns: DataTableColumn<AiConversationRow>[] = [
    {
      key: "farmer",
      header: "Farmer",
      cell: (row) => (
        <div className="min-w-0">
          <p className="truncate font-medium text-ink">
            {row.farmer?.full_name ?? "Unknown"}
          </p>
          <p className="font-mono text-xs text-muted">
            {row.farmer?.farmer_code ?? row.session_reference.slice(0, 8)}
          </p>
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      cell: (row) => <StatusPill value={row.status} />,
    },
    {
      key: "started",
      header: "Started",
      cell: (row) => <span className="text-sm text-ink">{timestamp(row.started_at)}</span>,
    },
    {
      key: "duration",
      header: "Duration",
      cell: (row) => <span className="text-sm text-ink">{duration(row.duration_seconds)}</span>,
    },
    {
      key: "messages",
      header: "Messages",
      align: "center",
      cell: (row) => <span className="text-sm tabular-nums text-ink">{row.messages_count}</span>,
    },
    {
      key: "actions",
      header: "",
      align: "right",
      cell: (row) =>
        hasAdminPermission(user.roles, user.permissions, "ai.transcripts.view") ? (
          <Link
            href={`/admin/ai/conversations/${row.id}`}
            className="text-sm font-semibold text-brand-600 hover:underline"
          >
            Transcript
          </Link>
        ) : (
          <span className="text-xs text-subtle">No transcript access</span>
        ),
    },
  ];

  const query: Record<string, string> = {
    ...(q ? { q } : {}),
    ...(status ? { status } : {}),
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="AI assistant"
        title="Conversations"
        description="Every recorded session. Transcripts open only for staff with transcript access."
      />

      {/* Soft navigation: filters re-render the table only, not the document. */}
      <AdminFilters
        action="/admin/ai/conversations"
        resetHref="/admin/ai/conversations"
      >
        <AdminFilterField label="Search" htmlFor="q">
          <input
            id="q"
            name="q"
            defaultValue={q}
            placeholder="Farmer name or code"
            className={adminSelectClassName}
          />
        </AdminFilterField>
        <AdminFilterField label="Status" htmlFor="status">
          <select id="status" name="status" defaultValue={status} className={adminSelectClassName}>
            <option value="">All</option>
            <option value="active">Active</option>
            <option value="ended">Ended</option>
            <option value="escalated">Escalated</option>
          </select>
        </AdminFilterField>
      </AdminFilters>

      {result.status !== "ok" ? (
        <AdminListUnavailable status={result.status} />
      ) : (
        <div className="space-y-3">
          <DataTable
            columns={columns}
            rows={result.rows}
            rowKey={(row) => String(row.id)}
            caption="AI conversations"
            empty={<EmptyState compact title="No conversations yet" />}
          />
          <AdminPager
            basePath="/admin/ai/conversations"
            query={query}
            page={result.page}
            lastPage={result.lastPage}
            total={result.total}
          />
        </div>
      )}
    </div>
  );
}
