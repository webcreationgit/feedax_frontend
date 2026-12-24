"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  CheckCircle2,
  Download,
  Plus,
  Repeat,
  Trash2,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";

import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button, buttonStyles } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/ui/page-header";
import { Select } from "@/components/ui/select";
import { StatCard } from "@/components/ui/stat-card";
import { TabStrip } from "@/components/ui/tabs";
import type { PickerAnimalOption, PickerFarmOption } from "@/features/admin/picker-data";
import { useTranslation } from "@/hooks/use-translation";
import { formatBusinessDate } from "@/lib/i18n/format";

import { financeRequest } from "./finance-api";
import {
  formatMoney,
  originLabel,
  paymentLabel,
  paymentTone,
  type FinanceLedgerRow,
  type FinanceScope,
  type FinanceWorkspace,
  type VariableReminder,
} from "./finance-types";

type FinanceTab = "overview" | "income" | "expenses" | "pnl";

export function FarmerFinanceWorkspace({
  farms,
  animals,
  initialFarmCode,
  initialTab = "overview",
  hideTabs = false,
  openAddOnLoad = false,
}: {
  farms: PickerFarmOption[];
  animals: PickerAnimalOption[];
  initialFarmCode?: string;
  initialTab?: FinanceTab;
  hideTabs?: boolean;
  openAddOnLoad?: boolean;
}) {
  const { locale } = useTranslation();
  const isNe = locale === "ne";
  const queryClient = useQueryClient();

  const [selectedFarm, setSelectedFarm] = useState<string>(
    initialFarmCode || farms[0]?.farm_code || "",
  );
  const [activeTab, setActiveTab] = useState<FinanceTab>(initialTab);
  const [incomeFilter, setIncomeFilter] = useState<"all" | "animal" | "farm">("all");
  const [expenseFilter, setExpenseFilter] = useState<"all" | "animal" | "operating" | "recurring">("all");
  const [pnlView, setPnlView] = useState<"farm" | "animal">("farm");

  const todayIso = new Date().toISOString().slice(0, 10);
  const monthStartIso = `${todayIso.slice(0, 7)}-01`;
  const [fromDate, setFromDate] = useState(monthStartIso);
  const [toDate, setToDate] = useState(todayIso);

  const [entryModal, setEntryModal] = useState<{
    open: boolean;
    entryType: "income" | "expense";
    prefill?: VariableReminder | null;
  }>({ open: false, entryType: "expense", prefill: null });

  const [recurringModalOpen, setRecurringModalOpen] = useState(false);
  const [paymentModalRow, setPaymentModalRow] = useState<FinanceLedgerRow | null>(null);
  const [paymentAmount, setPaymentAmount] = useState("");
  const [feedback, setFeedback] = useState<{ tone: "success" | "danger" | "warning"; text: string } | null>(null);

  // Entry form state
  const [entryKey, setEntryKey] = useState("");
  const [entryCategory, setEntryCategory] = useState("");
  const [entryScope, setEntryScope] = useState<FinanceScope>("farm");
  const [entryAnimalCode, setEntryAnimalCode] = useState("");
  const [entrySelectedAnimalCodes, setEntrySelectedAnimalCodes] = useState<string[]>([]);
  const [entryDate, setEntryDate] = useState(todayIso);
  const [entryAmount, setEntryAmount] = useState("");
  const [entryPaymentStatus, setEntryPaymentStatus] = useState<"paid" | "partial" | "unpaid">("paid");
  const [entryPaidAmount, setEntryPaidAmount] = useState("");
  const [entryDescription, setEntryDescription] = useState("");
  const [entryNotes, setEntryNotes] = useState("");
  const [duplicateWarning, setDuplicateWarning] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Recurring form state
  const [recTitle, setRecTitle] = useState("");
  const [recCategory, setRecCategory] = useState("rent_lease");
  const [recMode, setRecMode] = useState<"fixed" | "variable">("fixed");
  const [recAmount, setRecAmount] = useState("");
  const [recFrequency, setRecFrequency] = useState<"weekly" | "monthly" | "quarterly" | "yearly">("monthly");
  const [recStartDate, setRecStartDate] = useState(monthStartIso);
  const [recDueDay, setRecDueDay] = useState("1");
  const [recEndDate, setRecEndDate] = useState("");

  useEffect(() => {
    if (!selectedFarm && farms.length > 0) {
      setSelectedFarm(farms[0].farm_code);
    }
  }, [farms, selectedFarm]);

  const openedAddRef = useRef(false);

  const farmAnimals = useMemo(
    () =>
      animals.filter(
        (a) => a.farm_code === selectedFarm && (a.animal_status === "active" || !a.animal_status),
      ),
    [animals, selectedFarm],
  );

  const workspaceQuery = useQuery({
    queryKey: ["farmer-finance-workspace", selectedFarm, fromDate, toDate],
    enabled: Boolean(selectedFarm),
    queryFn: async () => {
      const params = new URLSearchParams({ from: fromDate, to: toDate });
      const res = await financeRequest<FinanceWorkspace>(
        `/farms/${encodeURIComponent(selectedFarm)}/finance/workspace?${params}`,
      );
      if (!res.success || !res.data) {
        throw new Error(res.message || "Failed to load farm finance data.");
      }
      return res.data;
    },
  });

  const ws = workspaceQuery.data;
  const currency = ws?.currency ?? "NPR";

  useEffect(() => {
    if (!openAddOnLoad || !ws || openedAddRef.current) return;
    openedAddRef.current = true;
    if (initialTab === "income") openNewEntry("income");
    if (initialTab === "expenses") openNewEntry("expense");
  }, [openAddOnLoad, ws, initialTab]);

  const operationalCategoryCodes = useMemo(
    () =>
      new Set([
        "milk_sale",
        "feed_consumption",
        "supplement_consumption",
        "forage_consumption",
        "vaccination",
        "deworming",
        "veterinary_treatment",
      ]),
    [],
  );

  const categoriesForType = useMemo(() => {
    const list = ws?.categories ?? [];
    return list.filter(
      (c) =>
        c.is_active &&
        c.entry_type === entryModal.entryType &&
        !operationalCategoryCodes.has(c.code),
    );
  }, [ws?.categories, entryModal.entryType, operationalCategoryCodes]);

  const operatingCategories = useMemo(
    () => (ws?.categories ?? []).filter((c) => c.is_active && c.cost_group === "operating_cost"),
    [ws?.categories],
  );

  function openNewEntry(type: "income" | "expense", prefill?: VariableReminder | null) {
    setEntryKey(crypto.randomUUID());
    setDuplicateWarning(null);
    setEntryModal({ open: true, entryType: type, prefill: prefill ?? null });
    const defaultCat =
      prefill?.category_code ??
      (ws?.categories ?? []).find(
        (c) =>
          c.is_active &&
          c.entry_type === type &&
          !["milk_sale", "feed_consumption", "supplement_consumption", "forage_consumption", "vaccination"].includes(
            c.code,
          ),
      )?.code ??
      (type === "income" ? "other_income" : "other_direct_expense");
    setEntryCategory(defaultCat);
    setEntryScope("farm");
    setEntryAnimalCode(farmAnimals[0]?.animal_code ?? "");
    setEntrySelectedAnimalCodes([]);
    setEntryDate(prefill?.suggested_entry_date ?? todayIso);
    setEntryAmount(prefill?.hint_amount_minor ? String(prefill.hint_amount_minor / 100) : "");
    setEntryPaymentStatus("paid");
    setEntryPaidAmount("");
    setEntryDescription(prefill ? `${prefill.title} (${prefill.period_label})` : "");
    setEntryNotes("");
  }

  async function handleSaveEntry(allowDuplicate = false) {
    if (!selectedFarm) return;
    setSubmitting(true);
    setDuplicateWarning(null);
    try {
      const selectedCat = (ws?.categories ?? []).find((c) => c.code === entryCategory);
      const isOperating = selectedCat?.cost_group === "operating_cost";
      const resolvedScope: FinanceScope = isOperating ? "farm" : entryScope;

      const res = await financeRequest(
        `/farms/${encodeURIComponent(selectedFarm)}/finances`,
        "POST",
        {
          entry_key: entryKey || crypto.randomUUID(),
          entry_type: entryModal.entryType,
          category_code: entryCategory,
          scope: resolvedScope,
          animal_code: resolvedScope === "animal" ? entryAnimalCode : undefined,
          selected_animal_codes:
            resolvedScope === "selected_animals" ? entrySelectedAnimalCodes : undefined,
          entry_date: entryDate,
          amount: entryAmount,
          payment_status: entryPaymentStatus,
          paid_amount: entryPaymentStatus === "partial" ? entryPaidAmount : undefined,
          description: entryDescription,
          notes: entryNotes || undefined,
          recurring_expense_id: entryModal.prefill?.recurring_expense_id,
          period_key: entryModal.prefill?.period_key,
          allow_duplicate: allowDuplicate,
        },
      );

      if (res.status === 409) {
        setDuplicateWarning(res.message);
        return;
      }

      if (!res.success) {
        setFeedback({ tone: "danger", text: res.message });
        return;
      }

      setEntryModal({ open: false, entryType: "expense", prefill: null });
      setFeedback({
        tone: "success",
        text: isNe ? "आर्थिक अभिलेख सुरक्षित भयो।" : "Financial entry saved.",
      });
      await queryClient.invalidateQueries({ queryKey: ["farmer-finance-workspace"] });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSaveRecurring() {
    if (!selectedFarm) return;
    setSubmitting(true);
    try {
      const res = await financeRequest(
        `/farms/${encodeURIComponent(selectedFarm)}/recurring-expenses`,
        "POST",
        {
          recurring_key: crypto.randomUUID(),
          title: recTitle,
          category_code: recCategory,
          expense_mode: recMode,
          amount: recMode === "fixed" ? recAmount : recAmount || undefined,
          frequency: recFrequency,
          start_date: recStartDate,
          due_day: recDueDay ? Number(recDueDay) : undefined,
          end_date: recEndDate || undefined,
          is_active: true,
        },
      );

      if (!res.success) {
        setFeedback({ tone: "danger", text: res.message });
        return;
      }

      setRecurringModalOpen(false);
      setRecTitle("");
      setRecAmount("");
      setFeedback({
        tone: "success",
        text: isNe ? "नियमित खर्च सेटअप सुरक्षित भयो।" : "Recurring operating expense saved.",
      });
      await queryClient.invalidateQueries({ queryKey: ["farmer-finance-workspace"] });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRecordPayment() {
    if (!selectedFarm || !paymentModalRow) return;
    setSubmitting(true);
    try {
      const res = await financeRequest(
        `/farms/${encodeURIComponent(selectedFarm)}/finances/entries/${paymentModalRow.id}/payment`,
        "POST",
        { paid_amount: paymentAmount },
      );
      if (!res.success) {
        setFeedback({ tone: "danger", text: res.message });
        return;
      }
      setPaymentModalRow(null);
      setFeedback({
        tone: "success",
        text: isNe ? "भुक्तानी स्थिति अद्यावधिक भयो।" : "Payment updated.",
      });
      await queryClient.invalidateQueries({ queryKey: ["farmer-finance-workspace"] });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleVoidEntry(row: FinanceLedgerRow) {
    if (!selectedFarm || !row.is_editable_here) return;
    const res = await financeRequest(
      `/farms/${encodeURIComponent(selectedFarm)}/finances/entries/${row.id}`,
      "DELETE",
    );
    if (!res.success) {
      setFeedback({ tone: "danger", text: res.message });
      return;
    }
    setFeedback({
      tone: "success",
      text: isNe ? "अभिलेख हटाइयो।" : "Entry removed.",
    });
    await queryClient.invalidateQueries({ queryKey: ["farmer-finance-workspace"] });
  }

  const pdfBase = `/api/reports/pdf?farm_code=${encodeURIComponent(selectedFarm)}&from=${encodeURIComponent(fromDate)}&to=${encodeURIComponent(toDate)}&language=${locale}`;

  if (farms.length === 0) {
    return (
      <div className="space-y-4">
        <PageHeader
          title={isNe ? "फार्म वित्त व्यवस्थापन" : "Farm Finance"}
          description={
            isNe
              ? "आम्दानी, खर्च र नाफा-नोक्सान हेर्न पहिले फार्म दर्ता गर्नुहोस्।"
              : "Register a farm first to track income, expenses, and profitability."
          }
        />
        <Alert tone="info">
          {isNe ? "कुनै फार्म फेला परेन।" : "No farms available for your account yet."}
        </Alert>
      </div>
    );
  }

  const selectedCatObj = (ws?.categories ?? []).find((c) => c.code === entryCategory);
  const isOperatingEntry = selectedCatObj?.cost_group === "operating_cost";

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={isNe ? "फार्म वित्त" : "Farm Finance"}
        title={
          initialTab === "income"
            ? isNe
              ? "आम्दानी"
              : "Income"
            : initialTab === "expenses"
              ? isNe
                ? "खर्च"
                : "Expenses"
              : initialTab === "pnl"
                ? isNe
                  ? "नाफा र नोक्सान"
                  : "Profit & Loss"
                : isNe
                  ? "फार्म वित्त"
                  : "Farm Finance"
        }
        description={
          initialTab === "income"
            ? isNe
              ? "दूध बिक्री स्वतः आम्दानीमा आउँछ। अन्य आम्दानी यहाँ थप्नुहोस्।"
              : "Milk sales appear automatically. Add other farm income here."
            : initialTab === "expenses"
              ? isNe
                ? "दाना, उपचार र खोप खर्च स्वतः आउँछन्। सञ्चालन खर्च यहाँ थप्नुहोस्।"
                : "Feed, treatment, and vaccination costs appear automatically. Add operating expenses here."
              : initialTab === "pnl"
                ? isNe
                  ? "वास्तविक आम्दानी र खर्चबाट नाफा-नोक्सान। नगद प्रवाह अलग देखिन्छ।"
                  : "Profit and loss from recorded income and expenses. Cash flow is shown separately."
                : isNe
                  ? "दूध बिक्री, दाना उपभोग, उपचार, खोप र सञ्चालन खर्च स्वतः एकीकृत हुन्छन्।"
                  : "Milk sales, feed consumption, treatments, vaccinations, and operating costs stay unified without double entry."
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {initialTab !== "expenses" && initialTab !== "pnl" ? (
              <Button size="sm" onClick={() => openNewEntry("income")}>
                <Plus className="size-4" />
                {isNe ? "आम्दानी थप्नुहोस्" : "Add Income"}
              </Button>
            ) : null}
            {initialTab !== "income" && initialTab !== "pnl" ? (
              <Button size="sm" variant={initialTab === "expenses" ? "primary" : "secondary"} onClick={() => openNewEntry("expense")}>
                <Plus className="size-4" />
                {isNe ? "खर्च थप्नुहोस्" : "Add Expense"}
              </Button>
            ) : null}
            {initialTab === "expenses" || initialTab === "overview" ? (
              <Button size="sm" variant="outline" onClick={() => setRecurringModalOpen(true)}>
                <Repeat className="size-4" />
                {isNe ? "नियमित खर्च" : "Recurring Cost"}
              </Button>
            ) : null}
          </div>
        }
      />

      {feedback && (
        <Alert tone={feedback.tone}>
          <div className="flex items-center justify-between gap-2">
            <span>{feedback.text}</span>
            <button
              type="button"
              className="text-xs underline"
              onClick={() => setFeedback(null)}
            >
              {isNe ? "बन्द" : "Dismiss"}
            </button>
          </div>
        </Alert>
      )}

      {/* Filter Bar */}
      <Card className="flex flex-wrap items-end gap-3 p-4">
        {farms.length > 1 && (
          <FormField label={isNe ? "फार्म" : "Farm"} htmlFor="fin-farm">
            <Select
              id="fin-farm"
              value={selectedFarm}
              onChange={(e) => setSelectedFarm(e.target.value)}
            >
              {farms.map((f) => (
                <option key={f.farm_code} value={f.farm_code}>
                  {f.farm_name} ({f.farm_code})
                </option>
              ))}
            </Select>
          </FormField>
        )}
        <FormField label={isNe ? "सुरु मिति" : "From"} htmlFor="fin-from">
          <Input
            id="fin-from"
            type="date"
            value={fromDate}
            max={toDate}
            onChange={(e) => setFromDate(e.target.value)}
          />
        </FormField>
        <FormField label={isNe ? "अन्त्य मिति" : "To"} htmlFor="fin-to">
          <Input
            id="fin-to"
            type="date"
            value={toDate}
            max={todayIso}
            onChange={(e) => setToDate(e.target.value)}
          />
        </FormField>
        <div className="ml-auto flex flex-wrap gap-2">
          <a
            href={`${pdfBase}&module=farm_finance_pnl`}
            target="_blank"
            rel="noreferrer"
            className={buttonStyles({ variant: "secondary", size: "sm" })}
          >
            <Download className="size-4" />
            {isNe ? "नाफा-नोक्सान PDF" : "P&L PDF"}
          </a>
          <a
            href={`${pdfBase}&module=animal_profitability`}
            target="_blank"
            rel="noreferrer"
            className={buttonStyles({ variant: "secondary", size: "sm" })}
          >
            <Download className="size-4" />
            {isNe ? "पशु नाफा PDF" : "Animal Profit PDF"}
          </a>
        </div>
      </Card>

      {!hideTabs && (
        <TabStrip<FinanceTab>
          ariaLabel={isNe ? "फार्म वित्त खण्डहरू" : "Farm Finance sections"}
          value={activeTab}
          onChange={setActiveTab}
          items={[
            { id: "overview", label: isNe ? "सारांश" : "Overview" },
            { id: "income", label: isNe ? "आम्दानी" : "Income" },
            { id: "expenses", label: isNe ? "खर्चहरू" : "Expenses" },
            { id: "pnl", label: isNe ? "नाफा-नोक्सान" : "Profit & Loss" },
          ]}
        />
      )}

      {workspaceQuery.isLoading ? (
        <Card className="p-8 text-center text-sm text-muted">
          {isNe ? "वित्तीय विवरण लोड हुँदैछ..." : "Loading farm financial summary..."}
        </Card>
      ) : workspaceQuery.isError || !ws ? (
        <Alert tone="danger">
          {(workspaceQuery.error as Error)?.message ||
            (isNe ? "वित्तीय विवरण लोड गर्न सकिएन।" : "Could not load farm finance data.")}
        </Alert>
      ) : (
        <>
          {/* Variable recurring bill reminders */}
          {ws.variable_reminders.length > 0 && (
            <Alert tone="warning">
              <div className="space-y-2">
                <p className="font-semibold">
                  {isNe
                    ? "परिवर्तनशील नियमित बिल प्रविष्ट गर्न बाँकी छ:"
                    : "Variable recurring expenses ready to enter:"}
                </p>
                <div className="flex flex-wrap gap-2">
                  {ws.variable_reminders.map((rem) => (
                    <Button
                      key={`${rem.recurring_expense_id}-${rem.period_key}`}
                      size="sm"
                      variant="secondary"
                      onClick={() => openNewEntry("expense", rem)}
                    >
                      {rem.title} ({rem.period_label})
                    </Button>
                  ))}
                </div>
              </div>
            </Alert>
          )}

          {/* Unpriced feeding sessions notice */}
          {ws.summary.unpriced_feeding_sessions_count > 0 && (
            <Alert tone="info">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span>
                  {isNe
                    ? `${ws.summary.unpriced_feeding_sessions_count} दाना खुवाइएको अभिलेखमा खरिद मूल्य छैन (शून्य मानिएको छैन)।`
                    : `${ws.summary.unpriced_feeding_sessions_count} confirmed feeding session(s) have no purchase price yet (not assumed as zero).`}
                </span>
                <Link
                  href="/farmer/feed/purchases"
                  className="font-semibold text-brand-700 underline"
                >
                  {isNe ? "दाना खरिद थप्नुहोस्" : "Add Feed Purchase"}
                </Link>
              </div>
            </Alert>
          )}

          {activeTab === "overview" && (
            <div className="space-y-5">
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <StatCard
                  label={isNe ? "कुल आम्दानी" : "Total Income"}
                  value={formatMoney(ws.summary.total_income_minor, currency, isNe)}
                  hint={`${isNe ? "दूध बिक्री" : "Milk sales"}: ${formatMoney(ws.summary.milk_income_minor, currency, isNe)}`}
                  tone="green"
                  icon={<ArrowUpRight className="size-4" />}
                />
                <StatCard
                  label={isNe ? "कुल खर्च (P&L)" : "Total Expenses (P&L)"}
                  value={formatMoney(ws.summary.total_expenses_minor, currency, isNe)}
                  hint={`${isNe ? "प्रत्यक्ष" : "Direct"} ${formatMoney(ws.summary.direct_expenses_minor, currency, isNe)} · ${isNe ? "सञ्चालन" : "Op."} ${formatMoney(ws.summary.operating_expenses_minor, currency, isNe)}`}
                  tone="orange"
                  icon={<ArrowDownRight className="size-4" />}
                />
                <StatCard
                  label={isNe ? "खुद नाफा / नोक्सान" : "Net Profit / Loss"}
                  value={formatMoney(ws.summary.net_profit_minor, currency, isNe)}
                  hint={`${isNe ? "सकल नाफा" : "Gross profit"}: ${formatMoney(ws.summary.gross_profit_minor, currency, isNe)}`}
                  tone={ws.summary.net_profit_minor >= 0 ? "green" : "red"}
                  icon={<Wallet className="size-4" />}
                />
                <StatCard
                  label={isNe ? "खुद नगद प्रवाह" : "Net Cash Flow"}
                  value={formatMoney(ws.summary.net_cash_flow_minor, currency, isNe)}
                  hint={`${isNe ? "लिन बाँकी" : "Receivable"} ${formatMoney(ws.summary.total_outstanding_receivables_minor, currency, isNe)} · ${isNe ? "तिर्न बाँकी" : "Payable"} ${formatMoney(ws.summary.total_outstanding_payables_minor, currency, isNe)}`}
                  tone="slate"
                />
              </div>

              {/* Feed Purchase vs Consumption separation card */}
              <Card className="p-4">
                <h2 className="text-sm font-bold text-ink">
                  {isNe ? "दाना खरिद, मौज्दात र उपभोग स्पष्टता" : "Feed Purchases vs. Consumption Costing"}
                </h2>
                <p className="mt-1 text-xs text-muted">
                  {isNe
                    ? "नाफा-नोक्सानमा केवल खुवाइएको दानाको उपभोग खर्च मात्र जोडिन्छ; खरिद गरिएको रकम नगद प्रवाह र बाँकी मौज्दातमा देखिन्छ।"
                    : "Profit & Loss counts only actual feed consumption cost (weighted average); purchases are tracked separately under cash flow and remaining stock."}
                </p>
                <div className="mt-3 grid gap-3 sm:grid-cols-3 text-sm">
                  <div className="rounded-lg border border-line bg-canvas p-3">
                    <p className="text-xs text-muted">{isNe ? "अवधिमा दाना खरिद" : "Period Feed Purchases"}</p>
                    <p className="mt-1 font-bold text-ink">{formatMoney(ws.summary.feed_purchase_value_minor, currency, isNe)}</p>
                  </div>
                  <div className="rounded-lg border border-line bg-canvas p-3">
                    <p className="text-xs text-muted">{isNe ? "दाना भुक्तानी गरियो" : "Feed Cash Paid"}</p>
                    <p className="mt-1 font-bold text-ink">{formatMoney(ws.summary.feed_paid_minor, currency, isNe)}</p>
                  </div>
                  <div className="rounded-lg border border-line bg-canvas p-3">
                    <p className="text-xs text-muted">{isNe ? "बाँकी दाना मौज्दात मूल्य" : "Remaining Feed Stock Value"}</p>
                    <p className="mt-1 font-bold text-brand-700">{formatMoney(ws.summary.remaining_feed_stock_value_minor, currency, isNe)}</p>
                  </div>
                </div>
              </Card>

              {/* Monthly Trend Table */}
              <Card className="p-4">
                <h2 className="mb-3 text-sm font-bold text-ink">
                  {isNe ? "मासिक वित्तीय प्रवृत्ति" : "Monthly Financial Trend"}
                </h2>
                <div className="space-y-2 md:hidden">
                  {ws.monthly_trend.map((m) => (
                    <div key={m.month} className="rounded-lg border border-line p-3 text-sm">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-semibold text-ink">{m.label}</p>
                        <p className={`font-bold ${m.net_profit_minor >= 0 ? "text-emerald-700" : "text-danger-700"}`}>
                          {formatMoney(m.net_profit_minor, currency, isNe)}
                        </p>
                      </div>
                      <p className="mt-1 text-xs text-muted">
                        {isNe ? "आम्दानी" : "Income"} {formatMoney(m.income_minor, currency, isNe)}
                        {" · "}
                        {isNe ? "खर्च" : "Expenses"}{" "}
                        {formatMoney(m.direct_expenses_minor + m.operating_expenses_minor, currency, isNe)}
                      </p>
                    </div>
                  ))}
                </div>
                <div className="hidden overflow-x-auto md:block">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-line text-xs text-muted">
                    <tr>
                      <th className="py-2 pr-3">{isNe ? "महिना" : "Month"}</th>
                      <th className="py-2 pr-3">{isNe ? "आम्दानी" : "Income"}</th>
                      <th className="py-2 pr-3">{isNe ? "प्रत्यक्ष खर्च" : "Direct"}</th>
                      <th className="py-2 pr-3">{isNe ? "सञ्चालन खर्च" : "Operating"}</th>
                      <th className="py-2 text-right">{isNe ? "खुद नाफा" : "Net Profit"}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {ws.monthly_trend.map((m) => (
                      <tr key={m.month}>
                        <td className="py-2 pr-3 font-medium">{m.label}</td>
                        <td className="py-2 pr-3">{formatMoney(m.income_minor, currency, isNe)}</td>
                        <td className="py-2 pr-3">{formatMoney(m.direct_expenses_minor, currency, isNe)}</td>
                        <td className="py-2 pr-3">{formatMoney(m.operating_expenses_minor, currency, isNe)}</td>
                        <td className={`py-2 text-right font-semibold ${m.net_profit_minor >= 0 ? "text-emerald-700" : "text-danger-700"}`}>
                          {formatMoney(m.net_profit_minor, currency, isNe)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                </div>
              </Card>
            </div>
          )}

          {activeTab === "income" && (
            <Card className="overflow-x-auto p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      ["all", isNe ? "सबै आम्दानी" : "All Income"],
                      ["animal", isNe ? "पशु आम्दानी" : "Animal Income"],
                      ["farm", isNe ? "फार्म आम्दानी" : "Farm Income"],
                    ] as const
                  ).map(([id, label]) => (
                    <Button
                      key={id}
                      size="sm"
                      variant={incomeFilter === id ? "primary" : "secondary"}
                      onClick={() => setIncomeFilter(id)}
                    >
                      {label}
                    </Button>
                  ))}
                </div>
                <Button size="sm" onClick={() => openNewEntry("income")}>
                  <Plus className="size-4" />
                  {isNe ? "आम्दानी थप्नुहोस्" : "Add Income"}
                </Button>
              </div>
              {ws.income_rows.filter((r) =>
                incomeFilter === "all"
                  ? true
                  : incomeFilter === "animal"
                    ? Boolean(r.animal_code || r.animal)
                    : !r.animal_code && !r.animal,
              ).length === 0 ? (
                <p className="py-6 text-center text-sm text-muted">
                  {isNe ? "यो अवधिमा कुनै आम्दानी अभिलेख छैन।" : "No income records in this period."}
                </p>
              ) : (
                <>
                <div className="space-y-2 md:hidden">
                  {ws.income_rows
                    .filter((r) =>
                      incomeFilter === "all"
                        ? true
                        : incomeFilter === "animal"
                          ? Boolean(r.animal_code || r.animal)
                          : !r.animal_code && !r.animal,
                    )
                    .map((row) => (
                      <div key={row.row_key} className="rounded-lg border border-line p-3 text-sm">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="font-medium text-ink">{row.description}</p>
                            <p className="text-xs text-muted">
                              {formatBusinessDate(row.entry_date, locale)}
                              {" · "}
                              {isNe ? row.category_name_ne : row.category_name_en}
                              {row.animal ? ` · ${row.animal}` : ""}
                            </p>
                          </div>
                          <p className="shrink-0 font-semibold text-emerald-700">
                            {formatMoney(row.amount_minor, currency, isNe)}
                          </p>
                        </div>
                        <div className="mt-2 flex flex-wrap items-center gap-1.5">
                          <Badge tone="neutral">{originLabel(row.record_origin, isNe)}</Badge>
                          <Badge tone={paymentTone(row.payment_status)}>
                            {paymentLabel(row.payment_status, isNe)}
                          </Badge>
                        </div>
                        {row.is_editable_here && (
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {row.outstanding_minor > 0 && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  setPaymentModalRow(row);
                                  setPaymentAmount(String(row.amount_minor / 100));
                                }}
                              >
                                <CheckCircle2 className="size-3.5" />
                                {isNe ? "प्राप्त" : "Receive"}
                              </Button>
                            )}
                            <Button size="sm" variant="ghost" onClick={() => handleVoidEntry(row)}>
                              <Trash2 className="size-3.5 text-danger-600" />
                            </Button>
                          </div>
                        )}
                      </div>
                    ))}
                </div>
                <div className="hidden overflow-x-auto md:block">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-line text-xs text-muted">
                    <tr>
                      <th className="py-2 pr-3">{isNe ? "मिति" : "Date"}</th>
                      <th className="py-2 pr-3">{isNe ? "शीर्षक र विवरण" : "Category & Description"}</th>
                      <th className="py-2 pr-3">{isNe ? "स्रोत" : "Source"}</th>
                      <th className="py-2 pr-3">{isNe ? "स्थिति" : "Status"}</th>
                      <th className="py-2 pr-3 text-right">{isNe ? "रकम" : "Amount"}</th>
                      <th className="py-2 text-right">{isNe ? "कार्य" : "Actions"}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {ws.income_rows
                      .filter((r) =>
                        incomeFilter === "all"
                          ? true
                          : incomeFilter === "animal"
                            ? Boolean(r.animal_code || r.animal)
                            : !r.animal_code && !r.animal,
                      )
                      .map((row) => (
                      <tr key={row.row_key}>
                        <td className="py-2.5 pr-3 whitespace-nowrap">{formatBusinessDate(row.entry_date, locale)}</td>
                        <td className="py-2.5 pr-3">
                          <p className="font-medium text-ink">{row.description}</p>
                          <p className="text-xs text-muted">
                            {isNe ? row.category_name_ne : row.category_name_en}
                            {row.animal ? ` · ${row.animal}` : ""}
                          </p>
                        </td>
                        <td className="py-2.5 pr-3">
                          <Badge tone="neutral">{originLabel(row.record_origin, isNe)}</Badge>
                        </td>
                        <td className="py-2.5 pr-3">
                          <Badge tone={paymentTone(row.payment_status)}>
                            {paymentLabel(row.payment_status, isNe)}
                          </Badge>
                        </td>
                        <td className="py-2.5 pr-3 text-right font-semibold text-emerald-700">
                          {formatMoney(row.amount_minor, currency, isNe)}
                        </td>
                        <td className="py-2.5 text-right whitespace-nowrap">
                          {row.is_editable_here && row.outstanding_minor > 0 && (
                            <Button
                              size="sm"
                              variant="outline"
                              className="mr-1"
                              onClick={() => {
                                setPaymentModalRow(row);
                                setPaymentAmount(String(row.amount_minor / 100));
                              }}
                            >
                              <CheckCircle2 className="size-3.5" />
                              {isNe ? "प्राप्त" : "Receive"}
                            </Button>
                          )}
                          {row.is_editable_here && (
                            <Button size="sm" variant="ghost" onClick={() => handleVoidEntry(row)}>
                              <Trash2 className="size-3.5 text-danger-600" />
                            </Button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                </div>
                </>
              )}
            </Card>
          )}

          {activeTab === "expenses" && (
            <div className="space-y-4">
              <Card className="overflow-x-auto p-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(
                      [
                        ["all", isNe ? "सबै खर्च" : "All Expenses"],
                        ["animal", isNe ? "पशु खर्च" : "Animal Expenses"],
                        ["operating", isNe ? "सञ्चालन खर्च" : "Farm Operating Costs"],
                        ["recurring", isNe ? "नियमित खर्च" : "Recurring Expenses"],
                      ] as const
                    ).map(([id, label]) => (
                      <Button
                        key={id}
                        size="sm"
                        variant={expenseFilter === id ? "primary" : "secondary"}
                        onClick={() => setExpenseFilter(id)}
                      >
                        {label}
                      </Button>
                    ))}
                  </div>
                  <Button size="sm" onClick={() => openNewEntry("expense")}>
                    <Plus className="size-4" />
                    {isNe ? "खर्च थप्नुहोस्" : "Add Expense"}
                  </Button>
                </div>
                {ws.expense_rows.filter((r) =>
                  expenseFilter === "all"
                    ? true
                    : expenseFilter === "animal"
                      ? Boolean(r.animal_code || r.animal)
                      : expenseFilter === "operating"
                        ? r.cost_group === "operating_cost"
                        : r.record_origin === "recurring",
                ).length === 0 ? (
                  <p className="py-6 text-center text-sm text-muted">
                    {isNe ? "यो अवधिमा कुनै खर्च अभिलेख छैन।" : "No expense records in this period."}
                  </p>
                ) : (
                  <>
                  <div className="space-y-2 md:hidden">
                    {ws.expense_rows
                      .filter((r) =>
                        expenseFilter === "all"
                          ? true
                          : expenseFilter === "animal"
                            ? Boolean(r.animal_code || r.animal)
                            : expenseFilter === "operating"
                              ? r.cost_group === "operating_cost"
                              : r.record_origin === "recurring",
                      )
                      .map((row) => (
                        <div key={row.row_key} className="rounded-lg border border-line p-3 text-sm">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="font-medium text-ink">
                                {row.description}
                                {row.is_estimated && (
                                  <Badge tone="warning" className="ml-2">
                                    {isNe ? "अनुमानित" : "Estimated"}
                                  </Badge>
                                )}
                              </p>
                              <p className="text-xs text-muted">
                                {formatBusinessDate(row.entry_date, locale)}
                                {" · "}
                                {isNe ? row.category_name_ne : row.category_name_en}
                                {row.animal ? ` · ${row.animal}` : ""}
                              </p>
                            </div>
                            <p className="shrink-0 font-semibold text-ink">
                              {formatMoney(row.amount_minor, currency, isNe)}
                            </p>
                          </div>
                          <div className="mt-2 flex flex-wrap items-center gap-1.5">
                            <Badge tone="neutral">{originLabel(row.record_origin, isNe)}</Badge>
                            <Badge tone={paymentTone(row.payment_status)}>
                              {paymentLabel(row.payment_status, isNe)}
                            </Badge>
                            {row.outstanding_minor > 0 && (
                              <span className="text-xs text-danger-700">
                                {isNe ? "बाँकी" : "Due"}: {formatMoney(row.outstanding_minor, currency, isNe)}
                              </span>
                            )}
                          </div>
                          {row.is_editable_here && (
                            <div className="mt-2 flex flex-wrap gap-1.5">
                              {row.outstanding_minor > 0 && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => {
                                    setPaymentModalRow(row);
                                    setPaymentAmount(String(row.amount_minor / 100));
                                  }}
                                >
                                  <CheckCircle2 className="size-3.5" />
                                  {isNe ? "तिर्नुहोस्" : "Pay"}
                                </Button>
                              )}
                              <Button size="sm" variant="ghost" onClick={() => handleVoidEntry(row)}>
                                <Trash2 className="size-3.5 text-danger-600" />
                              </Button>
                            </div>
                          )}
                        </div>
                      ))}
                  </div>
                  <div className="hidden overflow-x-auto md:block">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-line text-xs text-muted">
                      <tr>
                        <th className="py-2 pr-3">{isNe ? "मिति" : "Date"}</th>
                        <th className="py-2 pr-3">{isNe ? "शीर्षक र विवरण" : "Category & Description"}</th>
                        <th className="py-2 pr-3">{isNe ? "स्रोत" : "Source"}</th>
                        <th className="py-2 pr-3">{isNe ? "भुक्तानी" : "Payment"}</th>
                        <th className="py-2 pr-3 text-right">{isNe ? "रकम" : "Amount"}</th>
                        <th className="py-2 text-right">{isNe ? "कार्य" : "Actions"}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {ws.expense_rows
                        .filter((r) =>
                          expenseFilter === "all"
                            ? true
                            : expenseFilter === "animal"
                              ? Boolean(r.animal_code || r.animal)
                              : expenseFilter === "operating"
                                ? r.cost_group === "operating_cost"
                                : r.record_origin === "recurring",
                        )
                        .map((row) => (
                        <tr key={row.row_key}>
                          <td className="py-2.5 pr-3 whitespace-nowrap">{formatBusinessDate(row.entry_date, locale)}</td>
                          <td className="py-2.5 pr-3">
                            <p className="font-medium text-ink">
                              {row.description}
                              {row.is_estimated && (
                                <Badge tone="warning" className="ml-2">
                                  {isNe ? "अनुमानित" : "Estimated"}
                                </Badge>
                              )}
                            </p>
                            <p className="text-xs text-muted">
                              {isNe ? row.category_name_ne : row.category_name_en}
                              {row.animal ? ` · ${row.animal}` : ""}
                            </p>
                          </td>
                          <td className="py-2.5 pr-3">
                            <Badge tone="neutral">{originLabel(row.record_origin, isNe)}</Badge>
                          </td>
                          <td className="py-2.5 pr-3">
                            <Badge tone={paymentTone(row.payment_status)}>
                              {paymentLabel(row.payment_status, isNe)}
                            </Badge>
                            {row.outstanding_minor > 0 && (
                              <p className="mt-0.5 text-xs text-danger-700">
                                {isNe ? "बाँकी" : "Due"}: {formatMoney(row.outstanding_minor, currency, isNe)}
                              </p>
                            )}
                          </td>
                          <td className="py-2.5 pr-3 text-right font-semibold text-ink">
                            {formatMoney(row.amount_minor, currency, isNe)}
                          </td>
                          <td className="py-2.5 text-right whitespace-nowrap">
                            {row.is_editable_here && row.outstanding_minor > 0 && (
                              <Button
                                size="sm"
                                variant="outline"
                                className="mr-1"
                                onClick={() => {
                                  setPaymentModalRow(row);
                                  setPaymentAmount(String(row.amount_minor / 100));
                                }}
                              >
                                <CheckCircle2 className="size-3.5" />
                                {isNe ? "तिर्नुहोस्" : "Pay"}
                              </Button>
                            )}
                            {row.is_editable_here && (
                              <Button size="sm" variant="ghost" onClick={() => handleVoidEntry(row)}>
                                <Trash2 className="size-3.5 text-danger-600" />
                              </Button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  </div>
                  </>
                )}
              </Card>

              {/* Recurring Expenses List */}
              <Card className="p-4">
                <div className="mb-3 flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-bold text-ink">
                      {isNe ? "नियमित सञ्चालन खर्च तालिका" : "Recurring Operating Expenses"}
                    </h2>
                    <p className="text-xs text-muted">
                      {isNe
                        ? "निश्चित खर्च स्वतः 'बाँकी' रूपमा बन्छन्; परिवर्तनशील खर्चको लागि रिमाइन्डर देखिन्छ।"
                        : "Fixed costs auto-generate as unpaid once per period; variable bills show prefilled reminders."}
                    </p>
                  </div>
                  <Button size="sm" variant="outline" onClick={() => setRecurringModalOpen(true)}>
                    <Plus className="size-4" />
                    {isNe ? "नयाँ नियमित खर्च" : "Add Recurring"}
                  </Button>
                </div>
                {ws.recurring_expenses.length === 0 ? (
                  <p className="text-sm text-muted">
                    {isNe ? "कुनै नियमित सञ्चालन खर्च सेट गरिएको छैन।" : "No recurring operating expenses configured yet."}
                  </p>
                ) : (
                  <div className="grid gap-2 sm:grid-cols-2">
                    {ws.recurring_expenses.map((r) => (
                      <div key={r.id} className="flex items-center justify-between rounded-lg border border-line p-3 text-sm">
                        <div>
                          <p className="font-semibold text-ink">{r.title}</p>
                          <p className="text-xs text-muted">
                            {isNe ? r.category_name_ne : r.category_name_en} · {r.frequency} ·{" "}
                            {r.expense_mode === "fixed"
                              ? formatMoney(r.amount_minor, currency, isNe)
                              : isNe
                                ? "परिवर्तनशील"
                                : "Variable"}
                          </p>
                        </div>
                        <Badge tone={r.is_active ? "success" : "neutral"}>
                          {r.is_active ? (isNe ? "सक्रिय" : "Active") : isNe ? "निष्क्रिय" : "Paused"}
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </div>
          )}

          {activeTab === "pnl" && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  <Button size="sm" variant={pnlView === "farm" ? "primary" : "secondary"} onClick={() => setPnlView("farm")}>
                    {isNe ? "फार्म स्तर" : "Farm Level"}
                  </Button>
                  <Button size="sm" variant={pnlView === "animal" ? "primary" : "secondary"} onClick={() => setPnlView("animal")}>
                    {isNe ? "व्यक्तिगत पशु" : "Individual Animal"}
                  </Button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setFromDate(monthStartIso);
                      setToDate(todayIso);
                    }}
                  >
                    {isNe ? "यो महिना" : "This Month"}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setFromDate(`${todayIso.slice(0, 4)}-01-01`);
                      setToDate(todayIso);
                    }}
                  >
                    {isNe ? "यो वर्ष" : "This Year"}
                  </Button>
                </div>
              </div>

              {/* P&L Statement */}
              {pnlView === "farm" && (
              <div className="grid gap-4 lg:grid-cols-3">
                <Card className="p-4">
                  <h3 className="text-sm font-bold text-emerald-700">{isNe ? "आम्दानी" : "Income"}</h3>
                  <ul className="mt-2 divide-y divide-line text-sm">
                    {ws.pnl.income_by_category.map((c) => (
                      <li key={c.category_code} className="flex justify-between py-1.5">
                        <span>{isNe ? c.name_ne : c.name_en}</span>
                        <span className="font-semibold">{formatMoney(c.amount_minor, currency, isNe)}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-3 flex justify-between border-t border-line pt-2 font-bold">
                    <span>{isNe ? "कुल आम्दानी" : "Total Income"}</span>
                    <span>{formatMoney(ws.pnl.total_income_minor, currency, isNe)}</span>
                  </div>
                </Card>

                <Card className="p-4">
                  <h3 className="text-sm font-bold text-orange-700">{isNe ? "प्रत्यक्ष खर्च" : "Direct Expenses"}</h3>
                  <ul className="mt-2 divide-y divide-line text-sm">
                    {ws.pnl.direct_expenses_by_category.map((c) => (
                      <li key={c.category_code} className="flex justify-between py-1.5">
                        <span>{isNe ? c.name_ne : c.name_en}</span>
                        <span className="font-semibold">{formatMoney(c.amount_minor, currency, isNe)}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-3 flex justify-between border-t border-line pt-2 font-bold">
                    <span>{isNe ? "कुल प्रत्यक्ष खर्च" : "Total Direct"}</span>
                    <span>{formatMoney(ws.pnl.total_direct_expenses_minor, currency, isNe)}</span>
                  </div>
                </Card>

                <Card className="p-4">
                  <h3 className="text-sm font-bold text-brand-700">{isNe ? "सञ्चालन खर्च" : "Operating Costs"}</h3>
                  <ul className="mt-2 divide-y divide-line text-sm">
                    {ws.pnl.operating_expenses_by_category.map((c) => (
                      <li key={c.category_code} className="flex justify-between py-1.5">
                        <span>{isNe ? c.name_ne : c.name_en}</span>
                        <span className="font-semibold">{formatMoney(c.amount_minor, currency, isNe)}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-3 flex justify-between border-t border-line pt-2 font-bold">
                    <span>{isNe ? "कुल सञ्चालन खर्च" : "Total Operating"}</span>
                    <span>{formatMoney(ws.pnl.total_operating_expenses_minor, currency, isNe)}</span>
                  </div>
                </Card>
              </div>
              )}

              {/* Animal Profitability Table */}
              {pnlView === "animal" && (
              <Card className="overflow-x-auto p-4">
                <div className="mb-3">
                  <h2 className="text-sm font-bold text-ink">
                    {isNe ? "पशु-अनुसार नाफा-नोक्सान (सञ्चालन खर्च अघि र पछि)" : "Animal Profitability (Before & After Operating Cost Allocation)"}
                  </h2>
                  <p className="text-xs text-muted">
                    {isNe
                      ? "सामूहिक दूध बिक्री पशुको उत्पादन अनुपातमा बाँडिएको छ। यी बाँडिएका रकम प्रतिवेदनका लागि मात्र हुन्।"
                      : "Collective milk sales are proportionally allocated from recorded production; allocations are report-only and never duplicate farm totals."}
                  </p>
                </div>
                {ws.animal_profitability.length === 0 ? (
                  <p className="py-4 text-sm text-muted">
                    {isNe ? "यस फार्ममा सक्रिय पशु छैनन्।" : "No active animals to evaluate."}
                  </p>
                ) : (
                  <>
                  <div className="space-y-2 md:hidden">
                    {ws.animal_profitability.map((a) => (
                      <div key={a.animal_id} className="rounded-lg border border-line p-3 text-sm">
                        <div className="flex items-start justify-between gap-2">
                          <Link
                            href={`/farmer/animals/${encodeURIComponent(a.animal_code)}?view=finance`}
                            className="font-semibold text-brand-700 hover:underline"
                          >
                            {a.animal_name || a.animal_code}
                          </Link>
                          <p className={`font-bold ${a.net_profit_after_operating_minor >= 0 ? "text-emerald-700" : "text-danger-700"}`}>
                            {formatMoney(a.net_profit_after_operating_minor, currency, isNe)}
                          </p>
                        </div>
                        <p className="mt-1 text-xs text-muted">
                          {a.animal_code} · {a.produced_milk_litres.toFixed(1)} L
                        </p>
                        <p className="mt-1 text-xs text-muted">
                          {isNe ? "आम्दानी" : "Income"} {formatMoney(a.total_income_minor, currency, isNe)}
                          {" · "}
                          {isNe ? "प्रत्यक्ष खर्च" : "Direct"} {formatMoney(a.total_expense_before_operating_minor, currency, isNe)}
                        </p>
                      </div>
                    ))}
                  </div>
                  <div className="hidden overflow-x-auto md:block">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-line text-xs text-muted">
                      <tr>
                        <th className="py-2 pr-3">{isNe ? "पशु" : "Animal"}</th>
                        <th className="py-2 pr-3">{isNe ? "दूध (L)" : "Milk (L)"}</th>
                        <th className="py-2 pr-3 text-right">{isNe ? "आम्दानी" : "Income"}</th>
                        <th className="py-2 pr-3 text-right">{isNe ? "प्रत्यक्ष + दाना" : "Direct & Feed"}</th>
                        <th className="py-2 pr-3 text-right">{isNe ? "नाफा (सञ्चालन अघि)" : "Profit (Before Op.)"}</th>
                        <th className="py-2 pr-3 text-right">{isNe ? "बाँडिएको सञ्चालन" : "Alloc. Operating"}</th>
                        <th className="py-2 text-right">{isNe ? "खुद नाफा" : "Net Profit"}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {ws.animal_profitability.map((a) => (
                        <tr key={a.animal_id}>
                          <td className="py-2.5 pr-3">
                            <Link
                              href={`/farmer/animals/${encodeURIComponent(a.animal_code)}?view=finance`}
                              className="font-semibold text-brand-700 hover:underline"
                            >
                              {a.animal_name || a.animal_code}
                            </Link>
                            <p className="text-xs text-muted">{a.animal_code}</p>
                          </td>
                          <td className="py-2.5 pr-3">
                            {a.produced_milk_litres.toFixed(1)} L
                            {a.milk_share_percent > 0 && (
                              <span className="ml-1 text-xs text-muted">({a.milk_share_percent}%)</span>
                            )}
                          </td>
                          <td className="py-2.5 pr-3 text-right">{formatMoney(a.total_income_minor, currency, isNe)}</td>
                          <td className="py-2.5 pr-3 text-right">{formatMoney(a.total_expense_before_operating_minor, currency, isNe)}</td>
                          <td className="py-2.5 pr-3 text-right font-medium">{formatMoney(a.profit_before_operating_minor, currency, isNe)}</td>
                          <td className="py-2.5 pr-3 text-right text-muted">{formatMoney(a.allocated_operating_cost_minor, currency, isNe)}</td>
                          <td className={`py-2.5 text-right font-bold ${a.net_profit_after_operating_minor >= 0 ? "text-emerald-700" : "text-danger-700"}`}>
                            {formatMoney(a.net_profit_after_operating_minor, currency, isNe)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  </div>
                  </>
                )}
              </Card>
              )}
            </div>
          )}
        </>
      )}

      {/* Add Income / Expense Dialog */}
      <Dialog
        open={entryModal.open}
        onClose={() => setEntryModal({ open: false, entryType: "expense", prefill: null })}
        title={
          entryModal.entryType === "income"
            ? isNe
              ? "नयाँ आम्दानी थप्नुहोस्"
              : "Record Farm Income"
            : isNe
              ? "नयाँ खर्च थप्नुहोस्"
              : "Record Farm Expense"
        }
      >
        <div className="space-y-3">
          {duplicateWarning && (
            <Alert tone="warning">
              <div className="space-y-2">
                <p className="flex items-center gap-1.5 font-semibold">
                  <AlertTriangle className="size-4" />
                  {duplicateWarning}
                </p>
                <Button size="sm" onClick={() => handleSaveEntry(true)} loading={submitting}>
                  {isNe ? "हो, अर्को अभिलेख सुरक्षित गर्नुहोस्" : "Yes, Record Another Entry"}
                </Button>
              </div>
            </Alert>
          )}

          <FormField label={isNe ? "शीर्षक" : "Category"} htmlFor="m-cat" required>
            <Select id="m-cat" value={entryCategory} onChange={(e) => setEntryCategory(e.target.value)}>
              {categoriesForType.map((c) => (
                <option key={c.code} value={c.code}>
                  {isNe ? c.name_ne : c.name_en}
                </option>
              ))}
            </Select>
          </FormField>

          {!isOperatingEntry && (
            <FormField label={isNe ? "लागू हुने क्षेत्र" : "Applies To"} htmlFor="m-scope">
              <Select
                id="m-scope"
                value={entryScope}
                onChange={(e) => setEntryScope(e.target.value as FinanceScope)}
              >
                <option value="farm">{isNe ? "सम्पूर्ण फार्म" : "Entire Farm"}</option>
                <option value="animal">{isNe ? "एकल पशु" : "Individual Animal"}</option>
                <option value="selected_animals">{isNe ? "छानिएका पशुहरू" : "Selected Animals"}</option>
              </Select>
            </FormField>
          )}

          {!isOperatingEntry && entryScope === "animal" && (
            <FormField label={isNe ? "पशु छान्नुहोस्" : "Select Animal"} htmlFor="m-animal" required>
              <Select id="m-animal" value={entryAnimalCode} onChange={(e) => setEntryAnimalCode(e.target.value)}>
                {farmAnimals.map((a) => (
                  <option key={a.animal_code} value={a.animal_code}>
                    {a.animal_name || a.animal_code} ({a.animal_code})
                  </option>
                ))}
              </Select>
            </FormField>
          )}

          {!isOperatingEntry && entryScope === "selected_animals" && (
            <div className="space-y-1">
              <p className="text-xs font-semibold text-ink">{isNe ? "पशुहरू छान्नुहोस्" : "Select Animals"}</p>
              <div className="max-h-32 overflow-y-auto rounded-lg border border-line p-2 space-y-1">
                {farmAnimals.map((a) => {
                  const checked = entrySelectedAnimalCodes.includes(a.animal_code);
                  return (
                    <label key={a.animal_code} className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) =>
                          setEntrySelectedAnimalCodes((prev) =>
                            e.target.checked
                              ? [...prev, a.animal_code]
                              : prev.filter((c) => c !== a.animal_code),
                          )
                        }
                      />
                      <span>{a.animal_name || a.animal_code} ({a.animal_code})</span>
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label={isNe ? "मिति" : "Date"} htmlFor="m-date" required>
              <Input id="m-date" type="date" max={todayIso} value={entryDate} onChange={(e) => setEntryDate(e.target.value)} />
            </FormField>
            <FormField label={`${isNe ? "रकम" : "Amount"} (${currency})`} htmlFor="m-amt" required>
              <Input id="m-amt" type="number" min="0.01" step="0.01" value={entryAmount} onChange={(e) => setEntryAmount(e.target.value)} />
            </FormField>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label={isNe ? "भुक्तानी स्थिति" : "Payment Status"} htmlFor="m-pay">
              <Select
                id="m-pay"
                value={entryPaymentStatus}
                onChange={(e) => setEntryPaymentStatus(e.target.value as "paid" | "partial" | "unpaid")}
              >
                <option value="paid">{isNe ? "पूरा भुक्तानी" : "Paid"}</option>
                <option value="partial">{isNe ? "आंशिक भुक्तानी" : "Partial"}</option>
                <option value="unpaid">{isNe ? "बाँकी / उधारो" : "Unpaid"}</option>
              </Select>
            </FormField>
            {entryPaymentStatus === "partial" && (
              <FormField label={isNe ? "तिरेको / प्राप्त रकम" : "Paid / Received Amount"} htmlFor="m-paid">
                <Input id="m-paid" type="number" min="0" step="0.01" value={entryPaidAmount} onChange={(e) => setEntryPaidAmount(e.target.value)} />
              </FormField>
            )}
          </div>

          <FormField label={isNe ? "विवरण" : "Description"} htmlFor="m-desc" required>
            <Input id="m-desc" value={entryDescription} onChange={(e) => setEntryDescription(e.target.value)} maxLength={200} />
          </FormField>

          <FormField label={isNe ? "कैफियत" : "Notes"} htmlFor="m-notes">
            <Input id="m-notes" value={entryNotes} onChange={(e) => setEntryNotes(e.target.value)} />
          </FormField>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setEntryModal({ open: false, entryType: "expense", prefill: null })}>
              {isNe ? "रद्द" : "Cancel"}
            </Button>
            <Button onClick={() => handleSaveEntry(false)} loading={submitting}>
              {isNe ? "सुरक्षित गर्नुहोस्" : "Save Entry"}
            </Button>
          </div>
        </div>
      </Dialog>

      {/* Recurring Expense Dialog */}
      <Dialog
        open={recurringModalOpen}
        onClose={() => setRecurringModalOpen(false)}
        title={isNe ? "नियमित सञ्चालन खर्च थप्नुहोस्" : "Add Recurring Operating Expense"}
      >
        <div className="space-y-3">
          <FormField label={isNe ? "शीर्षक" : "Title"} htmlFor="r-title" required>
            <Input id="r-title" value={recTitle} onChange={(e) => setRecTitle(e.target.value)} placeholder={isNe ? "जस्तै: गोठ भाडा" : "e.g. Monthly Shed Rent"} />
          </FormField>
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label={isNe ? "खर्च प्रकार" : "Category"} htmlFor="r-cat">
              <Select id="r-cat" value={recCategory} onChange={(e) => setRecCategory(e.target.value)}>
                {operatingCategories.map((c) => (
                  <option key={c.code} value={c.code}>
                    {isNe ? c.name_ne : c.name_en}
                  </option>
                ))}
              </Select>
            </FormField>
            <FormField label={isNe ? "रकम प्रकार" : "Expense Mode"} htmlFor="r-mode">
              <Select id="r-mode" value={recMode} onChange={(e) => setRecMode(e.target.value as "fixed" | "variable")}>
                <option value="fixed">{isNe ? "निश्चित (Fixed)" : "Fixed (auto-generate unpaid)"}</option>
                <option value="variable">{isNe ? "परिवर्तनशील (Reminder)" : "Variable (bill reminder)"}</option>
              </Select>
            </FormField>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label={`${isNe ? "रकम" : "Amount"} (${currency})`} htmlFor="r-amt" required={recMode === "fixed"}>
              <Input id="r-amt" type="number" min="0" step="0.01" value={recAmount} onChange={(e) => setRecAmount(e.target.value)} />
            </FormField>
            <FormField label={isNe ? "आवृत्ति" : "Frequency"} htmlFor="r-freq">
              <Select id="r-freq" value={recFrequency} onChange={(e) => setRecFrequency(e.target.value as "weekly" | "monthly" | "quarterly" | "yearly")}>
                <option value="weekly">{isNe ? "साप्ताहिक" : "Weekly"}</option>
                <option value="monthly">{isNe ? "मासिक" : "Monthly"}</option>
                <option value="quarterly">{isNe ? "त्रैमासिक" : "Quarterly"}</option>
                <option value="yearly">{isNe ? "वार्षिक" : "Yearly"}</option>
              </Select>
            </FormField>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <FormField label={isNe ? "सुरु मिति" : "Start Date"} htmlFor="r-start" required>
              <Input id="r-start" type="date" value={recStartDate} onChange={(e) => setRecStartDate(e.target.value)} />
            </FormField>
            <FormField label={isNe ? "भुक्तानी दिन (१–३१)" : "Due Day (1-31)"} htmlFor="r-day">
              <Input id="r-day" type="number" min="1" max="31" value={recDueDay} onChange={(e) => setRecDueDay(e.target.value)} />
            </FormField>
            <FormField label={isNe ? "अन्त्य मिति" : "End Date"} htmlFor="r-end">
              <Input id="r-end" type="date" value={recEndDate} onChange={(e) => setRecEndDate(e.target.value)} />
            </FormField>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setRecurringModalOpen(false)}>
              {isNe ? "रद्द" : "Cancel"}
            </Button>
            <Button onClick={handleSaveRecurring} loading={submitting}>
              {isNe ? "सुरक्षित गर्नुहोस्" : "Save Recurring Expense"}
            </Button>
          </div>
        </div>
      </Dialog>

      {/* Confirm / Partial Payment Dialog */}
      <Dialog
        open={Boolean(paymentModalRow)}
        onClose={() => setPaymentModalRow(null)}
        title={isNe ? "भुक्तानी पुष्टि गर्नुहोस्" : "Confirm / Update Payment"}
      >
        {paymentModalRow && (
          <div className="space-y-3">
            <p className="text-sm text-ink font-medium">{paymentModalRow.description}</p>
            <p className="text-xs text-muted">
              {isNe ? "कुल रकम" : "Total Amount"}: {formatMoney(paymentModalRow.amount_minor, currency, isNe)}
            </p>
            <FormField label={`${isNe ? "भुक्तानी गरिएको कुल रकम" : "Total Paid Amount"} (${currency})`} htmlFor="pay-amt" required>
              <Input id="pay-amt" type="number" min="0" step="0.01" value={paymentAmount} onChange={(e) => setPaymentAmount(e.target.value)} />
            </FormField>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="secondary" onClick={() => setPaymentModalRow(null)}>
                {isNe ? "रद्द" : "Cancel"}
              </Button>
              <Button onClick={handleRecordPayment} loading={submitting}>
                {isNe ? "पुष्टि गर्नुहोस्" : "Update Payment"}
              </Button>
            </div>
          </div>
        )}
      </Dialog>
    </div>
  );
}
