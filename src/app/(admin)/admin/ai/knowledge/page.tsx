import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
import { setArticleApproval } from "@/features/admin/ai/actions";
import { ActionResultBanner, StatusPill, timestamp } from "@/features/admin/ai/ai-ui";
import { loadAiKnowledge } from "@/features/admin/ai/data";
import type { AiKnowledgeRow } from "@/features/admin/ai/types";
import { hasAdminPermission } from "@/features/navigation/admin-navigation";
import { requireRole } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = {
  title: "AI knowledge base · Admin",
  robots: { index: false, follow: false },
};

const statuses = ["", "draft", "in_review", "approved", "retired"] as const;

export default async function AdminAiKnowledgePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireRole("admin", "/admin/ai/knowledge");

  if (!hasAdminPermission(user.roles, user.permissions, "ai.knowledge.view")) {
    redirect("/forbidden");
  }

  const canManage = hasAdminPermission(user.roles, user.permissions, "ai.knowledge.manage");

  const params = await searchParams;
  const first = (value: string | string[] | undefined) =>
    Array.isArray(value) ? (value[0] ?? "") : (value ?? "");

  const q = first(params.q).slice(0, 100);
  const approval = first(params.approval_status);
  const page = Math.max(1, Number.parseInt(first(params.page), 10) || 1);

  const result = await loadAiKnowledge({
    q,
    approvalStatus: (statuses as readonly string[]).includes(approval) ? approval : "",
    page,
  });

  const columns: DataTableColumn<AiKnowledgeRow>[] = [
    {
      key: "title",
      header: "Question",
      cell: (row) => (
        <div className="min-w-0">
          <p className="truncate font-medium text-ink">{row.title_ne}</p>
          <p className="truncate text-xs text-muted">{row.title_en ?? row.question_ne}</p>
        </div>
      ),
    },
    {
      key: "domain",
      header: "Domain",
      cell: (row) => (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-sm capitalize text-ink">
            {row.content_domain.replace(/_/g, " ")}
          </span>
          {row.requires_expert_approval && <Badge tone="warning">Expert sign-off</Badge>}
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      cell: (row) => <StatusPill value={row.approval_status} />,
    },
    {
      key: "version",
      header: "Version",
      align: "center",
      cell: (row) => <span className="text-sm tabular-nums text-ink">v{row.version}</span>,
    },
    {
      key: "approved",
      header: "Approved",
      cell: (row) => (
        <span className="text-xs text-muted">{timestamp(row.approved_at)}</span>
      ),
    },
    {
      key: "actions",
      header: "",
      align: "right",
      cell: (row) =>
        canManage ? (
          <form action={setArticleApproval} className="flex items-center justify-end gap-1.5">
            <input type="hidden" name="id" value={row.id} />
            <select
              name="approval_status"
              defaultValue={row.approval_status}
              aria-label={`Status for ${row.title_ne}`}
              className="h-8 rounded-control border border-line bg-surface px-2 text-xs text-ink"
            >
              <option value="draft">Draft</option>
              <option value="in_review">In review</option>
              <option value="approved">Approved</option>
              <option value="retired">Retired</option>
            </select>
            <Button type="submit" size="sm" variant="ghost">
              Save
            </Button>
          </form>
        ) : null,
    },
  ];

  const query: Record<string, string> = {
    ...(q ? { q } : {}),
    ...(approval ? { approval_status: approval } : {}),
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="AI assistant"
        title="Knowledge base"
        description="The assistant only answers from approved content. Veterinary and nutrition answers need expert sign-off."
      />

      <ActionResultBanner outcome={first(params.action)} />

      <AdminFilters action="/admin/ai/knowledge" resetHref="/admin/ai/knowledge">
        <AdminFilterField label="Search" htmlFor="q">
          <input
            id="q"
            name="q"
            defaultValue={q}
            placeholder="Question or title"
            className={adminSelectClassName}
          />
        </AdminFilterField>
        <AdminFilterField label="Status" htmlFor="approval_status">
          <select
            id="approval_status"
            name="approval_status"
            defaultValue={approval}
            className={adminSelectClassName}
          >
            <option value="">All</option>
            <option value="draft">Draft</option>
            <option value="in_review">In review</option>
            <option value="approved">Approved</option>
            <option value="retired">Retired</option>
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
            caption="Knowledge articles"
            empty={<EmptyState compact title="No articles yet" />}
          />
          <AdminPager
            basePath="/admin/ai/knowledge"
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
