"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useRef, useState } from "react";

import { Alert } from "@/components/ui/alert";
import { Button, buttonStyles } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/ui/page-header";
import { Select } from "@/components/ui/select";
import type { AdminActionResult } from "@/features/admin/types";
import { submitFarmerAction } from "@/features/farmer/farmer-action-form";
import { useTranslation } from "@/hooks/use-translation";
import { formatBusinessDate } from "@/lib/i18n/format";

import { recordFinanceEntry } from "./finance-actions";

export interface FinanceReport {
  month: string;
  today: string;
  currency: string;
  income: number;
  direct_income?: number;
  allocated_milk_income?: number;
  allocated_feed_cost?: number;
  animal_milk_litres?: number;
  profit_before_operating_cost?: number;
  net_profit_after_operating_cost?: number;
  unpriced_feeding_sessions_count?: number;
  direct_expenses: number;
  expenses: number;
  profit: number;
  operating_cost: number;
  milk_income: number;
  milk_receivable: number;
  allocation_count: number;
  allocated_operating_cost: number | null;
  page: number;
  last_page: number;
  entries: Array<{
    id: number;
    entry_date: string;
    kind: string;
    description: string;
    amount_minor: number;
    animal: string | null;
  }>;
}

export function FinanceView({
  report,
  resource,
  code,
  name,
}: {
  report: FinanceReport | null;
  resource: "farms" | "animals";
  code: string;
  name: string;
}) {
  const { locale } = useTranslation();
  const isNe = locale === "ne";
  const router = useRouter();
  const isFarm = resource === "farms";
  const basePath = `/farmer/${resource}/${encodeURIComponent(code)}`;
  const [showAllocation, setShowAllocation] = useState(false);
  const entryKey = useRef<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const [result, submitEntry, pending] = useActionState(async (_previous: AdminActionResult | null, form: FormData) => {
    entryKey.current ??= crypto.randomUUID();
    const response = await recordFinanceEntry(resource, code, entryKey.current, form);
    if (response.success) {
      entryKey.current = null;
      formRef.current?.reset();
      const entryMonth = String(form.get("entry_date")).slice(0, 7);
      if (!report || entryMonth !== report.month || report.page !== 1) {
        router.replace(`${basePath}?view=finance&month=${encodeURIComponent(entryMonth)}`);
      }
    }
    return response;
  }, null);

  const money = (cents: number) =>
    new Intl.NumberFormat(isNe ? "ne-NP" : "en", {
      style: "currency",
      currency: report?.currency ?? "NPR",
      currencyDisplay: "code",
    }).format(cents / 100);
  const kindLabels: Record<string, string> = isNe
    ? { income: "आम्दानी", expense: "प्रत्यक्ष खर्च", rent: "भाडा / लिज", shared_labor: "साझा कामदार", other_operating: "अन्य सञ्चालन खर्च" }
    : { income: "Income", expense: "Direct expense", rent: "Rent or lease", shared_labor: "Shared labour", other_operating: "Other operating cost" };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={isFarm ? (isNe ? "फार्मको हिसाब" : "Farm finances") : (isNe ? "पशुको हिसाब" : "Animal finances")}
        title={name}
        back={{ href: basePath, label: isNe ? "विवरणमा फर्कनुहोस्" : "Back to profile" }}
      />
      {!report ? (
        <Alert tone="warning">{isNe ? "हिसाब उपलब्ध छैन। पहुँच र महिना जाँच गर्नुहोस्।" : "Finances are unavailable. Check your access and the selected month."}</Alert>
      ) : (
        <>
          <form
            action={basePath}
            className="flex flex-wrap items-end gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              const params = new URLSearchParams({ view: "finance", month: String(new FormData(event.currentTarget).get("month")) });
              router.push(`${basePath}?${params}`);
            }}
          >
            <input type="hidden" name="view" value="finance" />
            <FormField label={isNe ? "महिना" : "Month"} htmlFor="finance-month">
              <Input key={report.month} id="finance-month" name="month" type="month" defaultValue={report.month} max={report.today.slice(0, 7)} required />
            </FormField>
            <Button type="submit" variant="secondary">{isNe ? "हेर्नुहोस्" : "View month"}</Button>
          </form>

          <dl className="grid gap-3 sm:grid-cols-3">
            {[
              { label: isNe ? "कुल आम्दानी" : "Total income", value: report.income },
              { label: isNe ? "कुल खर्च" : "Total expenses", value: report.expenses },
              { label: isNe ? "नाफा / नोक्सान" : "Profit / loss", value: report.profit },
            ].map(({ label, value }) => (
              <Card key={label}>
                <dt className="text-sm text-muted">{label}</dt>
                <dd className="mt-1 break-words text-lg font-bold text-ink">{money(value)}</dd>
              </Card>
            ))}
          </dl>

          {isFarm ? (
            <Card className="space-y-2 text-sm">
              <h2 className="font-bold text-ink">{isNe ? "आम्दानी र खर्चको विवरण" : "Income and expense breakdown"}</h2>
              <p>{isNe ? "पशु र फार्मका प्रत्यक्ष खर्च" : "Animal and farm direct expenses"} · {money(report.direct_expenses)}</p>
              <p>{isNe ? "फार्म सञ्चालन खर्च" : "Farm operating costs"} · {money(report.operating_cost)}</p>
              <p>{isNe ? "दूध बिक्रीको खुद रकम" : "Net milk sales included"} · {money(report.milk_income)}</p>
              <p>{isNe ? "दूध बिक्रीबाट लिन बाँकी" : "Milk sales receivable"} · {money(report.milk_receivable)}</p>
              <p className="text-muted">{isNe ? "दूध बिक्रीको रकम बिक्री मितिअनुसार स्वतः जोडिन्छ। सोही रकम फेरि प्रविष्ट नगर्नुहोस्।" : "Milk sales are included by sale date. Enter other income here."}</p>
            </Card>
          ) : (
            <Card className="space-y-2 text-sm">
              <h2 className="font-bold text-ink">{isNe ? "पशु नाफा-नोक्सान विवरण" : "Animal Profitability Breakdown"}</h2>
              <p>
                {isNe ? "प्रत्यक्ष आम्दानी" : "Direct income"} · {money(report.direct_income ?? report.income)}
                {(report.allocated_milk_income ?? 0) > 0 && (
                  <> · {isNe ? "बाँडिएको दूध आम्दानी" : "Allocated milk income"} ({(report.animal_milk_litres ?? 0).toFixed(1)} L): {money(report.allocated_milk_income ?? 0)}</>
                )}
              </p>
              <p>
                {isNe ? "प्रत्यक्ष खर्च" : "Direct expenses"} · {money(report.direct_expenses)}
                {(report.allocated_feed_cost ?? 0) > 0 && (
                  <> · {isNe ? "बाँडिएको दाना खर्च" : "Allocated shared feed"}: {money(report.allocated_feed_cost ?? 0)}</>
                )}
              </p>
              <p className="font-semibold">
                {isNe ? "सञ्चालन खर्च अघिको नाफा" : "Profit before operating cost"} · {money(report.profit_before_operating_cost ?? report.profit)}
              </p>
              {(report.unpriced_feeding_sessions_count ?? 0) > 0 && (
                <p className="text-xs text-amber-700">
                  {isNe
                    ? `${report.unpriced_feeding_sessions_count} दाना सत्रमा खरिद मूल्य छैन (शून्य मानिएको छैन)।`
                    : `${report.unpriced_feeding_sessions_count} feeding session(s) have no purchase price yet (not assumed as zero).`}
                </p>
              )}
              {report.allocated_operating_cost !== null && report.operating_cost > 0 && (
                <>
                  <label className="flex items-start gap-2 pt-1 font-semibold">
                    <input type="checkbox" checked={showAllocation} onChange={(event) => setShowAllocation(event.target.checked)} className="mt-0.5 size-4 accent-brand-600" />
                    {isNe ? "साझा सञ्चालन खर्चको अनुमानित हिस्सा देखाउनुहोस्" : "Show estimated share of farm operating costs"}
                  </label>
                  {showAllocation && (
                    <>
                      <p>{isNe ? "यस पशुको खर्च हिस्सा" : "This animal’s allocated share"} · {money(report.allocated_operating_cost)}</p>
                      <p className="font-semibold">{isNe ? "हिस्सा घटाएपछिको नाफा / नोक्सान" : "Net profit / loss after allocation"} · {money(report.net_profit_after_operating_cost ?? (report.profit - report.allocated_operating_cost))}</p>
                      <p className="text-muted">{isNe
                        ? `हालका ${report.allocation_count} सक्रिय पशुमा बराबर बाँडिएको रिपोर्टको अनुमान।`
                        : `Report estimate, split evenly across the ${report.allocation_count} animals currently active on this farm.`}</p>
                    </>
                  )}
                </>
              )}
            </Card>
          )}

          <Card className="space-y-4">
            <h2 className="font-bold text-ink">{isNe ? "आम्दानी वा खर्च थप्नुहोस्" : "Record income or an expense"}</h2>
            {isFarm && (
              <p className="text-sm text-muted">{isNe
                ? "पशुको अभिलेख फार्मको कुल हिसाबमा स्वतः समावेश हुन्छ। यहाँ फार्मका आफ्नै कारोबार र साझा सञ्चालन खर्च राख्नुहोस्।"
                : "Animal entries are included in farm totals automatically. Use this form for farm-level transactions and shared operating costs."}</p>
            )}
            {result && (
              <Alert tone={result.success ? "success" : "danger"}>
                {result.success ? (isNe ? "अभिलेख सुरक्षित भयो।" : "Entry saved.") : Object.values(result.errors ?? {}).flat()[0] ?? result.message}
              </Alert>
            )}
            <form ref={formRef} onSubmit={(event) => submitFarmerAction(event, submitEntry)} className="grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <FormField label={isNe ? "प्रकार" : "Type"} htmlFor="finance-kind" required>
                <Select id="finance-kind" name="kind" required>
                  <optgroup label={isNe ? "प्रत्यक्ष कारोबार" : "Direct entries"}>
                    {["income", "expense"].map((kind) => <option key={kind} value={kind}>{kindLabels[kind]}</option>)}
                  </optgroup>
                  {isFarm && (
                    <optgroup label={isNe ? "फार्म सञ्चालन खर्च" : "Farm operating costs"}>
                      {["rent", "shared_labor", "other_operating"].map((kind) => <option key={kind} value={kind}>{kindLabels[kind]}</option>)}
                    </optgroup>
                  )}
                </Select>
              </FormField>
              <FormField label={isNe ? "मिति" : "Date"} htmlFor="finance-date" required>
                <Input
                  key={report.month}
                  id="finance-date" name="entry_date" type="date" max={report.today}
                  defaultValue={report.today.startsWith(report.month) ? report.today : `${report.month}-01`}
                  required
                />
              </FormField>
              <FormField label={isNe ? "विवरण" : "Description"} htmlFor="finance-description" required>
                <Input id="finance-description" name="description" maxLength={200} required />
              </FormField>
              <FormField label={`${isNe ? "रकम" : "Amount"} (${report.currency})`} htmlFor="finance-amount" required>
                <Input id="finance-amount" name="amount" type="number" inputMode="decimal" min="0.01" max="999999999.99" step="0.01" required />
              </FormField>
              <Button type="submit" loading={pending}>{isNe ? "सुरक्षित गर्नुहोस्" : "Save entry"}</Button>
            </form>
          </Card>

          <Card className="space-y-3">
            <h2 className="font-bold text-ink">{isNe ? "महिनाको अभिलेख" : "Monthly entries"}</h2>
            {report.entries.length === 0 ? (
              <p className="text-sm text-muted">{isNe ? "यस महिनामा कुनै प्रविष्टि छैन।" : "There are no manual entries for this month."}</p>
            ) : (
              <ul className="divide-y divide-line">
                {report.entries.map((entry) => (
                  <li key={entry.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                    <div className="min-w-0">
                      <p className="break-words font-semibold">{entry.description}</p>
                      <p className="text-xs text-muted">{formatBusinessDate(entry.entry_date, locale)} · {kindLabels[entry.kind]}{entry.animal ? ` · ${entry.animal}` : ""}</p>
                    </div>
                    <p className="font-semibold">{entry.kind === "income" ? "" : "−"}{money(entry.amount_minor)}</p>
                  </li>
                ))}
              </ul>
            )}
            <div className="flex gap-2">
              {[
                { visible: report.page > 1, page: report.page - 1, label: isNe ? "अघिल्लो" : "Previous" },
                { visible: report.page < report.last_page, page: report.page + 1, label: isNe ? "अर्को" : "Next" },
              ].filter((item) => item.visible).map((item) => (
                <Link key={item.page} className={buttonStyles({ variant: "secondary", size: "sm" })} href={`${basePath}?view=finance&month=${report.month}&page=${item.page}`}>
                  {item.label}
                </Link>
              ))}
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
