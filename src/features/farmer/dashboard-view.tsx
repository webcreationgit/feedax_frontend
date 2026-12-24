"use client";

import {
  ArrowRight,
  Banknote,
  Bell,
  CalendarCheck2,
  CreditCard,
  Dna,
  FileText,
  HeartPulse,
  Milk,
  PawPrint,
  Pill,
  Plus,
  Stethoscope,
  Syringe,
  Warehouse,
  Wheat,
} from "lucide-react";
import Link from "next/link";

import { PageHeader } from "@/components/ui/page-header";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { useTranslation } from "@/hooks/use-translation";
import { formatBusinessDate, formatCurrency, formatEmbeddedBusinessDates, formatNumber } from "@/lib/i18n/format";

export interface FarmerDashboardData {
  farmer?: {
    farmer_code: string;
    full_name: string;
    country_code: string;
    currency: string;
  } | null;
  currency?: string;
  farms?: Array<{ farm_code: string; farm_name: string }>;
  farms_count: number;
  animals_count: number;
  today_milk: {
    total_litres: number;
    recorded_days: number;
    average_per_recorded_day: number | null;
    has_data: boolean;
  };
  fortnight_milk: {
    total_litres: number;
    recorded_days: number;
    average_per_recorded_day: number | null;
    has_data: boolean;
  };
  today_sales: { quantity: number; amount: number };
  month_sales: { quantity: number; amount: number; outstanding: number };
  active_feed_records: number;
  today_feeding?: {
    pending: number;
    confirmed: number;
    skipped: number;
    total: number;
  };
  month_finance?: {
    income: number;
    expenses: number;
    profit: number;
    outstanding_receivables: number;
    outstanding_payables: number;
    has_unpriced_costs: boolean;
    currency: string;
  };
  upcoming_vaccinations: number;
  upcoming_vaccination_items?: Array<{
    id: number;
    vaccine_name: string | null;
    next_due_date: string | null;
    animal_code: string | null;
    animal_name: string | null;
  }>;
  upcoming_reproduction?: Array<{
    id: number;
    animal_code: string | null;
    animal_name: string | null;
    event_type: string;
    expected_calving_date: string | null;
  }>;
  upcoming_checkups?: Array<{
    id: number;
    animal_code: string | null;
    animal_name: string | null;
    next_checkup_date: string | null;
    category: string | null;
  }>;
  upcoming_appointments: Array<{
    id: number;
    appointment_code: string;
    appointment_date: string | null;
    appointment_slot: string;
    status: string;
    veterinarian: string | null;
    specialization?: string | null;
    reason: string;
  }>;
  subscription: {
    plan: string;
    starts_at: string | null;
    expires_at: string | null;
    currency: string;
  } | null;
  recent_activity: Array<{
    type: string;
    date: string | null;
    label: string | null;
    detail: string;
    session?: string | null;
    quantity?: number;
    category?: string | null;
    amount?: number;
    currency?: string;
  }>;
  notifications: Array<{
    id: number;
    title: string;
    message: string;
    created_at: string | null;
    read_at: string | null;
  }>;
}

function recentActivityLabel(
  item: FarmerDashboardData["recent_activity"][number],
  isNe: boolean,
) {
  if (item.type === "milk_sale") {
    const cat = item.category || item.label;
    if (cat === "dairy") return isNe ? "डेरी" : "Dairy";
    if (cat === "personal") return isNe ? "व्यक्तिगत" : "Personal";
    if (cat === "cooperative") return isNe ? "सहकारी" : "Cooperative";
  }
  return item.label ?? "—";
}

