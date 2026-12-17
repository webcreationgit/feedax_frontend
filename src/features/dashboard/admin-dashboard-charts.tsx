"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  XAxis,
  YAxis,
} from "recharts";

import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { useTranslation } from "@/hooks/use-translation";
import { formatBusinessDate } from "@/lib/i18n/format";

import { Panel } from "./dashboard-ui";
import type { AdminDashboardCharts } from "./types";

function dayLabel(value: string): string {
  return value.length >= 10 ? value.slice(5) : value;
}

function fullDayLabel(locale: "en" | "ne", value: unknown): string {
  if (typeof value !== "string" || value.length < 10) return String(value ?? "");

  return formatBusinessDate(value.slice(0, 10), locale, { dateStyle: "medium" });
}

export function AdminDashboardChartsSection({ charts }: { charts: AdminDashboardCharts }) {
  const { locale, t } = useTranslation();

  if (charts.activity.length === 0 && charts.milk.length === 0) return null;

  const activityConfig: ChartConfig = {
    farmers: { label: t("dash.charts.farmers"), color: "var(--color-brand-700)" },
    farms: { label: t("dash.charts.farms"), color: "var(--color-info-600)" },
    animals: { label: t("dash.charts.animals"), color: "var(--color-warning-600)" },
  };

  const milkConfig: ChartConfig = {
    litres: { label: t("dash.charts.litres"), color: "var(--color-brand-700)" },
  };

  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <Panel title={t("dash.charts.activity.title")}>
        <div className="px-2 pb-3 pt-4">
          <p className="px-3 text-[11px] text-muted">{t("dash.charts.activity.description")}</p>
          <ChartContainer id="admin-activity" config={activityConfig} className="h-64">
            <BarChart data={charts.activity} accessibilityLayer barGap={2}>
              <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="var(--color-line)" />
              <XAxis
                dataKey="date"
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                minTickGap={16}
                tickFormatter={(value: string) => dayLabel(value)}
              />
              <YAxis hide allowDecimals={false} width={28} />
              <ChartTooltip
                cursor={{ fill: "var(--color-line)", opacity: 0.35 }}
                content={<ChartTooltipContent labelFormatter={(value) => fullDayLabel(locale, value)} />}
              />
              <ChartLegend content={<ChartLegendContent />} />
              <Bar dataKey="farmers" fill="var(--color-farmers)" radius={[3, 3, 0, 0]} maxBarSize={18} />
              <Bar dataKey="farms" fill="var(--color-farms)" radius={[3, 3, 0, 0]} maxBarSize={18} />
              <Bar dataKey="animals" fill="var(--color-animals)" radius={[3, 3, 0, 0]} maxBarSize={18} />
            </BarChart>
          </ChartContainer>
        </div>
      </Panel>

      <Panel title={t("dash.charts.milk.title")}>
        <div className="px-2 pb-3 pt-4">
          <p className="px-3 text-[11px] text-muted">{t("dash.charts.milk.description")}</p>
          <ChartContainer id="admin-milk" config={milkConfig} className="h-64">
            <AreaChart data={charts.milk} accessibilityLayer>
              <defs>
                <linearGradient id="fill-litres" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--color-litres)" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="var(--color-litres)" stopOpacity={0.03} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="var(--color-line)" />
              <XAxis
                dataKey="date"
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                minTickGap={16}
                tickFormatter={(value: string) => dayLabel(value)}
              />
              <YAxis hide width={28} />
              <ChartTooltip
                cursor={{ stroke: "var(--color-line)", strokeWidth: 1 }}
                content={<ChartTooltipContent labelFormatter={(value) => fullDayLabel(locale, value)} />}
              />
              <Area
                type="monotone"
                dataKey="litres"
                stroke="var(--color-litres)"
                strokeWidth={2.5}
                fill="url(#fill-litres)"
                dot={false}
                activeDot={{ r: 4, strokeWidth: 2 }}
              />
            </AreaChart>
          </ChartContainer>
        </div>
      </Panel>
    </div>
  );
}
