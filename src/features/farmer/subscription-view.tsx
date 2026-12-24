"use client";

import { CheckCircle2, CreditCard, Download, ExternalLink, QrCode, RefreshCw } from "lucide-react";
import { useRouter } from "next/navigation";
import QRCodeLib from "qrcode";
import { useEffect, useMemo, useState, useTransition } from "react";

import { PageHeader } from "@/components/ui/page-header";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { useToast } from "@/components/ui/toast";
import { useTranslation } from "@/hooks/use-translation";
import { formatBusinessDate, formatCurrency, formatDateTime, formatNumber } from "@/lib/i18n/format";
import {
  entitlementBenefitLines,
  type PlanEntitlements,
} from "@/features/subscriptions/entitlement-labels";

import {
  initiateSubscriptionAction,
  verifySubscriptionPaymentAction,
} from "./feedback-actions";

export interface SubscriptionPlanOption {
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
  duration_days: number;
  entitlements?: PlanEntitlements | null;
}

export interface EntitlementState {
  subscription_status: string;
  plan_name?: string | null;
  starts_at?: string | null;
  expires_at?: string | null;
  entitlements: PlanEntitlements;
  usage: {
    farms_used: number;
    farms_limit: number | null;
    ai_requests_used: number;
    ai_requests_limit: number | null;
    ai_requests_remaining: number | null;
    ai_reset_at: string | null;
    voice_minutes_used: number;
    voice_minutes_limit: number | null;
    voice_minutes_remaining: number | null;
    consultations_used: number;
    consultations_limit: number | null;
    consultations_remaining: number | null;
  };
}

export interface FarmerSubscriptionRow {
  id: number;
  subscription_plan_id: number;
  plan_name_snapshot: string;
  price_snapshot: string | number;
  currency_snapshot: string;
  starts_at: string | null;
  expires_at: string | null;
  status: string;
}

export interface FarmerPaymentRow {
  id: number;
  reference: string;
  plan_name_snapshot: string;
  amount: string | number;
  currency: string;
  status: string;
  gateway: "cash" | "dynamix_qr";
  gateway_transaction_id?: string | null;
  expires_at: string | null;
  paid_at: string | null;
  qr_payload: string | null;
  payment_url: string | null;
  failure_reason?: string | null;
}

function gatewayLabel(gateway: FarmerPaymentRow["gateway"], isNe: boolean) {
  if (gateway === "cash") {
    return isNe ? "नगद भुक्तानी" : "Cash payment";
  }

  return "Dynamix QR";
}

function farmerFailureReason(reason: string | null | undefined, isNe: boolean) {
  if (!reason) return null;
  if (/setup is incomplete|API base URL|endpoint is missing|merchant/i.test(reason)) {
    return isNe
      ? "यो भुक्तानी विधि अहिले उपलब्ध छैन।"
      : "This payment method is currently unavailable.";
  }

  return reason;
}

function paymentBadge(status: string, isNe: boolean) {
  switch (status) {
    case "verified":
    case "success":
      return { label: isNe ? "सफल" : "Paid", tone: "success" as const };
    case "pending":
      return { label: isNe ? "पर्खाइमा" : "Pending", tone: "warning" as const };
    case "expired":
      return { label: isNe ? "म्याद सकियो" : "Expired", tone: "neutral" as const };
    case "rejected":
      return { label: isNe ? "अस्वीकृत" : "Rejected", tone: "danger" as const };
    case "failed":
    case "cancelled":
      return { label: isNe ? "असफल / रद्द" : "Failed", tone: "danger" as const };
    default:
      return { label: status, tone: "neutral" as const };
  }
}

function subscriptionBadge(status: string, isNe: boolean) {
  if (status === "active") return { label: isNe ? "सक्रिय" : "Active", tone: "success" as const };
  if (status === "expired") return { label: isNe ? "म्याद सकिएको" : "Expired", tone: "neutral" as const };
  return { label: status, tone: "warning" as const };
}

