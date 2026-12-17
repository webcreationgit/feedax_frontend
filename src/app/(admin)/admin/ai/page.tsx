import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { Alert } from "@/components/ui/alert";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { loadAiConversations, loadAiSummary } from "@/features/admin/ai/data";
import {
  duration,
  money,
  StatCard,
  StatusPill,
  timestamp,
} from "@/features/admin/ai/ai-ui";
import { hasAdminPermission } from "@/features/navigation/admin-navigation";
import { requireRole } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = {
  title: "AI overview · Admin",
  robots: { index: false, follow: false },
};

export default async function AdminAiDashboardPage() {
  const user = await requireRole("admin", "/admin/ai");

  if (!hasAdminPermission(user.roles, user.permissions, "ai.dashboard.view")) {
    redirect("/forbidden");
  }

  const [summary, recent] = await Promise.all([
    loadAiSummary(),
    // Only the five rows shown are fetched: the dashboard must stay cheap.
    loadAiConversations({ q: "", status: "", page: 1, perPage: 5 }),
  ]);

  if (summary === null) {
    return (
      <div className="space-y-5">
        <PageHeader title="AI assistant" description="Voice assistant health at a glance." />
        <Alert tone="danger" title="AI data unavailable">
          The assistant data could not be loaded right now.
        </Alert>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="AI assistant"
        title="Overview"
        description="How often farmers talk to MERO KISAN, what it costs, and what needs attention."
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Conversations"
          value={summary.conversations.total}
          hint={`${summary.conversations.last_7_days} in the last 7 days`}
          href="/admin/ai/conversations"
        />
        <StatCard
          label="Active right now"
          value={summary.conversations.active}
          hint="Sessions without an end time"
        />
        <StatCard
          label="Open escalations"
          value={summary.escalations.open}
          hint="Questions the assistant could not answer"
          href="/admin/ai/escalations"
        />
        <StatCard
          label="Spend (30 days)"
          value={money(summary.cost.value)}
          hint={
            summary.cost.value === null
              ? "No priced usage yet"
              : `${summary.cost.priced_sessions} priced entries`
          }
          href="/admin/ai/usage"
        />
        <StatCard
          label="Approved answers"
          value={summary.knowledge.approved}
          hint={`${summary.knowledge.pending} waiting for review`}
          href="/admin/ai/knowledge"
        />
        <StatCard
          label="Open usage alerts"
          value={summary.alerts.open}
          hint="Threshold breaches"
          href="/admin/ai/usage"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardTitle>Live assistant</CardTitle>
          <CardDescription>
            The provider agent currently answering farmers.
          </CardDescription>
          {summary.agent === null ? (
            <p className="mt-4 rounded-control border border-warning-200 bg-warning-50 p-3 text-sm text-warning-800">
              No agent is marked active. The session endpoint still uses the agent id
              configured on the server.
            </p>
          ) : (
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-muted">Agent</dt>
                <dd className="font-medium text-ink">{summary.agent.agent_name}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted">Provider</dt>
                <dd className="text-ink">{summary.agent.provider}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted">Language</dt>
                <dd className="text-ink">{summary.agent.language}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted">Voice model</dt>
                <dd className="text-ink">{summary.agent.tts_model ?? "—"}</dd>
              </div>
            </dl>
          )}
          <Link
            href="/admin/ai/settings"
            className="mt-4 inline-block text-sm font-semibold text-brand-600 hover:underline"
          >
            Manage agent →
          </Link>
        </Card>

        <Card padded={false}>
          <div className="flex items-center justify-between gap-3 border-b border-line p-4">
            <CardTitle>Recent conversations</CardTitle>
            <Link
              href="/admin/ai/conversations"
              className="text-sm font-semibold text-brand-600 hover:underline"
            >
              View all
            </Link>
          </div>
          {recent.status !== "ok" || recent.rows.length === 0 ? (
            <p className="p-4 text-sm text-muted">
              No conversations have been recorded yet.
            </p>
          ) : (
            <ul className="divide-y divide-line">
              {recent.rows.slice(0, 5).map((row) => (
                <li key={row.id} className="flex items-center justify-between gap-3 p-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-ink">
                      {row.farmer?.full_name ?? "Unknown farmer"}
                    </p>
                    <p className="text-xs text-muted">
                      {timestamp(row.started_at)} · {duration(row.duration_seconds)}
                    </p>
                  </div>
                  <StatusPill value={row.status} />
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
