"use client";

import * as React from "react";
import * as RechartsPrimitive from "recharts";

import { cn } from "@/utils/cn";

/** Per-series labels and colours, exposed to Recharts as CSS variables. */
export type ChartConfig = Record<
  string,
  {
    label?: React.ReactNode;
    color?: string;
  }
>;

const ChartContext = React.createContext<{ config: ChartConfig } | null>(null);

function useChart(): { config: ChartConfig } {
  const context = React.useContext(ChartContext);

  if (!context) {
    throw new Error("useChart must be used within a <ChartContainer />");
  }

  return context;
}

function ChartStyle({ id, config }: { id: string; config: ChartConfig }) {
  const colorEntries = Object.entries(config).filter(
    (entry): entry is [string, { label?: React.ReactNode; color: string }] =>
      typeof entry[1].color === "string",
  );

  if (colorEntries.length === 0) return null;

  const css = `[data-chart="${id}"] {\n${colorEntries
    .map(([key, item]) => `  --color-${key}: ${item.color};`)
    .join("\n")}\n}`;

  return <style dangerouslySetInnerHTML={{ __html: css }} />;
}

export function ChartContainer({
  id,
  className,
  children,
  config,
  ...props
}: React.ComponentProps<"div"> & {
  config: ChartConfig;
  children: React.ReactElement;
}) {
  const uniqueId = React.useId();
  const chartId = `chart-${(id ?? uniqueId).replace(/:/g, "")}`;

  return (
    <ChartContext.Provider value={{ config }}>
      <div
        data-chart={chartId}
        className={cn("flex w-full justify-center text-xs", className)}
        {...props}
      >
        <ChartStyle id={chartId} config={config} />
        <RechartsPrimitive.ResponsiveContainer>
          {children}
        </RechartsPrimitive.ResponsiveContainer>
      </div>
    </ChartContext.Provider>
  );
}

export const ChartTooltip = RechartsPrimitive.Tooltip;
export const ChartLegend = RechartsPrimitive.Legend;

interface TooltipEntry {
  dataKey?: string | number;
  name?: string | number;
  value?: unknown;
  color?: string;
  payload?: Record<string, unknown>;
}

export function ChartTooltipContent({
  active,
  payload,
  label,
  className,
  hideLabel = false,
  hideIndicator = false,
  labelFormatter,
}: {
  active?: boolean;
  payload?: ReadonlyArray<TooltipEntry>;
  label?: unknown;
  className?: string;
  hideLabel?: boolean;
  hideIndicator?: boolean;
  labelFormatter?: (label: unknown, payload: ReadonlyArray<TooltipEntry>) => React.ReactNode;
}) {
  const { config } = useChart();

  if (!active || !payload || payload.length === 0) return null;

  return (
    <div
      className={cn(
        "grid min-w-32 items-start gap-1.5 rounded-md border border-line bg-surface px-3 py-2 text-xs shadow-elevated",
        className,
      )}
    >
      {!hideLabel && (
        <div className="font-semibold text-ink">
          {labelFormatter ? labelFormatter(label, payload) : String(label ?? "")}
        </div>
      )}
      <div className="grid gap-1.5">
        {payload.map((item) => {
          const key = String(item.dataKey ?? item.name ?? "");
          const series = config[key];
          const indicatorColor = item.color ?? series?.color;

          return (
            <div key={key} className="flex items-center gap-2">
              {!hideIndicator && (
                <span
                  className="size-2.5 shrink-0 rounded-sm"
                  style={{ backgroundColor: indicatorColor }}
                />
              )}
              <span className="text-muted">{series?.label ?? key}</span>
              <span className="ml-auto font-mono font-semibold text-ink">
                {typeof item.value === "number"
                  ? item.value.toLocaleString(undefined, { maximumFractionDigits: 2 })
                  : String(item.value ?? "")}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function ChartLegendContent({
  className,
  payload,
}: {
  className?: string;
  payload?: ReadonlyArray<{ dataKey?: string | number; value?: string | number; color?: string }>;
}) {
  const { config } = useChart();

  if (!payload || payload.length === 0) return null;

  return (
    <div className={cn("flex flex-wrap items-center justify-center gap-3 pt-2", className)}>
      {payload.map((item) => {
        const key = String(item.dataKey ?? item.value ?? "");
        const series = config[key];

        return (
          <div key={key} className="flex items-center gap-1.5 text-[11px] text-muted">
            <span
              className="size-2.5 shrink-0 rounded-sm"
              style={{ backgroundColor: item.color ?? series?.color }}
            />
            <span>{series?.label ?? key}</span>
          </div>
        );
      })}
    </div>
  );
}