export function SubscriptionView({
  countryCode,
  businessDate,
  paymentMethods,
  plans,
  current,
  subscriptions,
  payments,
  entitlementState,
}: {
  countryCode: string;
  businessDate: string;
  paymentMethods: ("cash" | "dynamix_qr")[];
  plans: SubscriptionPlanOption[];
  current: FarmerSubscriptionRow | null;
  subscriptions: FarmerSubscriptionRow[];
  payments: FarmerPaymentRow[];
  entitlementState?: EntitlementState | null;
}) {
  const { locale } = useTranslation();
  const isNe = locale === "ne";
  const dayMs = 86400000;
  const todayMs = Date.parse(businessDate);
  const startMs = current?.starts_at ? Date.parse(current.starts_at.slice(0, 10)) : null;
  const endMs = current?.expires_at ? Date.parse(current.expires_at.slice(0, 10)) + dayMs : null;
  const daysLeft = endMs === null ? null : Math.max(0, (endMs - todayMs) / dayMs);
  const elapsedPct = startMs !== null && endMs !== null && endMs > startMs
    ? Math.round(Math.min(1, Math.max(0, (todayMs - startMs) / (endMs - startMs))) * 100)
    : null;
  const router = useRouter();
  const toast = useToast();

  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [qrState, setQrState] = useState<{ payload: string; url: string } | null>(null);
  const [, startTransition] = useTransition();

  const activePendingPayment = useMemo(() => {
    if (!paymentMethods.includes("dynamix_qr")) return null;
    return (
      payments.find(
        (p) => p.status === "pending" && Boolean(p.qr_payload || p.payment_url),
      ) ?? null
    );
  }, [paymentMethods, payments]);

  useEffect(() => {
    let active = true;
    const payload = activePendingPayment?.qr_payload;
    if (!payload) {
      return () => {
        active = false;
      };
    }
    QRCodeLib.toDataURL(payload, { width: 240, margin: 2 })
      .then((url) => {
        if (active) setQrState({ payload, url });
      })
      .catch(() => {
        if (active) setQrState(null);
      });
    return () => {
      active = false;
    };
  }, [activePendingPayment?.qr_payload]);

  const qrDataUrl =
    activePendingPayment?.qr_payload && qrState?.payload === activePendingPayment.qr_payload
      ? qrState.url
      : null;

  function pay(planId: number, method: "cash" | "dynamix_qr") {
    setPendingId(method + "-" + planId);
    startTransition(async () => {
      const result = await initiateSubscriptionAction(planId, method);
      setPendingId(null);
      if (result.success) {
        setError(null);
        setMessage(result.message);
        toast.success(result.message);
        router.refresh();
      } else {
        setMessage(null);
        setError(result.message);
        toast.error(result.message);
      }
    });
  }

  function verify(paymentId: number) {
    setPendingId(`pay-${paymentId}`);
    startTransition(async () => {
      const result = await verifySubscriptionPaymentAction(paymentId);
      setPendingId(null);
      if (result.success) {
        setError(null);
        setMessage(result.message);
        toast.success(result.message);
        router.refresh();
      } else {
        setError(result.message);
        toast.error(result.message);
      }
    });
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={isNe ? "वार्षिक सदस्यता र भुक्तानी" : "Annual Subscription & Payments"}
        description={
          isNe
            ? "वार्षिक सदस्यता योजना छान्नुहोस्, उपलब्ध विधिबाट भुक्तानी गर्नुहोस् र रसिद डाउनलोड गर्नुहोस्।"
            : "Choose an annual plan, use an available payment method, and download verified receipts."
        }
      />

      {error && (
        <Alert tone="danger" title={isNe ? "भुक्तानी सूचना" : "Payment gateway notice"}>
          {error}
        </Alert>
      )}
      {message && <Alert tone="success">{message}</Alert>}

      {/* Active Pending Dynamix QR Checkout Panel */}
      {activePendingPayment && (
        <Card className="border-brand-300 bg-brand-50/40">
          <div className="grid gap-5 md:grid-cols-[240px_1fr] md:items-center">
            <div className="mx-auto flex flex-col items-center rounded-2xl border border-line bg-white p-4 shadow-xs">
              {qrDataUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={qrDataUrl}
                  alt="Dynamix QR payment code"
                  className="size-48 object-contain"
                />
              ) : (
                <div className="flex size-48 flex-col items-center justify-center gap-2 text-muted">
                  <QrCode className="size-10 text-brand-700" aria-hidden="true" />
                  <span className="text-xs font-semibold">Dynamix QR</span>
                </div>
              )}
              <span className="mt-2 font-mono text-[11px] font-semibold text-muted">
                {activePendingPayment.reference}
              </span>
            </div>

            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="warning">{isNe ? "भुक्तानी पर्खाइमा" : "Awaiting Payment"}</Badge>
                <span className="text-sm font-bold text-ink">
                  {activePendingPayment.plan_name_snapshot}
                </span>
              </div>
              <p className="text-2xl font-extrabold text-brand-700">
                {formatCurrency(
                  Number(activePendingPayment.amount),
                  locale,
                  activePendingPayment.currency,
                )}
              </p>
              <ol className="list-inside list-decimal space-y-1 text-sm text-ink">
                <li>
                  {isNe
                    ? "आफ्नो मोबाइल बैंकिङ वा वालेट एप खोल्नुहोस् र माथिको Dynamix QR स्क्यान गर्नुहोस्।"
                    : "Open your mobile banking or wallet app and scan the Dynamix QR code."}
                </li>
                <li>
                  {isNe
                    ? "रकम र विवरण जाँच गरी भुक्तानी पूरा गर्नुहोस्।"
                    : "Verify the exact plan amount and confirm the payment."}
                </li>
                <li>
                  {isNe
                    ? "भुक्तानी गरेपछि तलको 'भुक्तानी स्थिति जाँच गर्नुहोस्' बटन थिच्नुहोस्। प्रमाणीकरण भएपछि मात्र सदस्यता सक्रिय हुन्छ।"
                    : "Tap 'Verify Payment Status' below. Your subscription activates automatically once verified by the backend."}
                </li>
              </ol>
              {activePendingPayment.expires_at && (
                <p className="text-xs text-muted">
                  {isNe ? "QR मान्य समय:" : "QR expires at:"}{" "}
                  {formatDateTime(activePendingPayment.expires_at, locale)}
                </p>
              )}
              <div className="flex flex-wrap gap-2 pt-1">
                <Button
                  type="button"
                  onClick={() => verify(activePendingPayment.id)}
                  loading={pendingId === `pay-${activePendingPayment.id}`}
                >
                  <RefreshCw className="size-4" aria-hidden="true" />
                  {isNe ? "भुक्तानी स्थिति जाँच गर्नुहोस्" : "Verify Payment Status"}
                </Button>
                {activePendingPayment.payment_url && (
                  <a
                    href={activePendingPayment.payment_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-line bg-surface px-4 text-sm font-semibold text-ink hover:bg-canvas"
                  >
                    <ExternalLink className="size-4" aria-hidden="true" />
                    {isNe ? "भुक्तानी पेज खोल्नुहोस्" : "Open Payment Link"}
                  </a>
                )}
              </div>
            </div>
          </div>
        </Card>
      )}

      {/* Current Subscription Status */}
      <Card className={current ? "border-brand-300 bg-brand-50/30" : ""}>
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <CreditCard className="size-4 text-brand-700" aria-hidden="true" />
              <h2 className="text-sm font-bold uppercase tracking-wide text-muted">
                {isNe ? "हालको सदस्यता स्थिति" : "Current Subscription"}
              </h2>
            </div>
            {daysLeft !== null && (
              <Badge tone="info">
                {isNe ? `${formatNumber(daysLeft, locale)} दिन बाँकी` : `${formatNumber(daysLeft, locale)} days remaining`}
              </Badge>
            )}
          </div>
          {current ? (
              <div className="space-y-2.5 text-sm">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="text-2xl font-extrabold text-ink">
                      {current.plan_name_snapshot}
                    </span>
                    <Badge tone="success">
                      <CheckCircle2 className="mr-1 inline size-3.5" aria-hidden="true" />
                      {isNe ? "सक्रिय" : "Active"}
                    </Badge>
                  </div>
                  <span className="text-base font-extrabold text-brand-700">
                    {formatCurrency(
                      Number(current.price_snapshot),
                      locale,
                      current.currency_snapshot,
                    )}
                    <span className="text-xs font-medium text-muted"> / {isNe ? "वर्ष" : "year"}</span>
                  </span>
                </div>
                {elapsedPct !== null && (
                  <div role="progressbar" aria-label={isNe ? "सदस्यता अवधि" : "Subscription term elapsed"} aria-valuenow={elapsedPct}
                    className="h-2 w-full overflow-hidden rounded-full bg-brand-100">
                    <div className="h-full rounded-full bg-brand-600 transition-all" style={{ width: `${elapsedPct}%` }} />
                  </div>
                )}
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
                  <span>
                    {isNe ? "सुरु मिति:" : "Started:"}{" "}
                    <strong className="text-ink">
                      {current.starts_at
                        ? formatBusinessDate(current.starts_at.slice(0, 10), locale)
                        : "—"}
                    </strong>
                  </span>
                  <span>
                    {isNe ? "मान्य अवधि:" : "Valid until:"}{" "}
                    <strong className="text-ink">
                      {current.expires_at
                        ? formatBusinessDate(current.expires_at.slice(0, 10), locale)
                        : "—"}
                    </strong>
                  </span>
                </div>
              </div>
          ) : (
            <p className="text-sm text-muted">
              {isNe
                ? "हाल कुनै सक्रिय वार्षिक सदस्यता छैन। सबै फार्म अभिलेख र मोड्युलहरू पूर्ण रूपमा खुला छन्।"
                : "No active annual subscription yet. All farm management modules remain open without restriction."}
            </p>
          )}
          {entitlementState && (
            <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              <p className="rounded-control border border-line px-3 py-2 text-xs">
                {isNe ? "फार्म प्रयोग" : "Farm usage"}: {entitlementState.usage.farms_used}
                {entitlementState.usage.farms_limit != null ? ` / ${entitlementState.usage.farms_limit}` : ""}
              </p>
              <p className="rounded-control border border-line px-3 py-2 text-xs">
                {isNe ? "एआई प्रयोग" : "AI usage"}: {entitlementState.usage.ai_requests_used}
                {entitlementState.usage.ai_requests_limit != null ? ` / ${entitlementState.usage.ai_requests_limit}` : ` · ${isNe ? "असीमित" : "unlimited"}`}
              </p>
              <p className="rounded-control border border-line px-3 py-2 text-xs">
                {isNe ? "आवाज प्रयोग" : "Voice usage"}: {entitlementState.usage.voice_minutes_used}
                {entitlementState.usage.voice_minutes_limit != null ? ` / ${entitlementState.usage.voice_minutes_limit}` : ` · ${isNe ? "असीमित" : "unlimited"}`}
              </p>
              <p className="rounded-control border border-line px-3 py-2 text-xs">
                {isNe ? "परामर्श" : "Consultations"}: {entitlementState.usage.consultations_used}
                {entitlementState.usage.consultations_limit != null ? ` / ${entitlementState.usage.consultations_limit}` : ` · ${isNe ? "असीमित" : "unlimited"}`}
              </p>
            </div>
          )}
        </div>
      </Card>

      {/* Dynamic Yearly Plans */}
      <section className="space-y-3">
        <h2 className="text-base font-bold text-ink">
          {isNe ? "वार्षिक सदस्यता योजनाहरू" : "Available Annual Plans"}
        </h2>
        {plans.length === 0 ? (
          <Alert tone="info">
            {isNe
              ? `तपाईंको देश (${countryCode}) को लागि हाल सदस्यता शुल्क निर्धारण गरिएको छैन। कृपया व्यवस्थापकसँग सम्पर्क गर्नुहोस्।`
              : `Annual subscription pricing for your country (${countryCode}) has not been configured yet.`}
          </Alert>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {plans.map((plan, index) => {
              const isCurrentPlan = current?.subscription_plan_id === plan.id;
              const planTitle = isNe && plan.name_ne ? plan.name_ne : plan.name;
              const desc =
                (isNe ? plan.description_ne : plan.description_en) ||
                plan.description_en ||
                plan.description_ne;
              return (
                <Card
                  key={plan.id}
                  className={`flex flex-col justify-between ${
                    isCurrentPlan ? "border-brand-500 ring-1 ring-brand-500/30" : plans.length > 2 && index === 1 ? "border-brand-300" : ""
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-lg font-extrabold text-ink">{planTitle}</h3>
                      {isCurrentPlan ? (
                        <Badge tone="success">{isNe ? "हालको योजना" : "Current plan"}</Badge>
                      ) : plans.length > 2 && index === 1 ? (
                        <Badge tone="info">{isNe ? "लोकप्रिय" : "Popular"}</Badge>
                      ) : null}
                    </div>
                    <p className="text-2xl font-extrabold text-brand-700">
                      {formatCurrency(Number(plan.price), locale, plan.currency)}
                      <span className="text-xs font-medium text-muted">
                        {" "}
                        / {isNe ? "वर्ष" : "year"}
                      </span>
                    </p>
                    {desc && <p className="whitespace-pre-line break-words text-sm text-muted">{desc}</p>}
                    <ul className="space-y-1">
                      {entitlementBenefitLines(plan.entitlements, isNe).map((line) => (
                        <li key={line} className="flex items-start gap-2 text-sm text-ink">
                          <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-brand-600" aria-hidden="true" />
                          {line}
                        </li>
                      ))}
                    </ul>
                    <p className="text-xs text-muted">
                      {isNe
                        ? `मान्यता अवधि: ${formatNumber(plan.duration_days, locale)} दिन`
                        : `Validity: ${formatNumber(plan.duration_days, locale)} days`}
                    </p>
                  </div>

                  <div className="mt-5 grid gap-2">
                    {(() => {
                      const currentPrice = current ? Number(current.price_snapshot) : 0;
                      const planPrice = Number(plan.price);
                      const isDowngrade = Boolean(current && !isCurrentPlan && planPrice < currentPrice);
                      const isUpgrade = Boolean(current && !isCurrentPlan && planPrice > currentPrice);
                      const expiryLabel = current?.expires_at
                        ? formatBusinessDate(current.expires_at.slice(0, 10), locale)
                        : null;

                      if (isCurrentPlan) {
                        return (
                          <div className="rounded-xl border border-brand-200 bg-brand-50 px-3 py-2.5 text-center text-xs font-semibold text-brand-800">
                            {expiryLabel
                              ? (isNe ? `${expiryLabel} सम्म सक्रिय` : `Active until ${expiryLabel}`)
                              : (isNe ? "हालको सक्रिय योजना" : "Currently active")}
                          </div>
                        );
                      }

                      if (isDowngrade) {
                        return (
                          <Button type="button" variant="secondary" disabled className="w-full">
                            {expiryLabel
                              ? (isNe ? `${expiryLabel} पछि उपलब्ध` : `Available after ${expiryLabel}`)
                              : (isNe ? "हालको योजना पछि उपलब्ध" : "Available after current plan")}
                          </Button>
                        );
                      }

                      if (paymentMethods.length === 0) {
                        return (
                          <p className="text-sm text-muted">
                            {isNe ? "हाल कुनै भुक्तानी विधि उपलब्ध छैन।" : "No payment methods are currently available in your country."}
                          </p>
                        );
                      }

                      return paymentMethods.map((method) => (
                        <Button
                          key={method}
                          type="button"
                          variant={method === "cash" && paymentMethods.length > 1 ? "secondary" : "primary"}
                          onClick={() => pay(plan.id, method)}
                          disabled={pendingId !== null}
                          loading={pendingId === method + "-" + plan.id}
                        >
                          {method === "dynamix_qr" && <QrCode className="size-4" aria-hidden="true" />}
                          {method === "cash"
                            ? isUpgrade
                              ? (isNe ? "नगदबाट अपग्रेड गर्नुहोस्" : "Upgrade via Cash")
                              : (isNe ? "नगद भुक्तानी अनुरोध" : "Request cash payment")
                            : isUpgrade
                              ? (isNe ? "Dynamix QR बाट अपग्रेड" : "Upgrade via Dynamix QR")
                              : (isNe ? "Dynamix QR बाट भुक्तानी गर्नुहोस्" : "Pay via Dynamix QR")}
                        </Button>
                      ));
                    })()}
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      {/* Payment History (Mobile Cards + Desktop Table) */}
      <Card padded={false} className="overflow-hidden">
        <div className="border-b border-line px-4 py-3">
          <h2 className="text-base font-bold text-ink">
            {isNe ? "भुक्तानी र रसिद इतिहास" : "Payment & Receipt History"}
          </h2>
        </div>
        {payments.length === 0 ? (
          <div className="p-5">
            <EmptyState
              compact
              title={isNe ? "अहिलेसम्म कुनै भुक्तानी अभिलेख छैन।" : "No payment transactions yet."}
            />
          </div>
        ) : (
          <>
            <div className="divide-y divide-line md:hidden">
              {payments.map((payment) => {
                const badge = paymentBadge(payment.status, isNe);
                return (
                  <div key={payment.id} className="space-y-2 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-bold text-ink">{payment.plan_name_snapshot}</p>
                        <p className="font-mono text-xs text-muted">{payment.reference}</p>
                        <p className="text-xs text-muted">{gatewayLabel(payment.gateway, isNe)}</p>
                        {payment.gateway_transaction_id && <p className="text-xs text-muted">{payment.gateway_transaction_id}</p>}
                        {farmerFailureReason(payment.failure_reason, isNe) && (
                          <p className="text-xs text-muted">{farmerFailureReason(payment.failure_reason, isNe)}</p>
                        )}
                      </div>
                      <Badge tone={badge.tone}>{badge.label}</Badge>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-extrabold text-ink">
                        {formatCurrency(Number(payment.amount), locale, payment.currency)}
                      </span>
                      <div className="flex gap-2">
                        {payment.gateway === "dynamix_qr" && ["pending", "expired"].includes(payment.status) && (
                          <Button
                            type="button"
                            size="sm"
                            variant="secondary"
                            onClick={() => verify(payment.id)}
                            loading={pendingId === `pay-${payment.id}`}
                          >
                            {isNe ? "स्थिति जाँच" : "Verify"}
                          </Button>
                        )}
                        {["success", "verified"].includes(payment.status) && (
                          <a
                            href={`/api/pdf/receipt/${payment.id}?language=${isNe ? "ne" : "en"}`}
                            className="inline-flex h-8 items-center gap-1 rounded-control border border-line px-2.5 text-xs font-semibold text-brand-700 hover:bg-brand-50"
                          >
                            <Download className="size-3.5" aria-hidden="true" />
                            {isNe ? "रसिद PDF" : "Receipt PDF"}
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-line bg-canvas text-left text-xs font-semibold uppercase text-muted">
                    <th className="px-4 py-2.5">{isNe ? "रसिद सन्दर्भ" : "Reference"}</th>
                    <th className="px-4 py-2.5">{isNe ? "योजना" : "Plan"}</th>
                    <th className="px-4 py-2.5">{isNe ? "रकम" : "Amount"}</th>
                    <th className="px-4 py-2.5">{isNe ? "स्थिति" : "Status"}</th>
                    <th className="px-4 py-2.5">{isNe ? "कार्य" : "Action"}</th>
                  </tr>
                </thead>
                <tbody>
                  {payments.map((payment) => {
                    const badge = paymentBadge(payment.status, isNe);
                    return (
                      <tr key={payment.id} className="border-b border-line/60">
                        <td className="px-4 py-2.5 text-xs">
                          <p className="font-mono">{payment.reference}</p>
                          <p className="text-muted">{gatewayLabel(payment.gateway, isNe)}</p>
                          {payment.gateway_transaction_id && <p className="text-muted">{payment.gateway_transaction_id}</p>}
                        </td>
                        <td className="px-4 py-2.5 font-medium text-ink">
                          {payment.plan_name_snapshot}
                        </td>
                        <td className="px-4 py-2.5 font-semibold text-ink">
                          {formatCurrency(Number(payment.amount), locale, payment.currency)}
                        </td>
                        <td className="px-4 py-2.5">
                          <Badge tone={badge.tone}>{badge.label}</Badge>
                          {farmerFailureReason(payment.failure_reason, isNe) && (
                            <p className="mt-1 text-xs text-muted">{farmerFailureReason(payment.failure_reason, isNe)}</p>
                          )}
                        </td>
                        <td className="px-4 py-2.5">
                          <div className="flex flex-wrap gap-1.5">
                            {payment.gateway === "dynamix_qr" && ["pending", "expired"].includes(payment.status) && (
                              <Button
                                type="button"
                                size="sm"
                                variant="secondary"
                                onClick={() => verify(payment.id)}
                                loading={pendingId === `pay-${payment.id}`}
                              >
                                {isNe ? "स्थिति जाँच" : "Verify"}
                              </Button>
                            )}
                            {["success", "verified"].includes(payment.status) && (
                              <a
                                href={`/api/pdf/receipt/${payment.id}?language=${isNe ? "ne" : "en"}`}
                                className="inline-flex h-8 items-center gap-1 rounded-control border border-line px-2.5 text-xs font-semibold text-brand-700 hover:bg-brand-50"
                              >
                                <Download className="size-3.5" aria-hidden="true" />
                                {isNe ? "रसिद PDF" : "Receipt PDF"}
                              </a>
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

      {/* Subscription History */}
      <Card padded={false} className="overflow-hidden">
        <div className="border-b border-line px-4 py-3">
          <h2 className="text-base font-bold text-ink">
            {isNe ? "सदस्यता इतिहास" : "Subscription History"}
          </h2>
        </div>
        {subscriptions.length === 0 ? (
          <div className="p-5">
            <EmptyState
              compact
              title={isNe ? "अहिलेसम्म सदस्यता अभिलेख छैन।" : "No subscription records yet."}
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-line bg-canvas text-left text-xs font-semibold uppercase text-muted">
                  <th className="px-4 py-2.5">{isNe ? "योजना" : "Plan"}</th>
                  <th className="px-4 py-2.5">{isNe ? "सुरु मिति" : "Start Date"}</th>
                  <th className="px-4 py-2.5">{isNe ? "समाप्ति मिति" : "Expiry Date"}</th>
                  <th className="px-4 py-2.5">{isNe ? "स्थिति" : "Status"}</th>
                </tr>
              </thead>
              <tbody>
                {subscriptions.map((sub) => {
                  const badge = subscriptionBadge(sub.status, isNe);
                  return (
                    <tr key={sub.id} className="border-b border-line/60">
                      <td className="px-4 py-2.5 font-semibold text-ink">
                        {sub.plan_name_snapshot}
                      </td>
                      <td className="px-4 py-2.5">
                        {sub.starts_at
                          ? formatBusinessDate(sub.starts_at.slice(0, 10), locale)
                          : "—"}
                      </td>
                      <td className="px-4 py-2.5">
                        {sub.expires_at
                          ? formatBusinessDate(sub.expires_at.slice(0, 10), locale)
                          : "—"}
                      </td>
                      <td className="px-4 py-2.5">
                        <Badge tone={badge.tone}>{badge.label}</Badge>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
