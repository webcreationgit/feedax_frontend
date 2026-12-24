"use client";

import { CheckCircle2, Pencil, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useActionState, useState, useTransition } from "react";

import { PageHeader } from "@/components/ui/page-header";
import { TabLinkStrip } from "@/components/ui/tabs";

import { CountryFlag } from "@/components/common/country-flag";
import { Alert } from "@/components/ui/alert";
import { AdminPager } from "@/features/admin/admin-ui";
import { Dialog } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useTranslation } from "@/hooks/use-translation";
import {
  entitlementBenefitLines,
  type PlanEntitlements,
} from "@/features/subscriptions/entitlement-labels";

import {
  manualAssignSubscriptionAction,
  saveSubscriptionPlanAction,
  setSubscriptionPlanActiveAction,
  verifyAdminPaymentAction,
  updateSubscriptionPaymentAction,
} from "./actions";

export interface AdminPlanRow {
  id: number;
  code: string;
  name: string;
  name_ne: string | null;
  description_en: string | null;
  description_ne: string | null;
  promotional_description_en: string | null;
  promotional_description_ne: string | null;
  price: string | number;
  currency: string;
  country_codes: string[] | null;
  country_prices?: Record<string, string | number> | null;
  duration_days: number;
  is_active: boolean;
  display_order: number | null;
  entitlements?: PlanEntitlements | null;
}

export interface AdminSubscriptionRow {
  id: number;
  status: string;
  starts_at: string | null;
  expires_at: string | null;
  plan_name_snapshot?: string | null;
  price_snapshot?: string | number | null;
  currency_snapshot?: string | null;
  farmer?: { farmer_code?: string; full_name?: string; country?: { code?: string } | null } | null;
  plan?: { name?: string } | null;
  payment?: { status?: string } | null;
}

export interface AdminPaymentRow {
  id: number;
  reference: string;
  status: string;
  gateway: "cash" | "dynamix_qr";
  gateway_transaction_id?: string | null;
  verified_by?: { name: string } | null;
  failure_reason?: string | null;
  amount: string | number;
  currency: string;
  country_code?: string | null;
  created_at: string | null;
  paid_at: string | null;
  farmer?: { farmer_code?: string; full_name?: string } | null;
  plan?: { name?: string } | null;
}

export type SubscriptionSection = "plans" | "farmers" | "payments";

