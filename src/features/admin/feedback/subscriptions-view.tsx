"use client";

import { useRouter } from "next/navigation";
import { useActionState, useState, useTransition } from "react";

import { CountryFlag } from "@/components/common/country-flag";
import { Alert } from "@/components/ui/alert";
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
  manualAssignSubscriptionAction,
  saveSubscriptionPlanAction,
  verifyAdminPaymentAction,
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
  duration_days: number;
  is_active: boolean;
  display_order: number | null;
}

export interface AdminSubscriptionRow {
  id: number;
  status: string;
  starts_at: string | null;
  expires_at: string | null;
  plan_name_snapshot?: string | null;
  price_snapshot?: string | number | null;
  currency_snapshot?: string | null;
  farmer?: { farmer_code?: string; full_name?: string } | null;
  plan?: { name?: string } | null;
}

export interface AdminPaymentRow {
  id: number;
  reference: string;
  status: string;
  amount: string | number;
  currency: string;
  country_code?: string | null;
  created_at: string | null;
  paid_at: string | null;
  farmer?: { farmer_code?: string; full_name?: string } | null;
  plan?: { name?: string } | null;
}

export function AdminSubscriptionsView({
  plans,
  subscriptions,
  payments,
  paymentSummary,
  countries,
}: {
  plans: AdminPlanRow[];
  subscriptions: AdminSubscriptionRow[];
  payments: AdminPaymentRow[];
  paymentSummary: { total: number; success: number; pending: number; failed: number; collected_by_currency: Record<string, string> } | null;
  countries: Array<{ code: string; name_en: string; name_ne?: string | null; flag_emoji?: string | null }>;
}) {
  const { locale } = useTranslation();
  const router = useRouter();
  const isNe = locale === "ne";
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [editingPlan, setEditingPlan] = useState<AdminPlanRow | null>(null);
  const [, startTransition] = useTransition();

  const [planState, planAction, planPending] = useActionState(async (prev: { success: boolean; message: string } | null, fd: FormData) => {
    const res = await saveSubscriptionPlanAction(prev, fd);
    if (res.success) {
      setMessage(res.message);
      setError(null);
      setEditingPlan(null);
      router.refresh();
    } else setError(res.message);
    return res;
  }, null);

  const [assignState, assignAction, assignPending] = useActionState(async (prev: { success: boolean; message: string } | null, fd: FormData) => {
    const res = await manualAssignSubscriptionAction(prev, fd);
    if (res.success) {
      setMessage(res.message);
      setError(null);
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

  const countryOptions: Array<{ code: string; name_en: string; name_ne?: string | null }> =
    countries.length > 0
      ? countries
      : [
          { code: "NP", name_en: "Nepal", name_ne: "नेपाल" },
          { code: "IN", name_en: "India", name_ne: "भारत" },
        ];
  const countryByCode = new Map(countryOptions.map((country) => [country.code, country]));
  const countryName = (code: string) => {
    const country = countryByCode.get(code);
    return country ? (isNe ? country.name_ne || country.name_en : country.name_en) : code;
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-ink">{isNe ? "सदस्यता व्यवस्थापन" : "Subscription management"}</h1>
        <p className="mt-1 text-sm text-muted">
          {isNe ? "योजना, मूल्य इतिहास, सदस्यता र भुक्तानी व्यवस्थापन। सदस्यताले कुनै सुविधा सीमित गर्दैन।" : "Manage plans, price history, subscriptions and payments. Plans never gate features."}
        </p>
      </div>
      {error && <Alert tone="danger">{error}</Alert>}
      {message && <Alert tone="success">{message}</Alert>}

      <Card>
        <h2 className="mb-3 text-base font-bold text-ink">
          {editingPlan ? (isNe ? `योजना सम्पादन: ${editingPlan.name}` : `Edit plan: ${editingPlan.name}`) : (isNe ? "नयाँ योजना" : "Create plan")}
        </h2>
        {planState && !planState.success && <Alert tone="danger" className="mb-3">{planState.message}</Alert>}
        <form key={editingPlan?.id ?? "new"} action={planAction} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {editingPlan && <input type="hidden" name="id" value={editingPlan.id} />}
          {!editingPlan && (
            <FormField label={isNe ? "कोड" : "Code"} htmlFor="pl-code">
              <Input id="pl-code" name="code" placeholder="silver" />
            </FormField>
          )}
          <FormField label={isNe ? "नाम" : "Name"} htmlFor="pl-name" required>
            <Input id="pl-name" name="name" defaultValue={editingPlan?.name ?? ""} required />
          </FormField>
          <FormField label={isNe ? "नेपाली नाम" : "Nepali name"} htmlFor="pl-name-ne">
            <Input id="pl-name-ne" name="name_ne" defaultValue={editingPlan?.name_ne ?? ""} />
          </FormField>
          <FormField label={isNe ? "वार्षिक मूल्य" : "Yearly price"} htmlFor="pl-price" required>
            <Input id="pl-price" name="price" type="number" step="0.01" min="0" defaultValue={editingPlan ? Number(editingPlan.price) : ""} required />
          </FormField>
          <FormField label={isNe ? "मुद्रा" : "Currency"} htmlFor="pl-currency" required>
            <Input id="pl-currency" name="currency" defaultValue={editingPlan?.currency ?? "NPR"} maxLength={3} required />
          </FormField>
          <FormField label={isNe ? "अवधि (दिन)" : "Duration (days)"} htmlFor="pl-duration">
            <Input id="pl-duration" name="duration_days" type="number" min="1" max="3650" defaultValue={editingPlan?.duration_days ?? 365} />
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
          <div className="sm:col-span-2 lg:col-span-3">
            <p className="mb-1.5 text-xs font-semibold text-ink">{isNe ? "उपलब्ध देशहरू" : "Country availability"}</p>
            <div className="flex flex-wrap gap-3">
              {countryOptions.map((country) => (
                <label key={country.code} className="inline-flex items-center gap-1.5 text-sm text-ink">
                  <input
                    type="checkbox"
                    name="country_codes"
                    value={country.code}
                    defaultChecked={editingPlan ? (editingPlan.country_codes ?? []).includes(country.code) : country.code === "NP"}
                    className="size-4 accent-brand-600"
                  />
                  <CountryFlag code={country.code} label={isNe ? country.name_ne || country.name_en : country.name_en} />
                  {isNe ? country.name_ne || country.name_en : country.name_en}
                </label>
              ))}
            </div>
          </div>
          <FormField label={isNe ? "अंग्रेजी विवरण" : "English description"} htmlFor="pl-den">
            <Textarea id="pl-den" name="description_en" rows={2} defaultValue={editingPlan?.description_en ?? ""} />
          </FormField>
          <FormField label={isNe ? "नेपाली विवरण" : "Nepali description"} htmlFor="pl-dne">
            <Textarea id="pl-dne" name="description_ne" rows={2} defaultValue={editingPlan?.description_ne ?? ""} />
          </FormField>
          <FormField label={isNe ? "प्रमोशनल विवरण (नेपाली)" : "Promotional (Nepali)"} htmlFor="pl-pne">
            <Input id="pl-pne" name="promotional_description_ne" defaultValue={editingPlan?.promotional_description_ne ?? ""} />
          </FormField>
          <FormField label={isNe ? "प्रमोशनल विवरण (अंग्रेजी)" : "Promotional (English)"} htmlFor="pl-pen">
            <Input id="pl-pen" name="promotional_description_en" defaultValue={editingPlan?.promotional_description_en ?? ""} />
          </FormField>
          <div className="flex items-end gap-2 sm:col-span-2 lg:col-span-3">
            <Button type="submit" loading={planPending}>{isNe ? "योजना सुरक्षित" : "Save plan"}</Button>
            {editingPlan && <Button type="button" variant="secondary" onClick={() => setEditingPlan(null)}>{isNe ? "रद्द" : "Cancel"}</Button>}
          </div>
        </form>

        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {plans.map((plan) => (
            <div key={plan.id} className="rounded-xl border border-line p-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-semibold text-ink">{plan.name} <span className="font-mono text-xs text-muted">{plan.code}</span></p>
                  <p className="text-sm font-bold text-brand-700">{plan.currency} {Number(plan.price).toLocaleString(isNe ? "ne-NP" : "en-NP")}</p>
                  <p className="flex flex-wrap items-center gap-1.5 text-xs text-muted">
                    {(plan.country_codes ?? []).length > 0
                      ? (plan.country_codes ?? []).map((code) => (
                          <span key={code} className="inline-flex items-center gap-1">
                            <CountryFlag code={code} label={countryName(code)} />
                            {countryName(code)}
                          </span>
                        ))
                      : "—"}
                    <span>· {plan.duration_days} {isNe ? "दिन" : "days"}</span>
                  </p>
                </div>
                <Badge tone={plan.is_active ? "success" : "neutral"}>{plan.is_active ? "active" : "inactive"}</Badge>
              </div>
              <Button type="button" size="sm" variant="secondary" className="mt-2" onClick={() => setEditingPlan(plan)}>
                {isNe ? "सम्पादन" : "Edit"}
              </Button>
            </div>
          ))}
        </div>
      </Card>

      <Card>
        <h2 className="mb-3 text-base font-bold text-ink">{isNe ? "सदस्यता म्यानुअल असाइन / नवीकरण" : "Manual assign or renew subscription"}</h2>
        {assignState && !assignState.success && <Alert tone="danger" className="mb-3">{assignState.message}</Alert>}
        <form action={assignAction} className="grid gap-4 sm:grid-cols-3">
          <FormField label={isNe ? "किसान कोड" : "Farmer code"} htmlFor="as-code" required>
            <Input id="as-code" name="farmer_code" placeholder="FMR-…" required />
          </FormField>
          <FormField label={isNe ? "योजना" : "Plan"} htmlFor="as-plan" required>
            <Select id="as-plan" name="plan_id" required defaultValue="">
              <option value="">{isNe ? "छान्नुहोस्" : "Select"}</option>
              {plans.filter((p) => p.is_active).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </Select>
          </FormField>
          <FormField label={isNe ? "नोट" : "Audit note"} htmlFor="as-notes">
            <Input id="as-notes" name="notes" />
          </FormField>
          <div className="sm:col-span-3">
            <Button type="submit" loading={assignPending}>{isNe ? "असाइन गर्नुहोस्" : "Assign subscription"}</Button>
          </div>
        </form>
      </Card>

      {paymentSummary && (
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

      <Card padded={false} className="overflow-hidden">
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
                    <td className="px-3 py-2 font-mono text-xs">{payment.reference}</td>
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
                      <Badge tone={payment.status === "success" ? "success" : payment.status === "pending" ? "warning" : "danger"}>{payment.status}</Badge>
                    </td>
                    <td className="px-3 py-2">
                      <div className="flex justify-end gap-1.5">
                        {payment.status === "pending" && (
                          <Button type="button" size="sm" variant="secondary" onClick={() => verifyPayment(payment.id)}>
                            {isNe ? "प्रमाणित गर्नुहोस्" : "Verify"}
                          </Button>
                        )}
                        {payment.status === "success" && (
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
      </Card>

      <Card padded={false} className="overflow-hidden">
        <div className="border-b border-line px-4 py-3"><h2 className="text-base font-bold text-ink">{isNe ? "सदस्यताहरू" : "Farmer subscriptions"}</h2></div>
        {subscriptions.length === 0 ? (
          <div className="p-5"><EmptyState compact title={isNe ? "सदस्यता छैन।" : "No subscriptions yet."} /></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-line bg-canvas text-left text-xs uppercase text-muted">
                  <th className="px-3 py-2">{isNe ? "किसान" : "Farmer"}</th>
                  <th className="px-3 py-2">{isNe ? "योजना" : "Plan"}</th>
                  <th className="px-3 py-2">{isNe ? "सुरु" : "Start"}</th>
                  <th className="px-3 py-2">{isNe ? "समाप्ति" : "Expiry"}</th>
                  <th className="px-3 py-2">{isNe ? "स्थिति" : "Status"}</th>
                </tr>
              </thead>
              <tbody>
                {subscriptions.map((sub) => (
                  <tr key={sub.id} className="border-b border-line/60">
                    <td className="px-3 py-2">{sub.farmer?.full_name ?? "—"} <span className="font-mono text-xs text-muted">{sub.farmer?.farmer_code ?? ""}</span></td>
                    <td className="px-3 py-2">{sub.plan_name_snapshot ?? sub.plan?.name ?? "—"}</td>
                    <td className="px-3 py-2">{sub.starts_at?.slice(0, 10)}</td>
                    <td className="px-3 py-2">{sub.expires_at?.slice(0, 10)}</td>
                    <td className="px-3 py-2"><Badge tone={sub.status === "active" ? "success" : "neutral"}>{sub.status}</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
