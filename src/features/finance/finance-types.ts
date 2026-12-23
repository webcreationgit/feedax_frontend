"use client";

export const FINANCE_SCOPES = ["farm", "animal", "selected_animals"] as const;
export type FinanceScope = (typeof FINANCE_SCOPES)[number];

export interface FinanceCategory {
  id: number;
  code: string;
  entry_type: "income" | "expense";
  cost_group: "income" | "direct_expense" | "operating_cost";
  name_ne: string;
  name_en: string;
  is_system: boolean;
  is_active: boolean;
  display_order: number;
}

export interface FinanceLedgerRow {
  row_key: string;
  id: number;
  record_origin: string;
  is_editable_here: boolean;
  entry_date: string;
  due_date?: string | null;
  entry_type?: string;
  cost_group?: string;
  category_code: string;
  category_name_ne: string;
  category_name_en: string;
  scope: string;
  animal: string | null;
  animal_code?: string | null;
  description: string;
  amount_minor: number;
  paid_amount_minor: number;
  outstanding_minor: number;
  payment_status: string;
  is_estimated: boolean;
}

export interface CategoryTotal {
  category_code: string;
  name_ne: string;
  name_en: string;
  amount_minor: number;
  count: number;
}

export interface AnimalProfitRow {
  animal_id: number;
  animal_code: string;
  animal_name: string | null;
  animal_status: string;
  produced_milk_litres: number;
  milk_share_percent: number;
  direct_income_minor: number;
  allocated_milk_income_minor: number;
  allocated_shared_income_minor: number;
  total_income_minor: number;
  direct_expense_minor: number;
  allocated_feed_expense_minor: number;
  allocated_other_direct_expense_minor: number;
  total_expense_before_operating_minor: number;
  profit_before_operating_minor: number;
  allocated_operating_cost_minor: number;
  net_profit_after_operating_minor: number;
}

export interface RecurringExpense {
  id: number;
  title: string;
  category_code: string;
  category_name_ne: string;
  category_name_en: string;
  expense_mode: "fixed" | "variable";
  amount_minor: number | null;
  frequency: string;
  start_date: string;
  due_day: number | null;
  end_date: string | null;
  is_active: boolean;
}

export interface VariableReminder {
  recurring_expense_id: number;
  title: string;
  category_code: string;
  period_key: string;
  period_label: string;
  suggested_entry_date: string;
  due_date: string;
  hint_amount_minor: number | null;
}

export interface FinanceWorkspace {
  farm: { id: number; farm_code: string; farm_name: string };
  from: string;
  to: string;
  today: string;
  currency: string;
  summary: Record<string, number>;
  pnl: {
    income_by_category: CategoryTotal[];
    direct_expenses_by_category: CategoryTotal[];
    operating_expenses_by_category: CategoryTotal[];
    total_income_minor: number;
    total_direct_expenses_minor: number;
    gross_profit_minor: number;
    total_operating_expenses_minor: number;
    net_profit_minor: number;
  };
  milk_reconciliation: Record<string, number>;
  animal_profitability: AnimalProfitRow[];
  monthly_trend: Array<{
    month: string;
    label: string;
    income_minor: number;
    direct_expenses_minor: number;
    operating_expenses_minor: number;
    net_profit_minor: number;
  }>;
  income_rows: FinanceLedgerRow[];
  expense_rows: FinanceLedgerRow[];
  recurring_expenses: RecurringExpense[];
  variable_reminders: VariableReminder[];
  categories: FinanceCategory[];
}

export function formatMoney(minor: number | null | undefined, currency: string, isNe: boolean): string {
  if (minor === null || minor === undefined) return "—";
  return new Intl.NumberFormat(isNe ? "ne-NP" : "en-IN", {
    style: "currency",
    currency,
    currencyDisplay: "code",
    maximumFractionDigits: 2,
  }).format(minor / 100);
}

export function paymentTone(status: string): "success" | "warning" | "danger" | "neutral" {
  if (status === "paid") return "success";
  if (status === "partial") return "warning";
  if (status === "unpaid" || status === "pending") return "danger";
  return "neutral";
}

export function paymentLabel(status: string, isNe: boolean): string {
  const map: Record<string, [string, string]> = {
    paid: ["भुक्तानी भयो", "Paid"],
    partial: ["आंशिक", "Partial"],
    unpaid: ["बाँकी", "Unpaid"],
    pending: ["बाँकी", "Pending"],
  };
  const pair = map[status];
  return pair ? (isNe ? pair[0] : pair[1]) : status;
}

export function originLabel(origin: string, isNe: boolean): string {
  const map: Record<string, [string, string]> = {
    manual: ["हातैले", "Manual"],
    recurring: ["नियमित खर्च", "Recurring"],
    milk_sale: ["दूध बिक्री", "Milk sale"],
    feeding_session: ["दैनिक दाना", "Daily feeding"],
    feed_record: ["दाना अभिलेख", "Feed record"],
    health_record: ["उपचार", "Treatment"],
    health_stock_supplement: ["सप्लिमेन्ट", "Supplement"],
    vaccination: ["खोप", "Vaccination"],
    animal_sale: ["पशु बिक्री", "Animal sale"],
  };
  const pair = map[origin];
  return pair ? (isNe ? pair[0] : pair[1]) : origin;
}