function recentActivityDetail(
  item: FarmerDashboardData["recent_activity"][number],
  isNe: boolean,
  locale: "ne" | "en",
) {
  if (item.type === "milk") {
    const session =
      item.session === "morning"
        ? isNe
          ? "बिहान"
          : "Morning"
        : item.session === "evening"
          ? isNe
            ? "बेलुका"
            : "Evening"
          : item.session === "afternoon"
            ? isNe
              ? "दिउँसो"
              : "Afternoon"
            : item.session;
    const qty = formatNumber(item.quantity ?? 0, locale);
    return session ? `${qty} L (${session})` : `${qty} L`;
  }
  if (item.type === "milk_sale") {
    const qty = formatNumber(item.quantity ?? 0, locale);
    const amount = formatCurrency(item.amount ?? 0, locale, item.currency || "NPR");
    return `${qty} L · ${amount}`;
  }
  return item.detail;
}

function appointmentStatusBadge(status: string, isNe: boolean) {
  switch (status) {
    case "confirmed":
      return { label: isNe ? "स्वीकृत" : "Confirmed", tone: "success" as const };
    case "rescheduled":
      return { label: isNe ? "पुनर्निर्धारित" : "Rescheduled", tone: "warning" as const };
    case "completed":
      return { label: isNe ? "सम्पन्न" : "Completed", tone: "success" as const };
    case "cancelled":
      return { label: isNe ? "रद्द" : "Cancelled", tone: "danger" as const };
    default:
      return { label: isNe ? "पर्खाइमा" : "Pending", tone: "brand" as const };
  }
}

