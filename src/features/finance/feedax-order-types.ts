import type { AdminFeedProduct } from "@/features/admin/feed/types";

export interface FeedaxOrderItem {
  id: number;
  feed_product_id: number;
  product_type: string;
  product_name: string;
  quantity: number;
  measurement_unit_id: number;
  unit_symbol: string | null;
  unit_price_minor: number;
  line_total_minor: number;
  suggested_unit_price?: string | null;
  suggested_price_basis?: string | null;
}

export interface FeedaxOrderRow {
  id: number;
  order_code: string;
  order_key: string;
  status: "pending" | "confirmed" | "delivered" | "cancelled";
  payment_status: "paid" | "partial" | "unpaid";
  payment_method: "cash" | "dynamix_qr" | null;
  rates_pending: boolean;
  country_code: string;
  currency: string;
  subtotal_minor: number;
  paid_amount_minor: number;
  outstanding_minor: number;
  purchase_reference: string | null;
  notes: string | null;
  ordered_at: string | null;
  confirmed_at: string | null;
  delivered_at: string | null;
  cancelled_at: string | null;
  cancellation_reason: string | null;
  farm: { farm_code: string; farm_name: string } | null;
  farmer: { farmer_code: string; full_name: string } | null;
  items: FeedaxOrderItem[];
}

export interface FeedaxOrderOptions {
  country_code: string;
  currency: string;
  payment_methods: Array<"cash" | "dynamix_qr">;
  default_payment_method: "cash" | "dynamix_qr" | null;
}

export function orderStatusLabel(status: string, isNe: boolean): string {
  const map: Record<string, [string, string]> = {
    pending: ["दर पर्खँदै", "Awaiting rates"],
    confirmed: ["पुष्टि भयो", "Confirmed"],
    delivered: ["डेलिभर भयो", "Delivered"],
    cancelled: ["रद्द", "Cancelled"],
  };
  const pair = map[status];
  return pair ? (isNe ? pair[0] : pair[1]) : status;
}

export function orderDisplayStatus(order: FeedaxOrderRow, isNe: boolean): string {
  if (order.status === "pending" && !order.rates_pending) {
    return isNe ? "दर आइसक्यो" : "Rates entered";
  }
  return orderStatusLabel(order.status, isNe);
}

export function orderStatusTone(status: string): "success" | "warning" | "danger" | "neutral" {
  if (status === "delivered") return "success";
  if (status === "confirmed" || status === "pending") return "warning";
  if (status === "cancelled") return "neutral";
  return "danger";
}

export function paymentMethodLabel(method: string | null, isNe: boolean): string {
  if (method === "cash") return isNe ? "डेलिभरीमा नगद" : "Cash on delivery";
  if (method === "dynamix_qr") return "Dynamix QR";
  return isNe ? "पछि रेकर्ड हुनेछ" : "Recorded later";
}

export function catalogUnitPrice(
  product: AdminFeedProduct,
  countryCode: string,
): { amount: number; basis: string } | null {
  const price = product.reference_prices?.[countryCode] ?? null;
  if (!price || price.amount === undefined || price.amount === "") return null;
  const amount = Number(price.amount);
  if (!Number.isFinite(amount) || amount < 0) return null;
  return { amount, basis: price.basis ?? "per_unit" };
}

export function productLabel(product: AdminFeedProduct, isNe: boolean): string {
  return isNe && product.product_name_ne ? product.product_name_ne : product.product_name;
}