export function AdminSubscriptionsView({
  section,
  path,
  query,
  pagination,
  plans,
  subscriptions,
  payments,
  paymentSummary,
  countries,
}: {
  section: SubscriptionSection;
  path: string;
  query: Record<string, string>;
  pagination?: { current_page: number; last_page: number; total: number; per_page: number };
  plans: AdminPlanRow[];
  subscriptions: AdminSubscriptionRow[];
  payments: AdminPaymentRow[];
  paymentSummary: { total: number; success: number; pending: number; failed: number; collected_by_currency: Record<string, string> } | null;
  countries: Array<{ code: string; name_en: string; name_ne?: string | null; currency: string; is_active: boolean }>;
}) {
  const { locale } = useTranslation();
  const router = useRouter();
  const isNe = locale === "ne";
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [editingPlan, setEditingPlan] = useState<AdminPlanRow | null>(null);
  const [planDialogOpen, setPlanDialogOpen] = useState(false);
  const [assignOpen, setAssignOpen] = useState(false);
  const [cashOpen, setCashOpen] = useState(false);
  const [working, startTransition] = useTransition();
  const [review, setReview] = useState<{ id: number; operation: "review-cash" | "cancel"; decision?: "verify" | "reject" } | null>(null);

  function finish(result: { success: boolean; message: string }) {
    setError(result.success ? null : result.message);
    setMessage(result.success ? result.message : null);
    if (result.success) {
      setReview(null);
      router.refresh();
    }
  }

  function submitReview(data: FormData) {
    if (!review) return;
    startTransition(async () => finish(await updateSubscriptionPaymentAction(review.operation, {
      id: review.id,
      decision: review.decision,
      received: data.get("received") === "on",
      reference: String(data.get("reference") || "") || undefined,
      reason: String(data.get("reason") || "") || undefined,
    })));
  }

  function recordCash(data: FormData) {
    startTransition(async () => {
      const res = await updateSubscriptionPaymentAction("cash", {
        farmer_code: String(data.get("farmer_code") || "").trim(),
        plan_id: Number(data.get("plan_id")),
      });
      if (res.success) setCashOpen(false);
      finish(res);
    });
  }

  function openPlan(plan: AdminPlanRow | null) {
    setEditingPlan(plan);
    setPlanDialogOpen(true);
  }

  function featureLines(plan: AdminPlanRow): string[] {
    return entitlementBenefitLines(plan.entitlements, isNe);
  }

  const [planState, planAction, planPending] = useActionState(async (prev: { success: boolean; message: string } | null, fd: FormData) => {
    const res = await saveSubscriptionPlanAction(prev, fd);
    if (res.success) {
      setMessage(res.message);
      setError(null);
      setEditingPlan(null);
      setPlanDialogOpen(false);
      router.refresh();
    } else setError(res.message);
    return res;
  }, null);

  const [assignState, assignAction, assignPending] = useActionState(async (prev: { success: boolean; message: string } | null, fd: FormData) => {
    const res = await manualAssignSubscriptionAction(prev, fd);
    if (res.success) {
      setMessage(res.message);
      setError(null);
      setAssignOpen(false);
      router.refresh();
    } else setError(res.message);
    return res;
  }, null);

  function verifyPayment(id: number) {
    startTransition(async () => {
      const res = await verifyAdminPaymentAction(id);
      if (res.success) { setMessage(res.message); setError(null); router.refresh(); }
      else setError(res.message);
    });
  }

  const countryOptions = countries.filter((country) => country.is_active);
  const countryByCode = new Map(countryOptions.map((country) => [country.code, country]));
  const countryName = (code: string) => {
    const country = countryByCode.get(code);
    return country ? (isNe ? country.name_ne || country.name_en : country.name_en) : code;
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={isNe ? "सदस्यता र भुक्तानी" : "Subscriptions & Payments"}
        description={isNe
          ? "वार्षिक योजना, किसान सदस्यता र भुक्तानी एकै ठाउँबाट व्यवस्थापन गर्नुहोस्।"
          : "Manage annual plans, farmer subscriptions and payments in one place."}
        actions={
          section === "plans" ? (
            <Button type="button" onClick={() => openPlan(null)}><Plus className="size-4" aria-hidden="true" />{isNe ? "नयाँ योजना" : "New Plan"}</Button>
          ) : section === "farmers" ? (
            <Button type="button" onClick={() => setAssignOpen(true)}><Plus className="size-4" aria-hidden="true" />{isNe ? "सदस्यता असाइन" : "Assign Subscription"}</Button>
          ) : (
            <Button type="button" onClick={() => setCashOpen(true)}><Plus className="size-4" aria-hidden="true" />{isNe ? "नगद भुक्तानी" : "Record Cash Payment"}</Button>
          )
        }
      />
      <TabLinkStrip
        ariaLabel={isNe ? "सदस्यता खण्ड" : "Subscription sections"}
        activeId={section}
        items={[
          { id: "plans", label: isNe ? "सदस्यता योजनाहरू" : "Subscription Plans", href: "/admin/subscriptions/plans" },
          { id: "farmers", label: isNe ? "किसान सदस्यताहरू" : "Farmer Subscriptions", href: "/admin/subscriptions/farmers" },
          { id: "payments", label: isNe ? "भुक्तानी र रसिद" : "Payments & Receipts", href: "/admin/subscriptions/payments" },
        ]}
      />
      {error && <Alert tone="danger">{error}</Alert>}
      {message && <Alert tone="success">{message}</Alert>}

      {section === "plans" && (plans.length === 0 ? (
        <Card><EmptyState compact title={isNe ? "अहिलेसम्म योजना छैन।" : "No plans yet."} /></Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {plans.map((plan) => {
            const features = featureLines(plan);
            const overview = (isNe ? plan.description_ne : plan.description_en) || plan.description_en || plan.description_ne;
            const prices = plan.country_prices && Object.keys(plan.country_prices).length > 0
              ? Object.entries(plan.country_prices).map(([code, price]) => ({ code, currency: countryByCode.get(code)?.currency ?? plan.currency, price }))
              : (plan.country_codes?.length ? plan.country_codes : [""]).map((code) => ({ code, currency: plan.currency, price: plan.price }));
            return (
              <Card key={plan.id} className={`flex flex-col ${plan.is_active ? "" : "opacity-70"}`}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-lg font-extrabold text-ink">{isNe && plan.name_ne ? plan.name_ne : plan.name}</h3>
                    <p className="font-mono text-xs text-muted">{plan.code}</p>
                  </div>
                  <Badge tone={plan.is_active ? "success" : "neutral"}>{plan.is_active ? (isNe ? "सक्रिय" : "Active") : (isNe ? "निष्क्रिय" : "Inactive")}</Badge>
                </div>
                <div className="mt-3 space-y-1">
                  {prices.map((p) => (
                    <p key={p.code || "default"} className="flex items-center gap-2 text-xl font-extrabold text-brand-700">
                      {p.code && <CountryFlag code={p.code} label={countryName(p.code)} />}
                      {p.currency} {Number(p.price).toLocaleString(locale)}
                      <span className="text-xs font-medium text-muted">/ {isNe ? `वर्ष (${plan.duration_days} दिन)` : `year (${plan.duration_days} days)`}</span>
                    </p>
                  ))}
                </div>
                {overview && <p className="mt-2 text-sm text-muted">{overview}</p>}
                <div className="mt-4 flex-1 border-t border-line pt-3">
                  <p className="mb-2 text-xs font-bold uppercase tracking-wide text-muted">{isNe ? "समावेश सुविधाहरू" : "Included features"}</p>
                  {features.length === 0 ? (
                    <p className="text-sm text-muted">{isNe ? "सुविधा थपिएको छैन — सम्पादन गरी थप्नुहोस्।" : "No features listed yet — edit to add them."}</p>
                  ) : (
                    <ul className="space-y-1.5">
                      {features.map((f, i) => (
                        <li key={i + f} className="flex items-start gap-2 text-sm text-ink">
                          <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-brand-600" aria-hidden="true" />{f}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                <div className="mt-4 flex gap-2 border-t border-line pt-3">
                  <Button type="button" size="sm" variant="secondary" onClick={() => openPlan(plan)}><Pencil className="size-3.5" aria-hidden="true" />{isNe ? "सम्पादन" : "Edit Plan"}</Button>
                  <Button type="button" size="sm" variant="secondary" disabled={working}
                    onClick={() => startTransition(async () => finish(await setSubscriptionPlanActiveAction(plan.id, !plan.is_active)))}>
                    {plan.is_active ? (isNe ? "निष्क्रिय गर्नुहोस्" : "Deactivate") : (isNe ? "सक्रिय गर्नुहोस्" : "Activate")}
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      ))}

      <Dialog open={planDialogOpen} onClose={() => !planPending && setPlanDialogOpen(false)} size="lg"
        title={editingPlan ? (isNe ? `योजना सम्पादन: ${editingPlan.name}` : `Edit plan: ${editingPlan.name}`) : (isNe ? "नयाँ योजना" : "Create plan")}>
        {planState && !planState.success && <Alert tone="danger" className="mb-3">{planState.message}</Alert>}
        <form key={editingPlan?.id ?? "new"} action={planAction} className="grid gap-4 sm:grid-cols-2">
          {editingPlan && <input type="hidden" name="id" value={editingPlan.id} />}
          {!editingPlan && (
            <FormField label={isNe ? "कोड" : "Code"} htmlFor="pl-code">
              <Input id="pl-code" name="code" placeholder="SILVER" />
            </FormField>
          )}
          <FormField label={isNe ? "नाम" : "Name"} htmlFor="pl-name" required>
            <Input id="pl-name" name="name" defaultValue={editingPlan?.name ?? ""} required />
          </FormField>
          <FormField label={isNe ? "नेपाली नाम" : "Nepali name"} htmlFor="pl-name-ne">
            <Input id="pl-name-ne" name="name_ne" defaultValue={editingPlan?.name_ne ?? ""} />
          </FormField>
          <FormField label={isNe ? "क्रम" : "Display order"} htmlFor="pl-order">
            <Input id="pl-order" name="display_order" type="number" min="0" defaultValue={editingPlan?.display_order ?? plans.length} />
          </FormField>
          <FormField label={isNe ? "स्थिति" : "Status"} htmlFor="pl-active">
            <Select id="pl-active" name="is_active" defaultValue={editingPlan ? (editingPlan.is_active ? "1" : "0") : "1"}>
              <option value="1">{isNe ? "सक्रिय" : "Active"}</option>
              <option value="0">{isNe ? "निष्क्रिय" : "Inactive"}</option>
            </Select>
          </FormField>
          <fieldset className="grid gap-3 sm:col-span-2 sm:grid-cols-2">
            <legend className="mb-2 text-sm font-semibold text-ink">{isNe ? "देशअनुसार वार्षिक मूल्य" : "Annual prices by country"}</legend>
            {countryOptions.map((country) => {
              const legacyPrice = editingPlan && !editingPlan.country_prices
                && (!editingPlan.country_codes?.length || editingPlan.country_codes.includes(country.code))
                && editingPlan.currency === country.currency ? editingPlan.price : "";
              return (
                <FormField key={country.code} label={countryName(country.code) + " (" + country.currency + ")"} htmlFor={"price-" + country.code}>
                  <Input id={"price-" + country.code} name={"price_" + country.code} type="number" step="0.01" min={0} max={9999999999.99}
                    defaultValue={editingPlan?.country_prices?.[country.code] ?? legacyPrice} placeholder={isNe ? "उपलब्ध छैन" : "Unavailable"} />
                </FormField>
              );
            })}
          </fieldset>
          <FormField label={isNe ? "योजनाको विवरण (अंग्रेजी)" : "Plan overview (English)"} htmlFor="pl-den">
            <Textarea id="pl-den" name="description_en" rows={2} defaultValue={editingPlan?.description_en ?? ""} />
          </FormField>
          <FormField label={isNe ? "योजनाको विवरण (नेपाली)" : "Plan overview (Nepali)"} htmlFor="pl-dne">
            <Textarea id="pl-dne" name="description_ne" rows={2} defaultValue={editingPlan?.description_ne ?? ""} />
          </FormField>
          <fieldset className="grid gap-3 sm:col-span-2 sm:grid-cols-2">
            <legend className="mb-2 text-sm font-semibold text-ink">{isNe ? "फार्म पहुँच" : "Farm access"}</legend>
            <FormField label={isNe ? "फार्म सीमा" : "Farm access"} htmlFor="pl-farm-access">
              <Select id="pl-farm-access" name="farm_access" defaultValue={editingPlan?.entitlements?.farm_access ?? "unlimited"}>
                <option value="single">{isNe ? "एउटा फार्म" : "Single farm"}</option>
                <option value="multiple">{isNe ? "धेरै फार्म" : "Multiple farms"}</option>
                <option value="unlimited">{isNe ? "असीमित फार्म" : "Unlimited farms"}</option>
              </Select>
            </FormField>
            <FormField label={isNe ? "अधिकतम फार्म" : "Maximum farms"} htmlFor="pl-max-farms">
              <Input id="pl-max-farms" name="max_farms" type="number" min="1" defaultValue={editingPlan?.entitlements?.max_farms ?? 2} />
            </FormField>
          </fieldset>
          <fieldset className="grid gap-2 sm:col-span-2 sm:grid-cols-2">
            <legend className="mb-2 text-sm font-semibold text-ink">{isNe ? "सुविधा पहुँच" : "Feature access"}</legend>
            {[
              ["animals", isNe ? "पशु व्यवस्थापन" : "Animal management"],
              ["feed", isNe ? "दाना व्यवस्थापन" : "Feed management"],
              ["health", isNe ? "पशु स्वास्थ्य" : "Animal health"],
              ["vaccination", isNe ? "खोप र जुका" : "Vaccination and deworming"],
              ["reproduction", isNe ? "प्रजनन" : "Reproduction"],
              ["milk", isNe ? "दूध व्यवस्थापन" : "Milk management"],
              ["finance", isNe ? "फार्म वित्त" : "Farm finance"],
              ["animal_finance", isNe ? "पशुगत वित्त" : "Individual animal finance"],
              ["consultation", isNe ? "डाक्टर परामर्श" : "Doctor consultation"],
              ["ai_assistant", isNe ? "एआई सहायक" : "AI assistant"],
              ["ai_voice", isNe ? "आवाज सहायक" : "AI voice assistant"],
              ["pdf_reports", isNe ? "PDF रिपोर्ट" : "PDF reports"],
              ["advanced_reports", isNe ? "उन्नत रिपोर्ट" : "Advanced reports"],
            ].map(([key, label]) => (
              <label key={key} className="flex items-center gap-2 text-sm">
                <input type="hidden" name={`feature_${key}`} value="0" />
                <input type="checkbox" name={`feature_${key}`} value="1" defaultChecked={editingPlan?.entitlements?.features?.[key] !== false} />
                {label}
              </label>
            ))}
          </fieldset>
          <fieldset className="grid gap-3 sm:col-span-2 sm:grid-cols-2">
            <legend className="mb-2 text-sm font-semibold text-ink">{isNe ? "एआई र परामर्श सीमा" : "AI and consultation limits"}</legend>
            <label className="flex items-center gap-2 text-sm">
              <input type="hidden" name="ai_text_unlimited" value="0" />
              <input type="checkbox" name="ai_text_unlimited" value="1" defaultChecked={editingPlan?.entitlements?.ai_text_unlimited !== false} />
              {isNe ? "एआई असीमित" : "Unlimited AI text"}
            </label>
            <FormField label={isNe ? "एआई अनुरोध सीमा" : "AI request limit"} htmlFor="pl-ai-limit">
              <Input id="pl-ai-limit" name="ai_text_limit" type="number" min="1" defaultValue={editingPlan?.entitlements?.ai_text_limit ?? ""} />
            </FormField>
            <FormField label={isNe ? "एआई रिसेट अवधि" : "AI reset period"} htmlFor="pl-ai-period">
              <Select id="pl-ai-period" name="ai_text_period" defaultValue={editingPlan?.entitlements?.ai_text_period ?? "month"}>
                <option value="day">{isNe ? "दैनिक" : "Day"}</option>
                <option value="month">{isNe ? "मासिक" : "Month"}</option>
                <option value="year">{isNe ? "वार्षिक" : "Year"}</option>
              </Select>
            </FormField>
            <label className="flex items-center gap-2 text-sm">
              <input type="hidden" name="ai_voice_unlimited" value="0" />
              <input type="checkbox" name="ai_voice_unlimited" value="1" defaultChecked={editingPlan?.entitlements?.ai_voice_unlimited !== false} />
              {isNe ? "आवाज असीमित" : "Unlimited voice"}
            </label>
            <FormField label={isNe ? "आवाज मिनेट सीमा" : "Voice minute limit"} htmlFor="pl-voice-limit">
              <Input id="pl-voice-limit" name="ai_voice_minutes" type="number" min="1" defaultValue={editingPlan?.entitlements?.ai_voice_minutes ?? ""} />
            </FormField>
            <label className="flex items-center gap-2 text-sm">
              <input type="hidden" name="consultation_booking" value="0" />
              <input type="checkbox" name="consultation_booking" value="1" defaultChecked={editingPlan?.entitlements?.consultation_booking !== false} />
              {isNe ? "भेट बुक गर्न मिल्ने" : "Appointment booking"}
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input type="hidden" name="consultation_unlimited" value="0" />
              <input type="checkbox" name="consultation_unlimited" value="1" defaultChecked={editingPlan?.entitlements?.consultation_unlimited !== false} />
              {isNe ? "असीमित समावेश परामर्श" : "Unlimited included consultations"}
            </label>
            <FormField label={isNe ? "समावेश परामर्श संख्या" : "Included consultation count"} htmlFor="pl-consult-limit">
              <Input id="pl-consult-limit" name="consultation_included" type="number" min="1" defaultValue={editingPlan?.entitlements?.consultation_included ?? ""} />
            </FormField>
            <FormField label={isNe ? "परामर्श अवधि" : "Consultation period"} htmlFor="pl-consult-period">
              <Select id="pl-consult-period" name="consultation_period" defaultValue={editingPlan?.entitlements?.consultation_period ?? "year"}>
                <option value="month">{isNe ? "मासिक" : "Month"}</option>
                <option value="year">{isNe ? "वार्षिक" : "Year"}</option>
              </Select>
            </FormField>
          </fieldset>
          <div className="flex justify-end gap-2 sm:col-span-2">
            <Button type="button" variant="secondary" onClick={() => setPlanDialogOpen(false)}>{isNe ? "रद्द" : "Cancel"}</Button>
            <Button type="submit" loading={planPending}>{isNe ? "योजना सुरक्षित" : "Save plan"}</Button>
          </div>
        </form>
      </Dialog>

      <Dialog open={assignOpen} onClose={() => !assignPending && setAssignOpen(false)}
        title={isNe ? "सदस्यता म्यानुअल असाइन / नवीकरण" : "Assign or renew subscription"}>
        {assignState && !assignState.success && <Alert tone="danger" className="mb-3">{assignState.message}</Alert>}
        <form action={assignAction} className="space-y-4">
          <FormField label={isNe ? "किसान कोड" : "Farmer code"} htmlFor="as-code" required>
            <Input id="as-code" name="farmer_code" placeholder="FMR-…" required />
          </FormField>
          <FormField label={isNe ? "योजना" : "Plan"} htmlFor="as-plan" required>
            <Select id="as-plan" name="plan_id" required defaultValue="">
              <option value="">{isNe ? "छान्नुहोस्" : "Select"}</option>
              {plans.filter((p) => p.is_active).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </Select>
          </FormField>
          <FormField label={isNe ? "नोट" : "Audit note"} htmlFor="as-notes" required>
            <Input id="as-notes" name="notes" required />
          </FormField>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="confirm_manual_activation" required />
            {isNe ? "भुक्तानी बिना म्यानुअल सक्रियता अनुमति दिन्छु।" : "I authorize manual activation without payment."}
          </label>
          <div className="flex justify-end">
            <Button type="submit" loading={assignPending}>{isNe ? "असाइन गर्नुहोस्" : "Assign subscription"}</Button>
          </div>
        </form>
      </Dialog>

      <Dialog open={cashOpen} onClose={() => !working && setCashOpen(false)} title={isNe ? "नगद भुक्तानी दर्ता" : "Record cash payment"}>
        <form action={recordCash} className="space-y-4">
          <FormField label={isNe ? "किसान कोड" : "Farmer code"} htmlFor="cash-farmer" required>
            <Input id="cash-farmer" name="farmer_code" placeholder="FMR-…" required />
          </FormField>
          <FormField label={isNe ? "योजना" : "Plan"} htmlFor="cash-plan" required>
            <Select id="cash-plan" name="plan_id" defaultValue="" required>
              <option value="">{isNe ? "छान्नुहोस्" : "Select a plan"}</option>
              {plans.filter((plan) => plan.is_active).map((plan) => <option key={plan.id} value={plan.id}>{plan.name}</option>)}
            </Select>
          </FormField>
          <div className="flex justify-end">
            <Button type="submit" loading={working}>{isNe ? "दर्ता गर्नुहोस्" : "Record cash payment"}</Button>
          </div>
        </form>
      </Dialog>

      {section !== "plans" && (
        <form action={path} className="flex flex-wrap items-end gap-3">
          <FormField label="Farmer code" htmlFor="filter-farmer"><Input id="filter-farmer" name="farmer_code" defaultValue={query.farmer_code} /></FormField>
          <FormField label="Country" htmlFor="filter-country">
            <Select id="filter-country" name="country_code" defaultValue={query.country_code ?? ""}>
              <option value="">All countries</option>
              {countries.map((country) => <option key={country.code} value={country.code}>{country.name_en}</option>)}
            </Select>
          </FormField>
          <FormField label="Status" htmlFor="filter-status">
            <Select id="filter-status" name="status" defaultValue={query.status ?? ""}>
              <option value="">All statuses</option>
              {(section === "farmers" ? ["active", "expired", "cancelled"] : ["pending", "verified", "rejected", "success", "failed", "expired", "cancelled"])
                .map((status) => <option key={status} value={status}>{status}</option>)}
            </Select>
          </FormField>
          {section === "farmers" && (
            <FormField label={isNe ? "चाँडै सकिने" : "Expiring"} htmlFor="filter-expiring">
              <Select id="filter-expiring" name="expiring_days" defaultValue={query.expiring_days ?? ""}>
                <option value="">{isNe ? "सबै" : "Any time"}</option>
                <option value="30">{isNe ? "३० दिनभित्र" : "Within 30 days"}</option>
              </Select>
            </FormField>
          )}
          {section === "payments" && <FormField label="Method" htmlFor="filter-method">
            <Select id="filter-method" name="method" defaultValue={query.method ?? ""}>
              <option value="">All methods</option>
              <option value="cash">Cash Payment (COD)</option>
              <option value="dynamix_qr">Dynamix QR</option>
            </Select>
          </FormField>}
          <Button type="submit" variant="secondary">Filter</Button>
        </form>
      )}

      {section === "payments" && paymentSummary && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: isNe ? "कुल भुक्तानी" : "Total payments", value: String(paymentSummary.total) },
            { label: isNe ? "सफल" : "Successful", value: String(paymentSummary.success) },
            { label: isNe ? "पेन्डिङ" : "Pending", value: String(paymentSummary.pending) },
            {
              label: isNe ? "संकलन" : "Collected",
              value: Object.entries(paymentSummary.collected_by_currency ?? {}).map(([cur, total]) => `${cur} ${Number(total).toLocaleString(isNe ? "ne-NP" : "en-NP")}`).join(" · ") || "—",
            },
          ].map((item) => (
            <Card key={item.label} className="p-4">
              <p className="text-xs uppercase text-muted">{item.label}</p>
              <p className="mt-1 text-lg font-bold text-ink">{item.value}</p>
            </Card>
          ))}
        </div>
      )}

      {section === "payments" && <Card padded={false} className="overflow-hidden">
        <div className="border-b border-line px-4 py-3"><h2 className="text-base font-bold text-ink">{isNe ? "भुक्तानीहरू" : "Subscription payments"}</h2></div>
        {payments.length === 0 ? (
          <div className="p-5"><EmptyState compact title={isNe ? "भुक्तानी छैन।" : "No payments yet."} /></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-line bg-canvas text-left text-xs uppercase text-muted">
                  <th className="px-3 py-2">{isNe ? "सन्दर्भ" : "Reference"}</th>
                  <th className="px-3 py-2">{isNe ? "किसान" : "Farmer"}</th>
                  <th className="px-3 py-2">{isNe ? "योजना" : "Plan"}</th>
                  <th className="px-3 py-2">{isNe ? "रकम" : "Amount"}</th>
                  <th className="px-3 py-2">{isNe ? "देश" : "Country"}</th>
                  <th className="px-3 py-2">{isNe ? "स्थिति" : "Status"}</th>
                  <th className="px-3 py-2" />
                </tr>
              </thead>
              <tbody>
                {payments.map((payment) => (
                  <tr key={payment.id} className="border-b border-line/60">
                    <td className="px-3 py-2">
                      <div className="font-mono text-xs">{payment.reference}</div>
                      <p className="text-xs text-muted">{payment.gateway === "cash" ? "Cash Payment (COD)" : "Dynamix QR"}</p>
                      {payment.gateway_transaction_id && <p className="text-xs text-muted">{payment.gateway_transaction_id}</p>}
                      {payment.paid_at && <p className="text-xs text-muted">{payment.paid_at.slice(0, 10)}{payment.verified_by?.name ? " · " + payment.verified_by.name : ""}</p>}
                    </td>
                    <td className="px-3 py-2">{payment.farmer?.full_name ?? "—"}</td>
                    <td className="px-3 py-2">{payment.plan?.name ?? "—"}</td>
                    <td className="px-3 py-2">{payment.currency} {Number(payment.amount).toLocaleString(isNe ? "ne-NP" : "en-NP")}</td>
                    <td className="px-3 py-2">
                      {payment.country_code ? (
                        <span className="inline-flex items-center gap-1.5">
                          <CountryFlag code={payment.country_code} label={countryName(payment.country_code)} />
                          {countryName(payment.country_code)}
                        </span>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="px-3 py-2">
                      <Badge tone={["verified", "success"].includes(payment.status) ? "success" : payment.status === "pending" ? "warning" : "danger"}>{payment.status}</Badge>
                      {payment.failure_reason && <p className="mt-1 max-w-xs text-xs text-muted">{payment.failure_reason}</p>}
                    </td>
                    <td className="px-3 py-2">
                      <div className="flex justify-end gap-1.5">
                        {payment.gateway === "cash" && payment.status === "pending" && (
                          <>
                            <Button type="button" size="sm" variant="secondary" onClick={() => setReview({ id: payment.id, operation: "review-cash", decision: "verify" })}>Verify cash</Button>
                            <Button type="button" size="sm" variant="secondary" onClick={() => setReview({ id: payment.id, operation: "review-cash", decision: "reject" })}>Reject</Button>
                          </>
                        )}
                        {payment.gateway === "dynamix_qr" && ["pending", "expired"].includes(payment.status) && (
                          <Button type="button" size="sm" variant="secondary" disabled={working} onClick={() => verifyPayment(payment.id)}>
                            {isNe ? "प्रमाणित गर्नुहोस्" : "Check gateway status"}
                          </Button>
                        )}
                        {["verified", "success"].includes(payment.status) && (
                          <a href={`/api/pdf/receipt/${payment.id}`} className="inline-flex h-8 items-center rounded-control border border-line px-2.5 text-xs font-semibold text-brand-700 hover:bg-brand-50">
                            {isNe ? "रसिद" : "Receipt"}
                          </a>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>}

      {section === "farmers" && <Card padded={false} className="overflow-hidden">
        <div className="border-b border-line px-4 py-3"><h2 className="text-base font-bold text-ink">{isNe ? "सदस्यताहरू" : "Farmer subscriptions"}</h2></div>
        {subscriptions.length === 0 ? (
          <div className="p-5"><EmptyState compact title={isNe ? "सदस्यता छैन।" : "No subscriptions yet."} /></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-line bg-canvas text-left text-xs uppercase text-muted">
                  <th className="px-3 py-2">{isNe ? "किसान" : "Farmer"}</th>
                  <th className="px-3 py-2">{isNe ? "देश" : "Country"}</th>
                  <th className="px-3 py-2">{isNe ? "योजना" : "Plan"}</th>
                  <th className="px-3 py-2">{isNe ? "सुरु" : "Start"}</th>
                  <th className="px-3 py-2">{isNe ? "समाप्ति" : "Expiry"}</th>
                  <th className="px-3 py-2">{isNe ? "भुक्तानी" : "Payment"}</th>
                  <th className="px-3 py-2">{isNe ? "स्थिति" : "Status"}</th>
                </tr>
              </thead>
              <tbody>
                {subscriptions.map((sub) => (
                  <tr key={sub.id} className="border-b border-line/60">
                    <td className="px-3 py-2">{sub.farmer?.full_name ?? "—"} <span className="font-mono text-xs text-muted">{sub.farmer?.farmer_code ?? ""}</span></td>
                    <td className="px-3 py-2">{sub.farmer?.country?.code ?? "—"}</td>
                    <td className="px-3 py-2">{sub.plan_name_snapshot ?? sub.plan?.name ?? "—"}</td>
                    <td className="px-3 py-2">{sub.starts_at?.slice(0, 10)}</td>
                    <td className="px-3 py-2">{sub.expires_at?.slice(0, 10)}</td>
                    <td className="px-3 py-2">{sub.payment?.status ?? "—"}</td>
                    <td className="px-3 py-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge tone={sub.status === "active" ? "success" : "neutral"}>
                          {sub.status === "active" && sub.starts_at && new Date(sub.starts_at) > new Date() ? "Upcoming" : sub.status}
                        </Badge>
                        {sub.status === "active" && <Button type="button" size="sm" variant="secondary" onClick={() => setReview({ id: sub.id, operation: "cancel" })}>Cancel subscription</Button>}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>}
      {pagination && <AdminPager basePath={path} query={query} page={pagination.current_page} lastPage={pagination.last_page} total={pagination.total} perPage={pagination.per_page} />}

      <Dialog open={review !== null} onClose={() => !working && setReview(null)}
        title={review?.operation === "cancel" ? "Cancel subscription" : review?.decision === "verify" ? "Verify cash payment" : "Reject cash payment"}>
        {review && <form action={submitReview} className="space-y-4">
          {review.decision === "verify" ? (
            <>
              <FormField label="Cash receipt or collection reference (optional)" htmlFor="review-reference"><Input id="review-reference" name="reference" maxLength={100} /></FormField>
              <label className="flex items-center gap-2 text-sm"><input name="received" type="checkbox" required />I confirm the full cash amount was received.</label>
            </>
          ) : (
            <FormField label="Reason" htmlFor="review-reason"><Textarea id="review-reason" name="reason" maxLength={500} required /></FormField>
          )}
          {error && <Alert tone="danger">{error}</Alert>}
          <Button type="submit" loading={working}>{review.decision === "verify" ? "Verify and activate" : "Confirm"}</Button>
        </form>}
      </Dialog>
    </div>
  );
}
