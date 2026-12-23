"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { useState } from "react";

import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/ui/page-header";
import { Select } from "@/components/ui/select";
import { StatCard } from "@/components/ui/stat-card";
import { TabStrip } from "@/components/ui/tabs";
import { useTranslation } from "@/hooks/use-translation";

import { financeRequest } from "./finance-api";
import { formatMoney, type FinanceCategory } from "./finance-types";

interface AdminFinanceOverview {
  from: string;
  to: string;
  currency_summaries: Array<{
    currency: string;
    farms_count: number;
    total_income_minor: number;
    milk_income_minor: number;
    other_income_minor: number;
    direct_expenses_minor: number;
    operating_expenses_minor: number;
    total_expenses_minor: number;
    net_profit_minor: number;
    feed_purchases_minor: number;
    milk_receivables_minor: number;
  }>;
  farms: Array<{
    farm_code: string;
    farm_name: string;
    farmer_name: string | null;
    farmer_code: string | null;
    country_code: string;
    currency: string;
    active_animals_count: number;
    total_income_minor: number;
    direct_expenses_minor: number;
    operating_expenses_minor: number;
    total_expenses_minor: number;
    net_profit_minor: number;
    feed_purchases_minor: number;
  }>;
  categories: FinanceCategory[];
}

export function AdminFinanceView({ canManage }: { canManage: boolean }) {
  const { locale } = useTranslation();
  const isNe = locale === "ne";
  const queryClient = useQueryClient();

  const todayIso = new Date().toISOString().slice(0, 10);
  const monthStartIso = `${todayIso.slice(0, 7)}-01`;

  const [tab, setTab] = useState<"overview" | "categories">("overview");
  const [fromDate, setFromDate] = useState(monthStartIso);
  const [toDate, setToDate] = useState(todayIso);
  const [countryCode, setCountryCode] = useState("");
  const [categoryCode, setCategoryCode] = useState("");

  // Category modal
  const [catOpen, setCatOpen] = useState(false);
  const [catEntryType, setCatEntryType] = useState<"income" | "expense">("expense");
  const [catCostGroup, setCatCostGroup] = useState<"direct_expense" | "operating_cost">("direct_expense");
  const [catNameEn, setCatNameEn] = useState("");
  const [catNameNe, setCatNameNe] = useState("");
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ tone: "success" | "danger"; text: string } | null>(null);

  const overviewQuery = useQuery({
    queryKey: ["admin-finance-overview", fromDate, toDate, countryCode, categoryCode],
    queryFn: async () => {
      const params = new URLSearchParams({ from: fromDate, to: toDate });
      if (countryCode) params.set("country_code", countryCode);
      if (categoryCode) params.set("category_code", categoryCode);
      const res = await financeRequest<AdminFinanceOverview>(`/admin/finance/overview?${params}`);
      if (!res.success || !res.data) throw new Error(res.message);
      return res.data;
    },
  });

  async function saveCategory() {
    setBusy(true);
    try {
      const res = await financeRequest("/admin/finance/categories", "POST", {
        entry_type: catEntryType,
        cost_group: catEntryType === "income" ? "income" : catCostGroup,
        name_en: catNameEn,
        name_ne: catNameNe,
        is_active: true,
      });
      if (!res.success) {
        setFeedback({ tone: "danger", text: res.message });
        return;
      }
      setCatOpen(false);
      setCatNameEn("");
      setCatNameNe("");
      setFeedback({ tone: "success", text: isNe ? "वित्तीय शीर्षक थपियो।" : "Finance category created." });
      await queryClient.invalidateQueries({ queryKey: ["admin-finance-overview"] });
    } finally {
      setBusy(false);
    }
  }

  async function toggleCategory(cat: FinanceCategory) {
    setBusy(true);
    try {
      await financeRequest(`/admin/finance/categories/${cat.id}`, "PATCH", {
        is_active: !cat.is_active,
      });
      await queryClient.invalidateQueries({ queryKey: ["admin-finance-overview"] });
    } finally {
      setBusy(false);
    }
  }

  const data = overviewQuery.data;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={isNe ? "प्रशासन वित्त" : "Admin Finance"}
        title={isNe ? "फार्म वित्त निरीक्षण र शीर्षक व्यवस्थापन" : "Farm Finance Oversight & Categories"}
        description={
          isNe
            ? "NPR र INR मुद्राहरू अलग-अलग देखाइन्छन्; कहिल्यै मिसाइँदैन।"
            : "Currencies (NPR vs. INR) are strictly separated and never summed together."
        }
        actions={
          canManage ? (
            <Button size="sm" onClick={() => setCatOpen(true)}>
              <Plus className="size-4" />
              {isNe ? "नयाँ शीर्षक थप्नुहोस्" : "Add Category"}
            </Button>
          ) : undefined
        }
      />

      {feedback && <Alert tone={feedback.tone}>{feedback.text}</Alert>}

      <TabStrip<"overview" | "categories">
        ariaLabel="Admin Finance sections"
        value={tab}
        onChange={setTab}
        items={[
          { id: "overview", label: isNe ? "वित्तीय सारांश" : "Financial Overview" },
          { id: "categories", label: isNe ? "आम्दानी / खर्च शीर्षक" : "Finance Categories" },
        ]}
      />

      {tab === "overview" && (
        <div className="space-y-4">
          <Card className="flex flex-wrap items-end gap-3 p-4">
            <FormField label={isNe ? "सुरु मिति" : "From"} htmlFor="af-from">
              <Input id="af-from" type="date" value={fromDate} max={toDate} onChange={(e) => setFromDate(e.target.value)} />
            </FormField>
            <FormField label={isNe ? "अन्त्य मिति" : "To"} htmlFor="af-to">
              <Input id="af-to" type="date" value={toDate} max={todayIso} onChange={(e) => setToDate(e.target.value)} />
            </FormField>
            <FormField label={isNe ? "देश" : "Country"} htmlFor="af-country">
              <Select id="af-country" value={countryCode} onChange={(e) => setCountryCode(e.target.value)}>
                <option value="">{isNe ? "सबै देश" : "All Countries"}</option>
                <option value="NP">Nepal (NPR)</option>
                <option value="IN">India (INR)</option>
              </Select>
            </FormField>
            <FormField label={isNe ? "शीर्षक" : "Category"} htmlFor="af-cat">
              <Select id="af-cat" value={categoryCode} onChange={(e) => setCategoryCode(e.target.value)}>
                <option value="">{isNe ? "सबै शीर्षक" : "All Categories"}</option>
                {(data?.categories ?? []).map((c) => (
                  <option key={c.code} value={c.code}>
                    {isNe ? c.name_ne : c.name_en}
                  </option>
                ))}
              </Select>
            </FormField>
          </Card>

          {overviewQuery.isLoading ? (
            <Card className="p-6 text-center text-sm text-muted">Loading...</Card>
          ) : data ? (
            <>
              {/* Separate summary block per currency — NEVER mixed */}
              {data.currency_summaries.map((cs) => (
                <div key={cs.currency} className="space-y-2">
                  <h2 className="text-sm font-bold text-ink">
                    {cs.currency} · {cs.farms_count} {isNe ? "फार्महरू" : "Farms"}
                  </h2>
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <StatCard
                      label={isNe ? "कुल आम्दानी" : "Total Income"}
                      value={formatMoney(cs.total_income_minor, cs.currency, isNe)}
                      tone="green"
                    />
                    <StatCard
                      label={isNe ? "प्रत्यक्ष खर्च" : "Direct Expenses"}
                      value={formatMoney(cs.direct_expenses_minor, cs.currency, isNe)}
                      tone="orange"
                    />
                    <StatCard
                      label={isNe ? "सञ्चालन खर्च" : "Operating Costs"}
                      value={formatMoney(cs.operating_expenses_minor, cs.currency, isNe)}
                      tone="amber"
                    />
                    <StatCard
                      label={isNe ? "खुद नाफा / नोक्सान" : "Net Profit / Loss"}
                      value={formatMoney(cs.net_profit_minor, cs.currency, isNe)}
                      tone={cs.net_profit_minor >= 0 ? "green" : "red"}
                    />
                  </div>
                </div>
              ))}

              <Card className="overflow-x-auto p-4">
                <h2 className="mb-3 text-sm font-bold text-ink">
                  {isNe ? "फार्म-अनुसार नाफा-नोक्सान तुलना" : "Farm Profitability Comparison"}
                </h2>
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-line text-xs text-muted">
                    <tr>
                      <th className="py-2 pr-3">{isNe ? "फार्म" : "Farm"}</th>
                      <th className="py-2 pr-3">{isNe ? "देश / मुद्रा" : "Country / Currency"}</th>
                      <th className="py-2 pr-3 text-right">{isNe ? "आम्दानी" : "Income"}</th>
                      <th className="py-2 pr-3 text-right">{isNe ? "खर्च (P&L)" : "Expenses (P&L)"}</th>
                      <th className="py-2 text-right">{isNe ? "खुद नाफा" : "Net Profit"}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {data.farms.map((f) => (
                      <tr key={f.farm_code}>
                        <td className="py-2 pr-3">
                          <p className="font-semibold text-ink">{f.farm_name}</p>
                          <p className="text-xs text-muted">
                            {f.farm_code} {f.farmer_name ? `· ${f.farmer_name}` : ""}
                          </p>
                        </td>
                        <td className="py-2 pr-3">
                          <Badge tone="neutral">
                            {f.country_code} · {f.currency}
                          </Badge>
                        </td>
                        <td className="py-2 pr-3 text-right">{formatMoney(f.total_income_minor, f.currency, isNe)}</td>
                        <td className="py-2 pr-3 text-right">{formatMoney(f.total_expenses_minor, f.currency, isNe)}</td>
                        <td className={`py-2 text-right font-bold ${f.net_profit_minor >= 0 ? "text-emerald-700" : "text-danger-700"}`}>
                          {formatMoney(f.net_profit_minor, f.currency, isNe)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </Card>
            </>
          ) : null}
        </div>
      )}

      {tab === "categories" && data && (
        <Card className="overflow-x-auto p-4">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-line text-xs text-muted">
              <tr>
                <th className="py-2 pr-3">Code</th>
                <th className="py-2 pr-3">नेपाली नाम</th>
                <th className="py-2 pr-3">English Name</th>
                <th className="py-2 pr-3">Group</th>
                <th className="py-2 pr-3">Status</th>
                {canManage && <th className="py-2 text-right">Action</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {data.categories.map((c) => (
                <tr key={c.id}>
                  <td className="py-2 pr-3 font-mono text-xs">{c.code}</td>
                  <td className="py-2 pr-3">{c.name_ne}</td>
                  <td className="py-2 pr-3">{c.name_en}</td>
                  <td className="py-2 pr-3">
                    <Badge tone={c.entry_type === "income" ? "success" : c.cost_group === "operating_cost" ? "warning" : "info"}>
                      {c.cost_group}
                    </Badge>
                  </td>
                  <td className="py-2 pr-3">
                    <Badge tone={c.is_active ? "success" : "neutral"}>
                      {c.is_active ? "Active" : "Inactive"}
                    </Badge>
                  </td>
                  {canManage && (
                    <td className="py-2 text-right">
                      <Button size="sm" variant="outline" onClick={() => toggleCategory(c)} loading={busy}>
                        {c.is_active ? "Disable" : "Enable"}
                      </Button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      <Dialog open={catOpen} onClose={() => setCatOpen(false)} title={isNe ? "नयाँ वित्तीय शीर्षक" : "New Finance Category"}>
        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label="Type" htmlFor="c-type">
              <Select id="c-type" value={catEntryType} onChange={(e) => setCatEntryType(e.target.value as "income" | "expense")}>
                <option value="income">Income</option>
                <option value="expense">Expense</option>
              </Select>
            </FormField>
            {catEntryType === "expense" && (
              <FormField label="Cost Group" htmlFor="c-group">
                <Select id="c-group" value={catCostGroup} onChange={(e) => setCatCostGroup(e.target.value as "direct_expense" | "operating_cost")}>
                  <option value="direct_expense">Direct Expense</option>
                  <option value="operating_cost">Operating Cost</option>
                </Select>
              </FormField>
            )}
          </div>
          <FormField label="English Name" htmlFor="c-en" required>
            <Input id="c-en" value={catNameEn} onChange={(e) => setCatNameEn(e.target.value)} />
          </FormField>
          <FormField label="नेपाली नाम" htmlFor="c-ne" required>
            <Input id="c-ne" value={catNameNe} onChange={(e) => setCatNameNe(e.target.value)} />
          </FormField>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setCatOpen(false)}>Cancel</Button>
            <Button onClick={saveCategory} loading={busy}>Save Category</Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