export function FarmerDashboardView({ data }: { data: FarmerDashboardData | null }) {
  const { locale } = useTranslation();
  const isNe = locale === "ne";

  if (data === null) {
    return (
      <div className="space-y-4">
        <PageHeader
          title={isNe ? "मेरो फार्म ड्यासबोर्ड" : "My Farm Dashboard"}
          description={isNe ? "तपाईंको फार्मको आजको सारांश र छिटो कार्यहरू।" : "Today's farm summary and quick actions."}
        />
        <Alert tone="warning" title={isNe ? "ड्यासबोर्ड लोड हुन सकेन" : "Dashboard unavailable"}>
          {isNe
            ? "ड्यासबोर्ड डाटा हाल उपलब्ध छैन। कृपया एकछिन पछि पुनः प्रयास गर्नुहोस्।"
            : "Dashboard data could not be loaded right now. Please refresh or try again shortly."}
        </Alert>
      </div>
    );
  }

  const currency = data.currency ?? data.farmer?.currency ?? "NPR";
  const singleFarm = data.farms && data.farms.length === 1 ? data.farms[0] : null;
  const hasNoFarm = data.farms_count === 0;

  const quickActions = [
    {
      href: "/farmer/milk?tab=add",
      label: isNe ? "दूध टिप्नुहोस्" : "Add Milk",
      sub: isNe ? "बिहान / बेलुकाको दूध" : "Morning or evening yield",
      icon: Milk,
      primary: true,
    },
    {
      href: "/farmer/milk-sales/create",
      label: isNe ? "दूध बिक्री" : "Add Milk Sale",
      sub: isNe ? "डेरी, व्यक्तिगत वा सहकारी" : "Dairy, personal or coop",
      icon: Banknote,
      primary: false,
    },
    {
      href: "/farmer/feed/create",
      label: isNe ? "दाना थप्नुहोस्" : "Add Feed",
      sub: isNe ? "FEEDAX दाना वा घाँस" : "FEEDAX feed or forage",
      icon: Wheat,
      primary: false,
    },
    {
      href: "/farmer/health/create?type=supplement",
      label: isNe ? "पूरक आहार थप्नुहोस्" : "Add Supplement",
      sub: isNe ? "पोषण र भिटामिन" : "Minerals & supplements",
      icon: Pill,
      primary: false,
    },
    {
      href: "/farmer/animals/create",
      label: isNe ? "पशु दर्ता" : "Add Animal",
      sub: isNe ? "नयाँ गाई, भैंसी वा बाख्रा" : "Register new livestock",
      icon: PawPrint,
      primary: false,
    },
    {
      href: "/farmer/health/create",
      label: isNe ? "स्वास्थ्य टिप्नुहोस्" : "Add Health Record",
      sub: isNe ? "उपचार वा खोप" : "Illness, treatment or vaccine",
      icon: HeartPulse,
      primary: false,
    },
    {
      href: "/farmer/appointments",
      label: isNe ? "डाक्टर समय लिनुहोस्" : "Book Doctor",
      sub: isNe ? "पशु चिकित्सक परामर्श" : "Vet consultation",
      icon: Stethoscope,
      primary: false,
    },
    {
      href: "/farmer/finance/income",
      label: isNe ? "आम्दानी थप्नुहोस्" : "Add Income",
      sub: isNe ? "दूध बाहेक अन्य आम्दानी" : "Other farm income",
      icon: Banknote,
      primary: false,
    },
    {
      href: "/farmer/finance/expenses",
      label: isNe ? "खर्च थप्नुहोस्" : "Add Expense",
      sub: isNe ? "सञ्चालन र अन्य खर्च" : "Operating and other costs",
      icon: CreditCard,
      primary: false,
    },
    {
      href: "/farmer/reports",
      label: isNe ? "PDF रिपोर्ट" : "Download Report",
      sub: isNe ? "फार्म र बिक्री विवरण" : "Printable PDF summaries",
      icon: FileText,
      primary: false,
    },
  ];

  const vaxItems = data.upcoming_vaccination_items ?? [];
  const reproItems = data.upcoming_reproduction ?? [];
  const checkupItems = data.upcoming_checkups ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title={
          data.farmer?.full_name
            ? isNe
              ? `नमस्ते, ${data.farmer.full_name}`
              : `Welcome, ${data.farmer.full_name}`
            : isNe
              ? "मेरो फार्म ड्यासबोर्ड"
              : "My Farm Dashboard"
        }
        description={
          singleFarm
            ? `${singleFarm.farm_name} (${singleFarm.farm_code}) · ${
                isNe ? "आजको फार्म जानकारी र छिटो कार्यहरू" : "Today's farm summary and quick actions"
              }`
            : isNe
              ? "तपाईंको फार्मको आजको दूध, बिक्री, पशु र महत्त्वपूर्ण सम्झनाहरू।"
              : "Today's milk production, sales, animal health, and upcoming reminders."
        }
        actions={
          hasNoFarm ? (
            <Link href="/farmer/farms/create" className={buttonStyles()}>
              <Plus className="size-4" aria-hidden="true" />
              {isNe ? "फार्म दर्ता गर्नुहोस्" : "Register Farm"}
            </Link>
          ) : (
            <Link href="/farmer/milk?tab=add" className={buttonStyles()}>
              <Plus className="size-4" aria-hidden="true" />
              {isNe ? "दूध टिप्नुहोस्" : "Add Milk"}
            </Link>
          )
        }
      />

      {hasNoFarm && (
        <Card className="border-brand-200 bg-brand-50/60">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-brand-700">
                <Warehouse className="size-5 shrink-0" aria-hidden="true" />
                <h2 className="text-base font-bold text-ink">
                  {isNe ? "तपाईंको पहिलो फार्म दर्ता गर्नुहोस्" : "Register your first farm to get started"}
                </h2>
              </div>
              <p className="text-sm text-muted">
                {isNe
                  ? "फार्म दर्ता गरेपछि पशु, दूध उत्पादन, दूध बिक्री, दाना र डाक्टर परामर्श सजिलै टिप्न सक्नुहुन्छ। तपाईंको प्रोफाइलको ठेगाना स्वतः भरिन्छ।"
                  : "Once your farm is registered, you can record animals, daily milk, milk sales, feed, and vet consultations. Your profile address will be filled in automatically."}
              </p>
            </div>
            <Link href="/farmer/farms/create" className={buttonStyles({ className: "shrink-0" })}>
              <Plus className="size-4" aria-hidden="true" />
              {isNe ? "अहिले फार्म थप्नुहोस्" : "Add Your Farm"}
            </Link>
          </div>
        </Card>
      )}

      {/* QUICK ACTIONS — Primary farmer workflows first */}
      {!hasNoFarm && (
        <section aria-labelledby="farmer-quick-actions-heading" className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 id="farmer-quick-actions-heading" className="text-sm font-bold text-ink">
              {isNe ? "छिटो कार्यहरू" : "Quick Actions"}
            </h2>
            {data.farms_count > 1 && (
              <Link href="/farmer/farms" className="text-xs font-semibold text-brand-700 hover:underline">
                {formatNumber(data.farms_count, locale)} {isNe ? "फार्महरू हेर्नुहोस्" : "farms"} →
              </Link>
            )}
          </div>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {quickActions.map((action) => {
              const Icon = action.icon;
              return (
                <Link
                  key={action.href}
                  href={action.href}
                  className={`group flex min-h-16 flex-col justify-between rounded-xl border p-3.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600/50 ${
                    action.primary
                      ? "border-brand-600 bg-brand-600 text-white hover:bg-brand-700"
                      : "border-line bg-surface text-ink hover:border-brand-500 hover:bg-brand-50/40"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex size-8 items-center justify-center rounded-lg ${
                        action.primary
                          ? "bg-white/20 text-white"
                          : "bg-brand-50 text-brand-700 group-hover:bg-brand-100"
                      }`}
                    >
                      <Icon className="size-4" aria-hidden="true" />
                    </span>
                    <ArrowRight
                      className={`size-4 shrink-0 transition-transform group-hover:translate-x-0.5 ${
                        action.primary ? "text-white/80" : "text-subtle group-hover:text-brand-700"
                      }`}
                      aria-hidden="true"
                    />
                  </div>
                  <div className="mt-2.5">
                    <p className="text-sm font-bold leading-snug">{action.label}</p>
                    <p
                      className={`mt-0.5 text-[11px] leading-tight ${
                        action.primary ? "text-white/85" : "text-muted"
                      }`}
                    >
                      {action.sub}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* TODAY & KEY FARM SUMMARY CARDS */}
      <section aria-labelledby="farmer-summary-heading" className="space-y-2.5">
        <h2 id="farmer-summary-heading" className="text-sm font-bold text-ink">
          {isNe ? "आज र यस महिनाको सारांश" : "Today & Monthly Summary"}
        </h2>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Link
            href="/farmer/feed/records"
            className="rounded-xl border border-line bg-surface p-4 transition-colors hover:border-brand-500"
          >
            <div className="flex items-center justify-between text-muted">
              <span className="text-xs font-semibold">{isNe ? "आजको दाना सारांश" : "Today's feeding summary"}</span>
              <Wheat className="size-4 text-brand-600" aria-hidden="true" />
            </div>
            <p className="mt-2 text-xl font-extrabold text-ink">
              {formatNumber(data.today_feeding?.confirmed ?? 0, locale)}
            </p>
            <p className="mt-1 text-xs text-muted">
              {isNe ? "अनुमानित/अभिलेख भएको सत्र" : "assumed or recorded sessions"}
              {" · "}
              {formatNumber(data.today_feeding?.skipped ?? 0, locale)} {isNe ? "छोडिएको" : "skipped"}
            </p>
          </Link>

          <Link
            href="/farmer/milk"
            className="rounded-xl border border-line bg-surface p-4 transition-colors hover:border-brand-500"
          >
            <div className="flex items-center justify-between text-muted">
              <span className="text-xs font-semibold">{isNe ? "आजको दूध उत्पादन" : "Today's Milk"}</span>
              <Milk className="size-4 text-brand-600" aria-hidden="true" />
            </div>
            <p className="mt-2 text-xl font-extrabold text-ink">
              {data.today_milk.has_data
                ? `${formatNumber(data.today_milk.total_litres, locale)} L`
                : isNe
                  ? "बाँकी छ"
                  : "Not recorded"}
            </p>
            <p className="mt-1 text-xs text-muted">
              {isNe ? "१५ दिनमा:" : "Last 15 days:"}{" "}
              {data.fortnight_milk.has_data
                ? `${formatNumber(data.fortnight_milk.total_litres, locale)} L`
                : "—"}
            </p>
          </Link>

          <Link
            href="/farmer/milk-sales"
            className="rounded-xl border border-line bg-surface p-4 transition-colors hover:border-brand-500"
          >
            <div className="flex items-center justify-between text-muted">
              <span className="text-xs font-semibold">{isNe ? "दूध बिक्री (यो महिना)" : "Milk Sales (Month)"}</span>
              <Banknote className="size-4 text-brand-600" aria-hidden="true" />
            </div>
            <p className="mt-2 text-xl font-extrabold text-ink">
              {formatCurrency(data.month_sales.amount, locale, currency)}
            </p>
            <p className="mt-1 text-xs text-muted">
              {data.today_sales.quantity > 0
                ? `${isNe ? "आज:" : "Today:"} ${formatNumber(data.today_sales.quantity, locale)} L (${formatCurrency(data.today_sales.amount, locale, currency)})`
                : data.month_sales.outstanding > 0
                  ? `${isNe ? "उठाउन बाँकी:" : "Due:"} ${formatCurrency(data.month_sales.outstanding, locale, currency)}`
                  : `${formatNumber(data.month_sales.quantity, locale)} L ${isNe ? "बिक्री" : "sold"}`}
            </p>
          </Link>

          <Link
            href="/farmer/animals"
            className="rounded-xl border border-line bg-surface p-4 transition-colors hover:border-brand-500"
          >
            <div className="flex items-center justify-between text-muted">
              <span className="text-xs font-semibold">{isNe ? "मेरा पशुहरू" : "My Animals"}</span>
              <PawPrint className="size-4 text-brand-600" aria-hidden="true" />
            </div>
            <p className="mt-2 text-xl font-extrabold text-ink">
              {formatNumber(data.animals_count, locale)}
            </p>
            <p className="mt-1 text-xs text-muted">
              {singleFarm
                ? singleFarm.farm_name
                : `${formatNumber(data.farms_count, locale)} ${isNe ? "फार्ममा" : "farm(s)"}`}
              {" · "}
              {formatNumber(data.active_feed_records, locale)} {isNe ? "सक्रिय दाना" : "active feed"}
            </p>
          </Link>

          <Link
            href="/farmer/health?tab=vaccinations"
            className="rounded-xl border border-line bg-surface p-4 transition-colors hover:border-brand-500"
          >
            <div className="flex items-center justify-between text-muted">
              <span className="text-xs font-semibold">{isNe ? "स्वास्थ्य र सम्झना" : "Health & Reminders"}</span>
              <Syringe className="size-4 text-brand-600" aria-hidden="true" />
            </div>
            <p className="mt-2 text-xl font-extrabold text-ink">
              {formatNumber(
                data.upcoming_vaccinations + reproItems.length + data.upcoming_appointments.length,
                locale,
              )}
            </p>
            <p className="mt-1 text-xs text-muted">
              {formatNumber(data.upcoming_vaccinations, locale)} {isNe ? "खोप" : "vaccines"} ·{" "}
              {formatNumber(reproItems.length, locale)} {isNe ? "ब्याउने" : "calving"}
            </p>
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Link
            href="/farmer/finance"
            className="rounded-xl border border-line bg-surface p-4 transition-colors hover:border-brand-500"
          >
            <div className="flex items-center justify-between text-muted">
              <span className="text-xs font-semibold">{isNe ? "यस महिनाको आम्दानी" : "Month Income"}</span>
              <Banknote className="size-4 text-brand-600" aria-hidden="true" />
            </div>
            <p className="mt-2 text-xl font-extrabold text-ink">
              {formatCurrency(data.month_finance?.income ?? 0, locale, currency)}
            </p>
          </Link>
          <Link
            href="/farmer/finance"
            className="rounded-xl border border-line bg-surface p-4 transition-colors hover:border-brand-500"
          >
            <div className="flex items-center justify-between text-muted">
              <span className="text-xs font-semibold">{isNe ? "यस महिनाको खर्च" : "Month Expenses"}</span>
              <CreditCard className="size-4 text-brand-600" aria-hidden="true" />
            </div>
            <p className="mt-2 text-xl font-extrabold text-ink">
              {formatCurrency(data.month_finance?.expenses ?? 0, locale, currency)}
            </p>
            {data.month_finance?.has_unpriced_costs ? (
              <p className="mt-1 text-xs text-warning-700">
                {isNe ? "केही लागत उपलब्ध छैन" : "Some costs unavailable"}
              </p>
            ) : null}
          </Link>
          <Link
            href="/farmer/finance/profit-loss"
            className="rounded-xl border border-line bg-surface p-4 transition-colors hover:border-brand-500"
          >
            <div className="flex items-center justify-between text-muted">
              <span className="text-xs font-semibold">{isNe ? "नाफा / घाटा" : "Profit / Loss"}</span>
              <Warehouse className="size-4 text-brand-600" aria-hidden="true" />
            </div>
            <p className="mt-2 text-xl font-extrabold text-ink">
              {formatCurrency(data.month_finance?.profit ?? 0, locale, currency)}
            </p>
          </Link>
          <Link
            href="/farmer/finance"
            className="rounded-xl border border-line bg-surface p-4 transition-colors hover:border-brand-500"
          >
            <div className="flex items-center justify-between text-muted">
              <span className="text-xs font-semibold">{isNe ? "उठाउन बाँकी" : "Outstanding"}</span>
              <Banknote className="size-4 text-brand-600" aria-hidden="true" />
            </div>
            <p className="mt-2 text-xl font-extrabold text-ink">
              {formatCurrency(data.month_finance?.outstanding_receivables ?? 0, locale, currency)}
            </p>
            <p className="mt-1 text-xs text-muted">
              {isNe ? "तिर्न बाँकी:" : "Payable:"}{" "}
              {formatCurrency(data.month_finance?.outstanding_payables ?? 0, locale, currency)}
            </p>
          </Link>
        </div>
      </section>

      {/* UPCOMING SCHEDULE: VACCINATIONS, REPRODUCTION & VET APPOINTMENTS */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <CalendarCheck2 className="size-4 text-brand-700" aria-hidden="true" />
              <h2 className="text-base font-bold text-ink">
                {isNe ? "पशु चिकित्सक भेटघाट" : "Upcoming Vet Appointments"}
              </h2>
            </div>
            <Link href="/farmer/appointments" className="text-xs font-semibold text-brand-700 hover:underline">
              {isNe ? "डाक्टर बुक / सबै" : "Book / View all"}
            </Link>
          </div>

          {data.upcoming_appointments.length === 0 ? (
            <EmptyState
              compact
              title={isNe ? "कुनै आउँदो भेटघाट छैन" : "No upcoming vet appointments"}
              description={
                isNe
                  ? "पशुको समस्या वा परामर्शको लागि पशु चिकित्सकको समय लिन सक्नुहुन्छ।"
                  : "Need veterinary advice? Book a consultation slot with an available doctor."
              }
            />
          ) : (
            <ul className="space-y-2.5">
              {data.upcoming_appointments.map((appointment) => {
                const badge = appointmentStatusBadge(appointment.status, isNe);
                return (
                  <li
                    key={appointment.id}
                    className="flex items-start justify-between gap-3 rounded-xl border border-line bg-canvas/40 p-3"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <p className="text-sm font-bold text-ink">
                        {appointment.veterinarian ?? (isNe ? "पशु चिकित्सक" : "Veterinarian")}
                        {appointment.specialization ? (
                          <span className="ml-1.5 text-xs font-normal text-muted">
                            ({appointment.specialization})
                          </span>
                        ) : null}
                      </p>
                      <p className="text-xs font-medium text-brand-700">
                        {appointment.appointment_date
                          ? formatBusinessDate(appointment.appointment_date, locale)
                          : "—"}{" "}
                        · {appointment.appointment_slot}
                      </p>
                      <p className="line-clamp-1 text-xs text-muted">{appointment.reason}</p>
                    </div>
                    <Badge tone={badge.tone}>{badge.label}</Badge>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <Card className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Dna className="size-4 text-brand-700" aria-hidden="true" />
              <h2 className="text-base font-bold text-ink">
                {isNe ? "आउँदो खोप र प्रजनन सम्झनाहरू" : "Upcoming Vaccinations & Reproduction"}
              </h2>
            </div>
            <Link href="/farmer/health?tab=vaccinations" className="text-xs font-semibold text-brand-700 hover:underline">
              {isNe ? "स्वास्थ्य हेर्नुहोस्" : "View health"}
            </Link>
          </div>

          {vaxItems.length === 0 && reproItems.length === 0 && checkupItems.length === 0 ? (
            <EmptyState
              compact
              title={isNe ? "नजिकै कुनै खोप वा ब्याउने मिति छैन" : "No upcoming due dates"}
              description={
                isNe
                  ? "आगामी १५ दिनमा खोप वा ४५ दिनभित्र ब्याउने तालिका देखिएन।"
                  : "No vaccinations due in the next 15 days or expected calvings in the next 45 days."
              }
            />
          ) : (
            <ul className="space-y-2">
              {vaxItems.map((vax) => (
                <li
                  key={`vax-${vax.id}`}
                  className="flex items-center justify-between gap-2 rounded-xl border border-line bg-canvas/40 px-3 py-2.5 text-sm"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-ink">
                      {vax.vaccine_name ?? (isNe ? "खोप" : "Vaccination")} ·{" "}
                      {vax.animal_name || vax.animal_code || "—"}
                    </p>
                    <p className="text-xs text-muted">{isNe ? "खोप मिति" : "Vaccine due"}</p>
                  </div>
                  <Badge tone="warning">
                    {vax.next_due_date ? formatBusinessDate(vax.next_due_date, locale) : "—"}
                  </Badge>
                </li>
              ))}
              {reproItems.map((rep) => (
                <li
                  key={`rep-${rep.id}`}
                  className="flex items-center justify-between gap-2 rounded-xl border border-line bg-canvas/40 px-3 py-2.5 text-sm"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-ink">
                      {rep.animal_name || rep.animal_code || "—"}
                    </p>
                    <p className="text-xs text-muted">
                      {isNe ? "अनुमानित ब्याउने मिति" : "Expected calving"}
                    </p>
                  </div>
                  <Badge tone="info">
                    {rep.expected_calving_date
                      ? formatBusinessDate(rep.expected_calving_date, locale)
                      : "—"}
                  </Badge>
                </li>
              ))}
              {checkupItems.map((chk) => (
                <li
                  key={`chk-${chk.id}`}
                  className="flex items-center justify-between gap-2 rounded-xl border border-line bg-canvas/40 px-3 py-2.5 text-sm"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-ink">
                      {chk.animal_name || chk.animal_code || "—"}
                    </p>
                    <p className="text-xs text-muted">
                      {isNe ? "पुनः स्वास्थ्य जाँच" : "Follow-up health check"}
                    </p>
                  </div>
                  <Badge tone="neutral">
                    {chk.next_checkup_date ? formatBusinessDate(chk.next_checkup_date, locale) : "—"}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      {/* RECENT ACTIVITIES, NOTIFICATIONS & SUBSCRIPTION */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="space-y-3 lg:col-span-1">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <CreditCard className="size-4 text-brand-700" aria-hidden="true" />
              <h2 className="text-base font-bold text-ink">
                {isNe ? "वार्षिक सदस्यता" : "Subscription Plan"}
              </h2>
            </div>
            <Link href="/farmer/subscription" className="text-xs font-semibold text-brand-700 hover:underline">
              {isNe ? "विवरण" : "Manage"}
            </Link>
          </div>
          {data.subscription ? (
            <div className="rounded-xl border border-brand-200 bg-brand-50/50 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-base font-extrabold text-ink">{data.subscription.plan}</p>
                <Badge tone="success">{isNe ? "सक्रिय" : "Active"}</Badge>
              </div>
              <p className="mt-1.5 text-xs text-muted">
                {isNe ? "मान्य अवधि:" : "Valid:"}{" "}
                {data.subscription.starts_at
                  ? formatBusinessDate(data.subscription.starts_at.slice(0, 10), locale)
                  : "—"}{" "}
                →{" "}
                {data.subscription.expires_at
                  ? formatBusinessDate(data.subscription.expires_at.slice(0, 10), locale)
                  : "—"}
              </p>
            </div>
          ) : (
            <div className="space-y-2 rounded-xl border border-line bg-canvas/40 p-3.5 text-sm">
              <p className="text-muted">
                {isNe
                  ? "कुनै सक्रिय सदस्यता योजना छैन। सबै फार्म मोड्युलहरू खुला छन्।"
                  : "No active annual plan yet. All farm modules remain open."}
              </p>
              <Link
                href="/farmer/subscription"
                className="inline-flex items-center gap-1 text-xs font-bold text-brand-700 hover:underline"
              >
                {isNe ? "वार्षिक योजनाहरू हेर्नुहोस्" : "View annual plans"} →
              </Link>
            </div>
          )}
        </Card>

        <Card className="space-y-3 lg:col-span-1">
          <h2 className="text-base font-bold text-ink">
            {isNe ? "हालका गतिविधि" : "Recent Farm Activity"}
          </h2>
          {data.recent_activity.length === 0 ? (
            <EmptyState
              compact
              title={isNe ? "अहिलेसम्म कुनै गतिविधि छैन" : "No recent records"}
              description={
                isNe
                  ? "तपाईंले दूध, बिक्री वा दाना टिपेपछि यहाँ देखिनेछ।"
                  : "Milk, sales, and feed entries will appear here."
              }
            />
          ) : (
            <ul className="divide-y divide-line/70 text-sm">
              {data.recent_activity.slice(0, 5).map((item, index) => (
                <li
                  key={`${item.type}-${index}`}
                  className="flex items-start justify-between gap-2 py-2 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-ink">{recentActivityLabel(item, isNe)}</p>
                    <p className="text-xs text-muted">{recentActivityDetail(item, isNe, locale)}</p>
                  </div>
                  <span className="shrink-0 text-xs text-muted">
                    {item.date ? formatBusinessDate(item.date, locale) : ""}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="space-y-3 lg:col-span-1">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Bell className="size-4 text-brand-700" aria-hidden="true" />
              <h2 className="text-base font-bold text-ink">
                {isNe ? "महत्त्वपूर्ण सूचनाहरू" : "Important Notifications"}
              </h2>
            </div>
            <Link href="/farmer/notifications" className="text-xs font-semibold text-brand-700 hover:underline">
              {isNe ? "सबै" : "All"}
            </Link>
          </div>
          {data.notifications.length === 0 ? (
            <EmptyState
              compact
              title={isNe ? "कुनै नयाँ सूचना छैन" : "No notifications yet"}
              description={
                isNe
                  ? "भेटघाट, सदस्यता र स्वास्थ्य सम्झनाहरू यहाँ देखिनेछन्।"
                  : "Appointment updates and farm reminders appear here."
              }
            />
          ) : (
            <ul className="space-y-2 text-sm">
              {data.notifications.slice(0, 4).map((note) => (
                <li
                  key={note.id}
                  className={`rounded-xl border p-2.5 ${
                    note.read_at ? "border-line bg-surface" : "border-brand-200 bg-brand-50/40"
                  }`}
                >
                  <p className="font-semibold text-ink">
                    {note.title || (isNe ? "सूचना" : "Notification")}
                  </p>
                  <p className="mt-0.5 line-clamp-2 text-xs text-muted">
                    {note.message
                      ? formatEmbeddedBusinessDates(note.message, locale)
                      : isNe
                        ? "विवरण उपलब्ध छैन।"
                        : "Details unavailable."}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
