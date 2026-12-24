"use client";

import {
  AlertCircle,
  Banknote,
  CalendarDays,
  CalendarRange,
  CalendarClock,
  Calendar,
  Milk,
  Plus,
  Tags,
  User,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import { Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { TabStrip } from "@/components/ui/tabs";
import { useTranslation } from "@/hooks/use-translation";
import { formatBusinessDate, formatBusinessMonth, formatCurrency, formatNumber } from "@/lib/i18n/format";
import { updateMilkSalePaymentAction } from "@/features/farmer/feedback-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";

export interface MilkSaleFarmOption {
  farm_code: string;
  farm_name: string;
}

export interface MilkSaleRow {
  id: number;
  sales_date: string | null;
  category: string;
  buyer_name: string | null;
  quantity: number;
  rate_per_litre: number;
  total_amount: number;
  deductions: number;
  net_amount: number;
  received_amount: number;
  payment_status: string;
  currency?: string | null;
}

export interface MilkSalesSummaryData {
  totals: {
    records: number;
    quantity: number;
    total_amount: number | null;
    deductions: number | null;
    net_amount: number | null;
    received_amount: number | null;
    outstanding_amount: number | null;
    currency?: string | null;
  };
  totals_by_currency?: Array<{
    currency: string;
    records: number;
    quantity: number;
    net_amount: number;
    received_amount: number;
    outstanding_amount: number;
  }>;
  summaries: {
    daily: Array<{ key: string; records: number; quantity: number; net_amount: number; outstanding_amount: number }>;
    weekly: Array<{ key: string; records: number; quantity: number; net_amount: number }>;
    "15_day": Array<{ key: string; records: number; quantity: number; net_amount: number }>;
    monthly: Array<{ key: string; records: number; quantity: number; net_amount: number }>;
    by_category: Array<{ key: string; records: number; quantity: number; net_amount: number }>;
    by_buyer: Array<{ key: string; records: number; quantity: number; net_amount: number }>;
  };
}

const summaryTabs = [
  { key: "daily", labelNe: "दैनिक", labelEn: "Daily", Icon: CalendarDays },
  { key: "weekly", labelNe: "साप्ताहिक", labelEn: "Weekly", Icon: CalendarRange },
  { key: "15_day", labelNe: "१५ दिन", labelEn: "15-Day", Icon: CalendarClock },
  { key: "monthly", labelNe: "मासिक", labelEn: "Monthly", Icon: Calendar },
  { key: "by_category", labelNe: "प्रकार अनुसार", labelEn: "By Category", Icon: Tags },
  { key: "by_buyer", labelNe: "खरिदकर्ता", labelEn: "By Buyer", Icon: User },
] as const;

function categoryLabel(cat: string, isNe: boolean): string {
  if (cat === "dairy") return isNe ? "डेरी" : "Dairy";
  if (cat === "personal") return isNe ? "व्यक्तिगत" : "Personal";
  if (cat === "cooperative") return isNe ? "सहकारी" : "Cooperative";
  return cat;
}

function paymentStatusBadge(status: string, isNe: boolean) {
  if (status === "paid") return { label: isNe ? "भुक्तानी सम्पन्न" : "Paid", tone: "success" as const };
  if (status === "partial") return { label: isNe ? "आंशिक भुक्तानी" : "Partial", tone: "warning" as const };
  return { label: isNe ? "बाँकी (उधारो)" : "Pending", tone: "danger" as const };
}

export function MilkSalesView({
  rows,
  summary,
  readOnly = false,
  title,
  description,
  currencyCode = "NPR",
  createHref,
}: {
  rows: MilkSaleRow[];
  summary: MilkSalesSummaryData;
  readOnly?: boolean;
  title?: string;
  description?: string;
  currencyCode?: string;
  createHref?: string;
}) {
  const { locale } = useTranslation();
  const isNe = locale === "ne";
  const toast = useToast();
  const [summaryTab, setSummaryTab] = useState<keyof MilkSalesSummaryData["summaries"]>("daily");
  const router = useRouter();
  const [payingId, setPayingId] = useState<number | null>(null);
  const [payAmount, setPayAmount] = useState("");
  const [payPending, startPay] = useTransition();
  const mixedCurrencies = (summary.totals_by_currency?.length ?? 0) > 1;
  const money = (amount: number | null | undefined, currency = currencyCode) =>
    amount == null ? (isNe ? "देश छान्नुहोस्" : "Select a country") : formatCurrency(amount, locale, currency);

  async function savePayment(saleId: number) {
    const result = await updateMilkSalePaymentAction(saleId, Number(payAmount) || 0);
    if (result.success) {
      toast.success(result.message);
      router.refresh();
    } else {
      toast.error(result.message);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={title ?? (isNe ? "दूध बिक्री" : "Milk Sales")}
        description={
          description ??
          (isNe
            ? "दूध उत्पादनबाट अलग राखी डेरी, व्यक्तिगत र सहकारी बिक्री तथा आम्दानी टिप्नुहोस्।"
            : "Record Dairy, Personal, and Cooperative milk sales separately from milk production.")
        }
        actions={
          !readOnly && createHref ? (
            <Link href={createHref} className={buttonStyles({ size: "md" })}>
              <Plus className="size-4" aria-hidden="true" />
              {isNe ? "दूध बिक्री थप्नुहोस्" : "Record Milk Sale"}
            </Link>
          ) : undefined
        }
      />

      {/* Totals */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          {
            label: isNe ? "कुल परिमाण" : "Total Quantity",
            value: `${formatNumber(summary.totals.quantity, locale)} L`,
            Icon: Milk,
            tone: "bg-brand-50 text-brand-700",
          },
          {
            label: isNe ? "खुद बिक्री रकम" : "Net Sales Amount",
            value: mixedCurrencies
              ? (summary.totals_by_currency ?? [])
                  .map((row) => formatCurrency(row.net_amount, locale, row.currency))
                  .join(" · ")
              : money(summary.totals.net_amount, summary.totals.currency ?? currencyCode),
            Icon: Banknote,
            tone: "bg-info-50 text-info-700",
          },
          {
            label: isNe ? "प्राप्त रकम" : "Amount Received",
            value: mixedCurrencies
              ? (summary.totals_by_currency ?? [])
                  .map((row) => formatCurrency(row.received_amount, locale, row.currency))
                  .join(" · ")
              : money(summary.totals.received_amount, summary.totals.currency ?? currencyCode),
            Icon: Wallet,
            tone: "bg-emerald-50 text-emerald-700",
          },
          {
            label: isNe ? "उठाउन बाँकी" : "Outstanding Balance",
            value: mixedCurrencies
              ? (summary.totals_by_currency ?? [])
                  .map((row) => formatCurrency(row.outstanding_amount, locale, row.currency))
                  .join(" · ")
              : money(summary.totals.outstanding_amount, summary.totals.currency ?? currencyCode),
            Icon: AlertCircle,
            tone: "bg-warning-50 text-warning-700",
          },
        ].map((item) => (
          <Card key={item.label} className="flex items-center gap-3 p-4">
            <span className={`grid size-10 shrink-0 place-items-center ${item.tone}`}>
              <item.Icon className="size-5" aria-hidden="true" />
            </span>
            <span className="min-w-0">
              <span className="block text-xs font-semibold text-muted">{item.label}</span>
              <span className="mt-0.5 block truncate text-lg font-extrabold text-ink">{item.value}</span>
            </span>
          </Card>
        ))}
      </div>

      {/* Period & Category Summaries */}
      <Card className="space-y-4">
        <h2 className="text-base font-bold text-ink">{isNe ? "बिक्री सारांश" : "Sales Summaries"}</h2>
        <TabStrip
          ariaLabel={isNe ? "बिक्री सारांश" : "Sales Summaries"}
          items={summaryTabs.map(({ key, labelNe, labelEn, Icon }) => ({
            id: key,
            label: isNe ? labelNe : labelEn,
            icon: <Icon className="size-3.5 shrink-0" aria-hidden="true" />,
          }))}
          value={summaryTab}
          onChange={setSummaryTab}
        />
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-line text-left text-xs font-semibold uppercase text-muted">
                <th className="py-2 pr-3">{isNe ? "अवधि / समूह" : "Period / Group"}</th>
                <th className="py-2 pr-3">{isNe ? "संख्या" : "Records"}</th>
                <th className="py-2 pr-3">{isNe ? "परिमाण (L)" : "Qty (L)"}</th>
                <th className="py-2">{isNe ? "खुद रकम" : "Net Amount"}</th>
              </tr>
            </thead>
            <tbody>
              {summary.summaries[summaryTab].length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-4 text-center text-muted">
                    {isNe ? "यो अवधिको सारांश उपलब्ध छैन।" : "No summary data yet."}
                  </td>
                </tr>
              ) : (
                summary.summaries[summaryTab].map((row) => (
                  <tr key={row.key} className="border-b border-line/60">
                    <td className="py-2 pr-3 font-medium text-ink">
                      {summaryTab === "by_category"
                        ? categoryLabel(row.key, isNe)
                        : /^\d{4}-\d{2}-\d{2}$/.test(row.key)
                          ? formatBusinessDate(row.key, locale)
                          : /^\d{4}-\d{2}$/.test(row.key)
                            ? formatBusinessMonth(row.key, locale)
                            : row.key}
                    </td>
                    <td className="py-2 pr-3">{formatNumber(row.records, locale)}</td>
                    <td className="py-2 pr-3">{formatNumber(row.quantity, locale)}</td>
                    <td className="py-2 font-semibold text-ink">
                      {mixedCurrencies
                        ? "—"
                        : formatCurrency(row.net_amount, locale, summary.totals.currency ?? currencyCode)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Recent Sales List: Mobile cards + Desktop table */}
      <Card padded={false} className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3">
          <h2 className="text-base font-bold text-ink">
            {isNe ? "हालैका दूध बिक्री अभिलेखहरू" : "Recent Milk Sales"}
          </h2>
          {!readOnly && createHref && rows.length > 0 && (
            <Link href={createHref} className={buttonStyles({ variant: "outline", size: "sm" })}>
              <Plus className="size-3.5" aria-hidden="true" />
              {isNe ? "नयाँ थप्नुहोस्" : "Add new"}
            </Link>
          )}
        </div>
        {rows.length === 0 ? (
          <div className="space-y-3 p-5">
            <EmptyState
              compact
              title={isNe ? "अहिलेसम्म बिक्री अभिलेख छैन।" : "No milk sales recorded yet."}
              description={
                isNe
                  ? "नयाँ बिक्री पृष्ठबाट डेरी, व्यक्तिगत वा सहकारी दूध बिक्री टिप्नुहोस्।"
                  : "Use the Record Milk Sale page to add Dairy, Personal, or Cooperative milk sales."
              }
            />
            {!readOnly && createHref && (
              <div className="flex justify-center">
                <Link href={createHref} className={buttonStyles({ size: "md" })}>
                  <Plus className="size-4" aria-hidden="true" />
                  {isNe ? "दूध बिक्री थप्नुहोस्" : "Record Milk Sale"}
                </Link>
              </div>
            )}
          </div>
        ) : (
          <>
            <div className="divide-y divide-line md:hidden">
              {rows.map((row) => {
                const badge = paymentStatusBadge(row.payment_status, isNe);
                return (
                  <div key={row.id} className="space-y-1.5 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-bold text-ink">
                          {categoryLabel(row.category, isNe)}
                          {row.buyer_name ? ` · ${row.buyer_name}` : ""}
                        </p>
                        <p className="text-xs text-muted">
                          {row.sales_date ? formatBusinessDate(row.sales_date.slice(0, 10), locale) : "—"}
                        </p>
                      </div>
                      <Badge tone={badge.tone}>{badge.label}</Badge>
                    </div>
                    {!readOnly && row.payment_status !== "paid" && (
                      <div className="flex items-center gap-2 pt-1">
                        <Input
                          type="number"
                          min="0"
                          step="0.01"
                          value={payingId === row.id ? payAmount : ""}
                          onChange={(e) => {
                            setPayingId(row.id);
                            setPayAmount(e.target.value);
                          }}
                          placeholder={isNe ? "प्राप्त रकम" : "Received amount"}
                        />
                        <Button
                          size="sm"
                          loading={payPending && payingId === row.id}
                          onClick={() =>
                            startPay(async () => {
                              await savePayment(row.id);
                            })
                          }
                        >
                          {isNe ? "भुक्तानी" : "Update payment"}
                        </Button>
                      </div>
                    )}
                    <div className="flex items-center justify-between pt-1 text-sm">
                      <span className="text-muted">
                        {formatNumber(row.quantity, locale)} L × {formatNumber(row.rate_per_litre, locale)}
                      </span>
                      <span className="font-extrabold text-ink">
                        {formatCurrency(row.net_amount, locale, row.currency ?? currencyCode)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-line bg-canvas text-left text-xs font-semibold uppercase text-muted">
                    <th className="px-4 py-2.5">{isNe ? "मिति" : "Date"}</th>
                    <th className="px-4 py-2.5">{isNe ? "प्रकार" : "Category"}</th>
                    <th className="px-4 py-2.5">{isNe ? "खरिदकर्ता" : "Buyer"}</th>
                    <th className="px-4 py-2.5">{isNe ? "परिमाण (L)" : "Qty (L)"}</th>
                    <th className="px-4 py-2.5">{isNe ? "दर" : "Rate"}</th>
                    <th className="px-4 py-2.5">{isNe ? "खुद रकम" : "Net Amount"}</th>
                    <th className="px-4 py-2.5">{isNe ? "भुक्तानी" : "Payment"}</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => {
                    const badge = paymentStatusBadge(row.payment_status, isNe);
                    return (
                      <tr key={row.id} className="border-b border-line/60">
                        <td className="px-4 py-2.5">
                          {row.sales_date ? formatBusinessDate(row.sales_date.slice(0, 10), locale) : "—"}
                        </td>
                        <td className="px-4 py-2.5 font-medium text-ink">
                          {categoryLabel(row.category, isNe)}
                        </td>
                        <td className="px-4 py-2.5">{row.buyer_name ?? "—"}</td>
                        <td className="px-4 py-2.5">{formatNumber(row.quantity, locale)}</td>
                        <td className="px-4 py-2.5">{formatNumber(row.rate_per_litre, locale)}</td>
                        <td className="px-4 py-2.5 font-semibold text-ink">
                          {formatCurrency(row.net_amount, locale, row.currency ?? currencyCode)}
                        </td>
                        <td className="px-4 py-2.5">
                          <div className="flex flex-col gap-1">
                            <Badge tone={badge.tone}>{badge.label}</Badge>
                            {!readOnly && row.payment_status !== "paid" && (
                              <div className="flex items-center gap-1">
                                <Input
                                  className="h-8 w-24"
                                  type="number"
                                  min="0"
                                  step="0.01"
                                  value={payingId === row.id ? payAmount : ""}
                                  onChange={(e) => {
                                    setPayingId(row.id);
                                    setPayAmount(e.target.value);
                                  }}
                                />
                                <Button
                                  size="sm"
                                  loading={payPending && payingId === row.id}
                                  onClick={() =>
                                    startPay(async () => {
                                      await savePayment(row.id);
                                    })
                                  }
                                >
                                  {isNe ? "अद्यावधिक" : "Update"}
                                </Button>
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </Card>
    </div>
  );
}
