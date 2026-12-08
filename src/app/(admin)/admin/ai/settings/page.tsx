import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { activateAgent } from "@/features/admin/ai/actions";
import { ActionResultBanner, StatusPill, timestamp } from "@/features/admin/ai/ai-ui";
import { loadAiAgents } from "@/features/admin/ai/data";
import type { AiAgentRow } from "@/features/admin/ai/types";
import { hasAdminPermission } from "@/features/navigation/admin-navigation";
import { requireRole } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = {
  title: "AI assistant agent · Admin",
  robots: { index: false, follow: false },
};

export default async function AdminAiSettingsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireRole("admin", "/admin/ai/settings");

  if (!hasAdminPermission(user.roles, user.permissions, "ai.config.manage")) {
    redirect("/forbidden");
  }

  const params = await searchParams;
  const outcome = Array.isArray(params.action) ? params.action[0] : params.action;
  const agents = await loadAiAgents();

  const columns: DataTableColumn<AiAgentRow>[] = [
    {
      key: "name",
      header: "Agent",
      cell: (row) => (
        <div className="min-w-0">
          <p className="truncate font-medium text-ink">{row.agent_name}</p>
          <p className="truncate font-mono text-xs text-muted">{row.agent_reference}</p>
        </div>
      ),
    },
    {
      key: "models",
      header: "Models",
      cell: (row) => (
        <div className="text-xs text-muted">
          <p>Language: {row.language}</p>
          <p>Voice: {row.tts_model ?? "—"}</p>
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      cell: (row) => <StatusPill value={row.is_active ? "active" : "retired"} />,
    },
    {
      key: "activated",
      header: "Activated",
      cell: (row) => <span className="text-xs text-muted">{timestamp(row.activated_at)}</span>,
    },
    {
      key: "actions",
      header: "",
      align: "right",
      cell: (row) =>
        row.is_active ? (
          <span className="text-xs font-semibold text-brand-600">Live</span>
        ) : (
          <form action={activateAgent}>
            <input type="hidden" name="id" value={row.id} />
            <Button type="submit" size="sm" variant="ghost">
              Activate
            </Button>
          </form>
        ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="AI assistant"
        title="Assistant agent"
        description="Which provider agent answers farmers. Activating one retires the previous agent for that provider."
      />

      <ActionResultBanner outcome={outcome} />

      {agents === null ? (
        <Alert tone="danger" title="Agent data unavailable">
          The agent list could not be loaded right now.
        </Alert>
      ) : (
        <>
          <Card>
            <CardTitle>Live now</CardTitle>
            <CardDescription>
              The session endpoint reads the agent id from server configuration; this row
              records which one that is meant to be.
            </CardDescription>
            {agents.active === null ? (
              <p className="mt-3 rounded-control border border-warning-200 bg-warning-50 p-3 text-sm text-warning-800">
                No agent is marked active. Farmers still reach the agent configured in the
                server environment, but the admin panel cannot confirm which version.
              </p>
            ) : (
              <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
                <div className="flex justify-between gap-3">
                  <dt className="text-muted">Agent</dt>
                  <dd className="font-medium text-ink">{agents.active.agent_name}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted">Reference</dt>
                  <dd className="font-mono text-xs text-ink">{agents.active.agent_reference}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted">Provider</dt>
                  <dd className="text-ink">{agents.active.provider}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted">Activated</dt>
                  <dd className="text-ink">{timestamp(agents.active.activated_at)}</dd>
                </div>
              </dl>
            )}
          </Card>

          <DataTable
            columns={columns}
            rows={agents.configurations}
            rowKey={(row) => String(row.id)}
            caption="Agent configurations"
            empty={<EmptyState compact title="No agent configurations recorded" />}
          />
        </>
      )}
    </div>
  );
}
