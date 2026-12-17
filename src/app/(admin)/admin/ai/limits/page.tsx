import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { saveLimit } from "@/features/admin/ai/actions";
import { ActionResultBanner, StatusPill } from "@/features/admin/ai/ai-ui";
import { loadAiLimits } from "@/features/admin/ai/data";
import { hasAdminPermission } from "@/features/navigation/admin-navigation";
import { requireRole } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = {
  title: "AI usage limits · Admin",
  robots: { index: false, follow: false },
};

export default async function AdminAiLimitsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireRole("admin", "/admin/ai/limits");

  if (!hasAdminPermission(user.roles, user.permissions, "ai.limits.manage")) {
    redirect("/forbidden");
  }

  const params = await searchParams;
  const outcome = Array.isArray(params.action) ? params.action[0] : params.action;
  const limits = await loadAiLimits();

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="AI assistant"
        title="Usage limits"
        description="Caps that stop runaway conversations or spend. At least one cap must be set per limit."
      />

      <ActionResultBanner outcome={outcome} />

      {limits.length === 0 ? (
        <Card>
          <CardTitle>No limits configured</CardTitle>
          <CardDescription>
            Nothing currently stops a farmer — or the platform — from running up usage.
            Seed the limit rows before the assistant goes to production.
          </CardDescription>
        </Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {limits.map((limit) => (
            <Card key={limit.id}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <CardTitle>
                    {limit.scope === "global" ? "Whole platform" : "Per farmer"} ·{" "}
                    {limit.period === "day" ? "daily" : "monthly"}
                  </CardTitle>
                  <CardDescription>
                    Applies to every conversation in the chosen window.
                  </CardDescription>
                </div>
                <StatusPill value={limit.is_active ? "active" : "draft"} />
              </div>

              <form action={saveLimit} className="mt-4 space-y-3">
                <input type="hidden" name="id" value={limit.id} />

                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block">
                    <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-muted">
                      Max interactions
                    </span>
                    <input
                      name="max_interactions"
                      type="number"
                      min={1}
                      defaultValue={limit.max_interactions ?? ""}
                      placeholder="No cap"
                      className="h-9 w-full rounded-control border border-line bg-surface px-2.5 text-sm text-ink"
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-muted">
                      Max cost (USD)
                    </span>
                    <input
                      name="max_cost"
                      type="number"
                      step="0.01"
                      min={0.01}
                      defaultValue={limit.max_cost ?? ""}
                      placeholder="No cap"
                      className="h-9 w-full rounded-control border border-line bg-surface px-2.5 text-sm text-ink"
                    />
                  </label>
                </div>

                <label className="flex items-center gap-2 text-sm text-ink">
                  <input
                    type="checkbox"
                    name="is_active"
                    defaultChecked={limit.is_active}
                    className="size-4 rounded border-line"
                  />
                  Enforce this limit
                </label>

                <Button type="submit" size="sm">
                  Save limit
                </Button>
              </form>
            </Card>
          ))}
        </div>
      )}

      <Alert tone="info" title="How limits are enforced">
        Limits are checked by the assistant session endpoint. Changing a cap here takes
        effect on the next conversation.
      </Alert>
    </div>
  );
}
