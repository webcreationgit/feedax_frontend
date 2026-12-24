"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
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
import { useTranslation } from "@/hooks/use-translation";
import { readAdminCountryCookie } from "@/lib/admin-country-client";
import { formatBusinessDate } from "@/lib/i18n/format";

import {
  orderDisplayStatus,
  orderStatusTone,
  paymentMethodLabel,
  type FeedaxOrderRow,
} from "./feedax-order-types";
import { financeRequest } from "./finance-api";
import { formatMoney, paymentLabel, paymentTone } from "./finance-types";

export function AdminFeedaxOrdersView() {
  const { locale } = useTranslation();
  const isNe = locale === "ne";
  const queryClient = useQueryClient();
  const [status, setStatus] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [paying, setPaying] = useState<FeedaxOrderRow | null>(null);
  const [payAmount, setPayAmount] = useState("");
  const [rating, setRating] = useState<FeedaxOrderRow | null>(null);
  const [rates, setRates] = useState<Record<number, string>>({});

  const query = useQuery({
    queryKey: ["admin-feedax-orders", readAdminCountryCookie(), status],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (status) params.set("status", status);
      const res = await financeRequest<FeedaxOrderRow[]>(
        `/admin/feed/orders${params.toString() ? `?${params}` : ""}`,
      );
      if (!res.success || !res.data) throw new Error(res.message);
      return res.data;
    },
  });

  async function run(path: string, body?: Record<string, unknown>) {
    setError(null);
    const res = await financeRequest(path, "POST", body ?? {});
    if (!res.success) {
      setError(res.message);
      return false;
    }
    await queryClient.invalidateQueries({ queryKey: ["admin-feedax-orders"] });
    return true;
  }

  function openRates(order: FeedaxOrderRow) {
    const next: Record<number, string> = {};
    for (const item of order.items) {
      next[item.id] =
        item.unit_price_minor > 0
          ? (item.unit_price_minor / 100).toFixed(2)
          : item.suggested_unit_price || "";
    }
    setRates(next);
    setRating(order);
  }

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={isNe ? "दाना व्यवस्थापन" : "Feed Management"}
        title={isNe ? "फिड्याक्स अर्डर" : "FEEDAX Orders"}
        description={
          isNe
            ? "किसानले उत्पादन र परिमाण पठाउँछन्। प्रशासकले प्रत्येक उत्पादनको दर राखेपछि पुष्टि र डेलिभरी हुन्छ।"
            : "Farmers send products and quantities. Enter a rate for each product before confirming and delivering."
        }
      />
      {error && <Alert tone="danger">{error}</Alert>}
      <Card className="p-4">
        <FormField label={isNe ? "स्थिति" : "Status"}>
          <Select value={status} onChange={(event) => setStatus(event.target.value)}>
            <option value="">{isNe ? "सबै" : "All"}</option>
            <option value="pending">{isNe ? "पेन्डिङ" : "Pending"}</option>
            <option value="confirmed">{isNe ? "पुष्टि" : "Confirmed"}</option>
            <option value="delivered">{isNe ? "डेलिभर" : "Delivered"}</option>
            <option value="cancelled">{isNe ? "रद्द" : "Cancelled"}</option>
          </Select>
        </FormField>
      </Card>

      {query.isLoading ? (
        <Card className="p-6 text-center text-sm text-muted">{isNe ? "लोड हुँदैछ..." : "Loading..."}</Card>
      ) : (query.data?.length ?? 0) === 0 ? (
        <Card className="p-8 text-center text-sm text-muted">{isNe ? "कुनै अर्डर छैन।" : "No FEEDAX orders yet."}</Card>
      ) : (
        <div className="grid gap-3">
          {query.data!.map((order) => (
            <Card key={order.id} className="space-y-3 p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-semibold">{order.order_code}</p>
                  <p className="text-xs text-muted">
                    {order.farmer?.full_name} · {order.farm?.farm_name}
                    {order.ordered_at ? ` · ${formatBusinessDate(order.ordered_at.slice(0, 10), locale)}` : ""}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Badge tone={orderStatusTone(order.status)}>{orderDisplayStatus(order, isNe)}</Badge>
                  <Badge tone={paymentTone(order.payment_status)}>{paymentLabel(order.payment_status, isNe)}</Badge>
                  <Badge tone="neutral">{paymentMethodLabel(order.payment_method, isNe)}</Badge>
                </div>
              </div>
              <div className="divide-y divide-line text-sm">
                {order.items.map((item) => (
                  <div key={item.id} className="flex justify-between gap-3 py-2">
                    <span>
                      {item.product_name} · {item.quantity} {item.unit_symbol}
                    </span>
                    <span>
                      {item.unit_price_minor > 0
                        ? formatMoney(item.line_total_minor, order.currency, isNe)
                        : isNe
                          ? "दर बाँकी"
                          : "Rate needed"}
                    </span>
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="font-semibold">
                  {order.rates_pending
                    ? isNe
                      ? "जम्मा: दर पर्खँदै"
                      : "Total: awaiting rates"
                    : formatMoney(order.subtotal_minor, order.currency, isNe)}
                </p>
                <div className="flex flex-wrap gap-2">
                  {order.status !== "delivered" && order.status !== "cancelled" && (
                    <Button variant="secondary" onClick={() => openRates(order)}>
                      {isNe ? "दर राख्नुहोस्" : "Enter rates"}
                    </Button>
                  )}
                  {order.status === "pending" && !order.rates_pending && (
                    <Button variant="secondary" onClick={() => void run(`/admin/feed/orders/${order.id}/confirm`)}>
                      {isNe ? "पुष्टि" : "Confirm"}
                    </Button>
                  )}
                  {(order.status === "pending" || order.status === "confirmed") && !order.rates_pending && (
                    <Button onClick={() => void run(`/admin/feed/orders/${order.id}/deliver`)}>
                      {isNe ? "डेलिभर" : "Deliver"}
                    </Button>
                  )}
                  {!order.rates_pending && order.status !== "cancelled" && order.payment_status !== "paid" && (
                    <Button
                      variant="secondary"
                      onClick={() => {
                        setPaying(order);
                        setPayAmount((order.paid_amount_minor / 100).toFixed(2));
                      }}
                    >
                      {isNe ? "भुक्तानी" : "Payment"}
                    </Button>
                  )}
                  {order.status !== "delivered" && order.status !== "cancelled" && (
                    <Button variant="ghost" onClick={() => void run(`/admin/feed/orders/${order.id}/cancel`)}>
                      {isNe ? "रद्द" : "Cancel"}
                    </Button>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={rating !== null} onClose={() => setRating(null)} title={isNe ? "उत्पादन दर" : "Product rates"} size="lg">
        <div className="space-y-4">
          {rating?.items.map((item) => (
            <FormField key={item.id} label={`${item.product_name} (${item.quantity} ${item.unit_symbol ?? ""})`}>
              <Input
                value={rates[item.id] ?? ""}
                onChange={(event) => setRates((current) => ({ ...current, [item.id]: event.target.value }))}
              />
            </FormField>
          ))}
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setRating(null)}>
              {isNe ? "बन्द" : "Close"}
            </Button>
            <Button
              onClick={() => {
                if (!rating) return;
                void run(`/admin/feed/orders/${rating.id}/rates`, {
                  items: rating.items.map((item) => ({ id: item.id, unit_price: rates[item.id] })),
                }).then((ok) => {
                  if (ok) setRating(null);
                });
              }}
            >
              {isNe ? "दर सुरक्षित गर्नुहोस्" : "Save rates"}
            </Button>
          </div>
        </div>
      </Dialog>

      <Dialog open={paying !== null} onClose={() => setPaying(null)} title={isNe ? "भुक्तानी स्थिति" : "Payment status"}>
        <div className="space-y-4">
          <FormField label={isNe ? "तिरेको जम्मा रकम" : "Total amount paid"}>
            <Input value={payAmount} onChange={(event) => setPayAmount(event.target.value)} />
          </FormField>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setPaying(null)}>
              {isNe ? "बन्द" : "Close"}
            </Button>
            <Button
              onClick={() => {
                if (!paying) return;
                void run(`/admin/feed/orders/${paying.id}/payment`, { paid_amount: payAmount }).then((ok) => {
                  if (ok) setPaying(null);
                });
              }}
            >
              {isNe ? "सुरक्षित गर्नुहोस्" : "Save"}
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
