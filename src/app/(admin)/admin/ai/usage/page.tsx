import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { createPricingRate } from "@/features/admin/ai/actions";
import {
  ActionResultBanner,
  duration,
  money,
  StatusPill,
  StatCard,
} from "@/features/admin/ai/ai-ui";
import { loadAiPricingRates, loadAiUsage } from "@/features/admin/ai/data";
import type { AiPricingRateRow, AiUsageAlertRow, AiUsageDay } from "@/features/admin/ai/types";
import { hasAdminPermission } from "@/features/navigation/admin-navigation";
import { requireRole } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = {
  title: "AI usage and cost · Admin",
  robots: { index: false, follow: false },
};

const windows = [7, 14, 30] as const;

export default async function AdminAiUsagePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireRole("admin", "/admin/ai/usage");

  if (!hasAdminPermission(user.roles, user.permissions, "ai.costs.view")) {
    redirect("/forbidden");
  }

  const params = await searchParams;
  const first = (value: string | string[] | undefined) =>
    Array.isArray(value) ? (value[0] ?? "") : (value ?? "");

  const requested = Number.parseInt(first(params.days), 10);
  const days = (windows as readonly number[]).includes(requested) ? requested : 14;

  const [usage, rates] = await Promise.all([loadAiUsage(days), loadAiPricingRates()]);

  const dailyColumns: DataTableColumn<AiUsageDay>[] = [
    { key: "day", header: "Day", cell: (row) => <span className="text-sm text-ink">{row.day}</span> },
    {
      key: "entries",
      header: "Entries",
      align: "center",
      cell: (row) => <span className="text-sm tabular-nums text-ink">{row.entries}</span>,
    },
    {
      key: "seconds",
      header: "Measured time",
      align: "right",
      cell: (row) => (
        <span className="text-sm text-ink">
          {row.seconds === null ? "Not measured" : duration(row.seconds)}
        </span>
      ),
    },
    {
      key: "cost",
      header: "Estimated cost",
      align: "right",
      cell: (row) => <span className="text-sm text-ink">{money(row.cost)}</span>,
    },
  ];

  const alertColumns: DataTableColumn<AiUsageAlertRow>[] = [
    {
      key: "scope",
      header: "Scope",
      cell: (row) => (
        <span className="text-sm capitalize text-ink">
          {row.scope === "global" ? "Whole platform" : `Farmer #${row.farmer_id ?? "—"}`}
        </span>
      ),
    },
    {
      key: "threshold",
      header: "Crossed",
      cell: (row) => (
        <span className="text-sm text-ink">
          {row.observed_value} / {row.threshold_value} {row.threshold_type}
        </span>
      ),
    },
    {
      key: "period",
      header: "Window",
      cell: (row) => (
        <span className="text-xs text-muted">
          {row.period} from {row.period_start ?? "—"}
        </span>
      ),
    },
    { key: "status", header: "Status", cell: (row) => <StatusPill value={row.status} /> },
  ];

  const rateColumns: DataTableColumn<AiPricingRateRow>[] = [
    {
      key: "provider",
      header: "Provider",
      cell: (row) => (
        <div>
          <p className="text-sm font-medium text-ink">{row.provider}</p>
          <p className="text-xs text-muted">{row.model_name ?? "Any model"}</p>
        </div>
      ),
    },
    {
      key: "usage",
      header: "Metered",
      cell: (row) => (
        <span className="text-sm uppercase text-ink">{row.usage_type}</span>
      ),
    },
    {
      key: "price",
      header: "Price",
      align: "right",
      cell: (row) => (
        <span className="text-sm tabular-nums text-ink">
          {row.currency} {row.unit_price.toFixed(6)} / {row.unit}
        </span>
      ),
    },
    {
      key: "dates",
      header: "In force",
      cell: (row) => (
        <span className="text-xs text-muted">
          {row.effective_from ?? "—"} → {row.effective_to ?? "now"}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="AI assistant"
        title="Usage and cost"
        description="What the assistant actually consumed. Tokens and cost stay blank when the provider does not report them."
      />

      <ActionResultBanner outcome={first(params.action)} />

      <div className="flex flex-wrap gap-2">
        {windows.map((value) => (
          <Link
            key={value}
            href={`/admin/ai/usage?days=${value}`}
            aria-current={value === days ? "page" : undefined}
            className={
              value === days
                ? "rounded-control bg-brand-50 px-3 py-1.5 text-sm font-medium text-brand-600"
                : "rounded-control px-3 py-1.5 text-sm font-medium text-muted hover:bg-canvas hover:text-ink"
            }
          >
            Last {value} days
          </Link>
        ))}
      </div>

      {usage === null ? (
        <Alert tone="danger" title="Usage unavailable">
          Usage data could not be loaded right now.
        </Alert>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {usage.by_type.length === 0 ? (
              <StatCard label="Measured usage" value="None yet" hint={`Last ${days} days`} />
            ) : (
              usage.by_type.map((row) => (
                <StatCard
                  key={row.usage_type}
                  label={`${row.usage_type.toUpperCase()} usage`}
                  value={row.entries}
                  hint={
                    row.cost === null
                      ? "Cost not measured"
                      : `${money(row.cost)} estimated`
                  }
                />
              ))
            )}
          </div>

          <Card padded={false}>
            <div className="border-b border-line p-4">
              <CardTitle>Daily usage</CardTitle>
              <CardDescription>
                Cost appears only for entries priced against a rate card.
              </CardDescription>
            </div>
            <DataTable
              columns={dailyColumns}
              rows={usage.daily}
              rowKey={(row) => row.day}
              caption="Daily AI usage"
              empty={<EmptyState compact title="No usage recorded in this window" />}
            />
          </Card>

          <Card padded={false}>
            <div className="border-b border-line p-4">
              <CardTitle>Threshold alerts</CardTitle>
              <CardDescription>
                Raised when a limit is crossed. Nothing is raised by this panel.
              </CardDescription>
            </div>
            <DataTable
              columns={alertColumns}
              rows={usage.alerts}
              rowKey={(row) => String(row.id)}
              caption="AI usage alerts"
              empty={<EmptyState compact title="No alerts" />}
            />
          </Card>

          <Card padded={false}>
            <div className="border-b border-line p-4">
              <CardTitle>Pricing rates</CardTitle>
              <CardDescription>
                Dated rates used to turn measured counters into an estimate.
              </CardDescription>
            </div>
            <DataTable
              columns={rateColumns}
              rows={rates}
              rowKey={(row) => String(row.id)}
              caption="AI pricing rates"
              empty={
                <EmptyState
                  compact
                  title="No rates yet"
                  description="Without a rate, costs stay unmeasured."
                />
              }
            />
          </Card>

          <Card>
            <CardTitle>Add a rate</CardTitle>
            <CardDescription>
              Rates are added, never edited, so old estimates stay reproducible.
            </CardDescription>

            <form action={createPricingRate} className="mt-4 grid gap-3 sm:grid-cols-3">
              <label className="block">
                <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-muted">
                  Provider
                </span>
                <input
                  name="provider"
                  defaultValue="elevenlabs"
                  required
                  className="h-9 w-full rounded-control border border-line bg-surface px-2.5 text-sm text-ink"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-muted">
                  Model (optional)
                </span>
                <input
                  name="model_name"
                  placeholder="eleven_v3_conversational"
                  className="h-9 w-full rounded-control border border-line bg-surface px-2.5 text-sm text-ink"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-muted">
                  Metered service
                </span>
                <select
                  name="usage_type"
                  className="h-9 w-full rounded-control border border-line bg-surface px-2.5 text-sm text-ink"
                >
                  <option value="tts">Text to speech</option>
                  <option value="stt">Speech to text</option>
                  <option value="llm">Language model</option>
                </select>
              </label>
              <label className="block">
                <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-muted">
                  Unit
                </span>
                <select
                  name="unit"
                  className="h-9 w-full rounded-control border border-line bg-surface px-2.5 text-sm text-ink"
                >
                  <option value="second">Second</option>
                  <option value="token">Token</option>
                  <option value="character">Character</option>
                  <option value="request">Request</option>
                </select>
              </label>
              <label className="block">
                <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-muted">
                  Price per unit
                </span>
                <input
                  name="unit_price"
                  type="number"
                  step="0.000001"
                  min={0}
                  required
                  className="h-9 w-full rounded-control border border-line bg-surface px-2.5 text-sm text-ink"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-muted">
                  Currency
                </span>
                <input
                  name="currency"
                  defaultValue="USD"
                  maxLength={3}
                  required
                  className="h-9 w-full rounded-control border border-line bg-surface px-2.5 text-sm uppercase text-ink"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-muted">
                  In force from
                </span>
                <input
                  name="effective_from"
                  type="date"
                  required
                  className="h-9 w-full rounded-control border border-line bg-surface px-2.5 text-sm text-ink"
                />
              </label>
              <div className="flex items-end">
                <Button type="submit" size="sm">
                  Save rate
                </Button>
              </div>
            </form>
          </Card>
        </>
      )}
    </div>
  );
}
