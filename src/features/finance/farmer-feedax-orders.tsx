"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { useMemo, useState } from "react";

import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/ui/page-header";
import { Select } from "@/components/ui/select";
import type { AdminFeedProduct } from "@/features/admin/feed/types";
import type { PickerFarmOption } from "@/features/admin/picker-data";
import { useTranslation } from "@/hooks/use-translation";
import { formatBusinessDate } from "@/lib/i18n/format";

import {
  orderDisplayStatus,
  orderStatusTone,
  paymentMethodLabel,
  productLabel,
  type FeedaxOrderOptions,
  type FeedaxOrderRow,
} from "./feedax-order-types";
import { financeRequest } from "./finance-api";
import { formatMoney, paymentLabel, paymentTone } from "./finance-types";

interface CartLine {
  product: AdminFeedProduct;
  quantity: string;
}

export function FarmerFeedaxOrders({
  farms,
  products,
  initialFarmCode,
  initialOrderOpen = false,
}: {
  farms: PickerFarmOption[];
  products: AdminFeedProduct[];
  initialFarmCode?: string;
  initialOrderOpen?: boolean;
}) {
  const { locale } = useTranslation();
  const isNe = locale === "ne";
  const queryClient = useQueryClient();
  const [farmCode, setFarmCode] = useState(initialFarmCode || farms[0]?.farm_code || "");
  const [orderOpen, setOrderOpen] = useState(initialOrderOpen);
  const [cart, setCart] = useState<CartLine[]>([]);
  const [notes, setNotes] = useState("");
  const [paymentOverride, setPaymentOverride] = useState<"cash" | "dynamix_qr" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [payingId, setPayingId] = useState<number | null>(null);

  const feedaxProducts = useMemo(
    () => products.filter((product) => product.is_feedax_product && product.is_active),
    [products],
  );

  const optionsQuery = useQuery({
    queryKey: ["farmer-feedax-order-options", farmCode],
    enabled: Boolean(farmCode),
    queryFn: async () => {
      const res = await financeRequest<FeedaxOrderOptions>(
        `/farms/${encodeURIComponent(farmCode)}/feedax-order-options`,
      );
      if (!res.success || !res.data) throw new Error(res.message);
      return res.data;
    },
  });

  const query = useQuery({
    queryKey: ["farmer-feedax-orders", farmCode],
    enabled: Boolean(farmCode),
    queryFn: async () => {
      const res = await financeRequest<FeedaxOrderRow[]>(
        `/farms/${encodeURIComponent(farmCode)}/feedax-orders`,
      );
      if (!res.success || !res.data) throw new Error(res.message);
      return res.data;
    },
  });

  const paymentMethod = paymentOverride ?? optionsQuery.data?.default_payment_method ?? "";

  function toggleProduct(product: AdminFeedProduct) {
    setCart((current) =>
      current.some((line) => line.product.id === product.id)
        ? current.filter((line) => line.product.id !== product.id)
        : [...current, { product, quantity: "1" }],
    );
  }

  async function submitOrder() {
    setError(null);
    if (!farmCode) {
      setError(isNe ? "फार्म छान्नुहोस्।" : "Select a farm.");
      return;
    }
    if (cart.length === 0) {
      setError(isNe ? "कम्तीमा एउटा फिड्याक्स उत्पादन छान्नुहोस्।" : "Select at least one FEEDAX product.");
      return;
    }
    setSaving(true);
    const res = await financeRequest(`/farms/${encodeURIComponent(farmCode)}/feedax-orders`, "POST", {
      order_key: crypto.randomUUID(),
      notes: notes || undefined,
      payment_method: paymentMethod || undefined,
      items: cart.map((line) => ({
        feed_product_id: line.product.id,
        quantity: Number(line.quantity),
        measurement_unit_id: line.product.standard_unit?.id,
      })),
    });
    setSaving(false);
    if (!res.success) {
      setError(res.message);
      return;
    }
    setOrderOpen(false);
    setCart([]);
    setNotes("");
    await queryClient.invalidateQueries({ queryKey: ["farmer-feedax-orders", farmCode] });
  }

  async function recordPayment(order: FeedaxOrderRow) {
    setError(null);
    const res = await financeRequest(
      `/farms/${encodeURIComponent(order.farm?.farm_code || farmCode)}/feedax-orders/${order.id}/payment`,
      "POST",
      {},
    );
    if (!res.success) {
      setError(res.message);
      return;
    }
    setPayingId(null);
    await queryClient.invalidateQueries({ queryKey: ["farmer-feedax-orders", farmCode] });
  }

  async function cancelOrder(order: FeedaxOrderRow) {
    setError(null);
    const res = await financeRequest(
      `/farms/${encodeURIComponent(order.farm?.farm_code || farmCode)}/feedax-orders/${order.id}/cancel`,
      "POST",
      {},
    );
    if (!res.success) {
      setError(res.message);
      return;
    }
    await queryClient.invalidateQueries({ queryKey: ["farmer-feedax-orders", farmCode] });
  }

  const methods = optionsQuery.data?.payment_methods ?? [];

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={isNe ? "दाना व्यवस्थापन" : "Feed management"}
        title={isNe ? "फिड्याक्स अर्डर" : "FEEDAX orders"}
        description={
          isNe
            ? "एक वा धेरै उत्पादन छानेर अर्डर गर्नुहोस्। मूल्य प्रशासकले राख्छन्। तपाईं जति पटक चाहियो अर्डर गर्न सक्नुहुन्छ।"
            : "Select one or more products and place an order. FEEDAX enters the rates. You can place as many orders as you need."
        }
        actions={
          <Button onClick={() => setOrderOpen(true)}>
            <Plus className="size-4" />
            {isNe ? "नयाँ अर्डर" : "New order"}
          </Button>
        }
      />

      {error && <Alert tone="danger">{error}</Alert>}

      <Card className="p-4">
        <FormField label={isNe ? "फार्म" : "Farm"}>
          <Select
            value={farmCode}
            onChange={(event) => {
              setFarmCode(event.target.value);
              setPaymentOverride(null);
            }}
          >
            {farms.map((farm) => (
              <option key={farm.farm_code} value={farm.farm_code}>
                {farm.farm_name}
              </option>
            ))}
          </Select>
        </FormField>
      </Card>

      {query.isLoading ? (
        <Card className="p-6 text-center text-sm text-muted">{isNe ? "लोड हुँदैछ..." : "Loading..."}</Card>
      ) : (query.data?.length ?? 0) === 0 ? (
        <Card className="p-8 text-center text-sm text-muted">
          {isNe ? "अहिले कुनै फिड्याक्स अर्डर छैन।" : "No FEEDAX orders yet."}
        </Card>
      ) : (
        <div className="grid gap-3">
          {query.data!.map((order) => (
            <Card key={order.id} className="space-y-3 p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-semibold text-ink">{order.order_code}</p>
                  <p className="text-xs text-muted">
                    {order.ordered_at ? formatBusinessDate(order.ordered_at.slice(0, 10), locale) : "—"}
                    {" · "}
                    {paymentMethodLabel(order.payment_method, isNe)}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Badge tone={orderStatusTone(order.status)}>{orderDisplayStatus(order, isNe)}</Badge>
                  <Badge tone={paymentTone(order.payment_status)}>{paymentLabel(order.payment_status, isNe)}</Badge>
                </div>
              </div>
              <div className="divide-y divide-line text-sm">
                {order.items.map((item) => (
                  <div key={item.id} className="flex items-center justify-between gap-3 py-2">
                    <span>
                      {item.product_name} · {item.quantity} {item.unit_symbol}
                    </span>
                    <span className="font-medium">
                      {order.rates_pending
                        ? isNe
                          ? "दर पर्खँदै"
                          : "Rate pending"
                        : formatMoney(item.line_total_minor, order.currency, isNe)}
                    </span>
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm font-semibold">
                  {order.rates_pending
                    ? isNe
                      ? "जम्मा रकम प्रशासकको दरपछि देखिन्छ"
                      : "Total appears after FEEDAX enters rates"
                    : `${formatMoney(order.subtotal_minor, order.currency, isNe)} · ${isNe ? "बाँकी" : "Due"} ${formatMoney(order.outstanding_minor, order.currency, isNe)}`}
                </p>
                <div className="flex gap-2">
                  {!order.rates_pending && order.status !== "cancelled" && order.payment_status !== "paid" && (
                    <Button
                      variant="secondary"
                      onClick={() => setPayingId(order.id)}
                    >
                      {isNe ? "भुक्तानी गर्नुहोस्" : "Pay"}
                    </Button>
                  )}
                  {order.status !== "delivered" && order.status !== "cancelled" && (
                    <Button variant="ghost" onClick={() => void cancelOrder(order)}>
                      {isNe ? "रद्द" : "Cancel"}
                    </Button>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Dialog
        open={orderOpen}
        onClose={() => setOrderOpen(false)}
        title={isNe ? "फिड्याक्स उत्पादन अर्डर" : "Order FEEDAX products"}
        size="lg"
      >
        <div className="space-y-4">
          <p className="text-sm text-muted">
            {isNe
              ? "उत्पादन र परिमाण छान्नुहोस्। मूल्य यहाँ राखिँदैन।"
              : "Choose products and quantities. Prices are entered by FEEDAX after the order is placed."}
          </p>
          <div className="max-h-72 space-y-2 overflow-y-auto rounded-2xl border border-line p-3">
            {feedaxProducts.map((product) => {
              const selected = cart.find((line) => line.product.id === product.id);
              return (
                <label key={product.id} className="flex items-center justify-between gap-3 rounded-xl px-2 py-2 hover:bg-canvas">
                  <span className="flex items-center gap-2 text-sm font-medium">
                    <input
                      type="checkbox"
                      checked={Boolean(selected)}
                      onChange={() => toggleProduct(product)}
                      className="size-4 accent-brand-700"
                    />
                    {productLabel(product, isNe)}
                  </span>
                  {selected && (
                    <Input
                      className="w-24"
                      value={selected.quantity}
                      onChange={(event) =>
                        setCart((current) =>
                          current.map((line) =>
                            line.product.id === product.id ? { ...line, quantity: event.target.value } : line,
                          ),
                        )
                      }
                    />
                  )}
                </label>
              );
            })}
          </div>

          <div className="space-y-2">
            <p className="text-sm font-medium">{isNe ? "भुक्तानी विधि" : "Payment method"}</p>
            {methods.length === 0 ? (
              <Alert tone="info">
                {isNe
                  ? "अहिले कुनै भुक्तानी विधि सक्रिय छैन। अर्डर बाँकी रहनेछ र पछि रेकर्ड गर्न सकिन्छ।"
                  : "No payment method is enabled yet. The order stays unpaid and can be recorded later."}
              </Alert>
            ) : (
              <div className="grid gap-2">
                {methods.map((method) => (
                  <label key={method} className="flex items-center gap-2 rounded-xl border border-line px-3 py-2 text-sm">
                    <input
                      type="radio"
                      name="payment-method"
                      checked={paymentMethod === method}
                      onChange={() => setPaymentOverride(method)}
                      className="accent-brand-700"
                    />
                    {paymentMethodLabel(method, isNe)}
                  </label>
                ))}
              </div>
            )}
            {paymentMethod === "dynamix_qr" && (
              <p className="text-xs text-muted">
                {isNe
                  ? "QR भुक्तानी सक्रिय छ। अर्डर पछि भुक्तानी स्थिति रेकर्ड हुन्छ, सफल भुक्तानी आफैं मानिँदैन।"
                  : "QR payment is enabled. The order stays unpaid until payment is recorded; success is not assumed."}
              </p>
            )}
            {paymentMethod === "cash" && (
              <p className="text-xs text-muted">
                {isNe ? "डेलिभरीमा नगद छानिएको छ।" : "Cash on delivery is selected."}
              </p>
            )}
          </div>

          <FormField label={isNe ? "नोट" : "Notes"}>
            <Input value={notes} onChange={(event) => setNotes(event.target.value)} />
          </FormField>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setOrderOpen(false)}>
              {isNe ? "बन्द" : "Close"}
            </Button>
            <Button disabled={saving} onClick={() => void submitOrder()}>
              {saving ? (isNe ? "पठाउँदै..." : "Placing...") : isNe ? "अर्डर पठाउनुहोस्" : "Place order"}
            </Button>
          </div>
        </div>
      </Dialog>

      <Dialog
        open={payingId !== null}
        onClose={() => setPayingId(null)}
        title={isNe ? "अर्डर भुक्तानी" : "Pay order"}
      >
        <div className="space-y-4">
          {(() => {
            const order = query.data?.find((row) => row.id === payingId);
            if (!order) return null;
            return (
              <p className="text-sm text-ink">
                {isNe ? "तिर्नुपर्ने रकम" : "Amount due"}:{" "}
                <strong>{formatMoney(order.outstanding_minor, order.currency, isNe)}</strong>
              </p>
            );
          })()}
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setPayingId(null)}>
              {isNe ? "बन्द" : "Close"}
            </Button>
            <Button
              onClick={() => {
                const order = query.data?.find((row) => row.id === payingId);
                if (order) void recordPayment(order);
              }}
            >
              {isNe ? "भुक्तानी गर्नुहोस्" : "Pay"}
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
