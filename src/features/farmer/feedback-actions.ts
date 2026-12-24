"use server";

import { revalidatePath } from "next/cache";

import type { AdminActionResult } from "@/features/admin/types";
import { callLaravel, LaravelError } from "@/lib/auth/backend";
import { getSessionToken } from "@/lib/auth/session";

function errorResult(error: unknown, fallback: string): AdminActionResult {
  if (error instanceof LaravelError) {
    return { success: false, message: error.message, errors: error.errors };
  }
  return { success: false, message: fallback };
}

export async function createMilkSaleAction(
  _prevState: AdminActionResult | null,
  formData: FormData,
): Promise<AdminActionResult> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };

  const farmCode = String(formData.get("farm_code") ?? "").trim();
  const numberOrUndefined = (key: string): number | undefined => {
    const raw = String(formData.get(key) ?? "").trim();
    return raw === "" ? undefined : Number(raw);
  };

  const body = {
    ...(farmCode ? { farm_code: farmCode } : {}),
    sales_date: String(formData.get("sales_date") ?? "").trim(),
    category: String(formData.get("category") ?? "dairy").trim(),
    buyer_name: String(formData.get("buyer_name") ?? "").trim() || undefined,
    quantity: Number(formData.get("quantity") ?? 0),
    rate_per_litre: Number(formData.get("rate_per_litre") ?? 0),
    fat_percentage: numberOrUndefined("fat_percentage"),
    snf_percentage: numberOrUndefined("snf_percentage"),
    deductions: numberOrUndefined("deductions") ?? 0,
    received_amount: numberOrUndefined("received_amount") ?? 0,
    notes: String(formData.get("notes") ?? "").trim() || undefined,
  };

  try {
    const { message } = await callLaravel("/milk-sales", { method: "POST", token, body });
    revalidatePath("/farmer/milk-sales");
    revalidatePath("/farmer");
    revalidatePath("/admin/milk-sales");
    return { success: true, message: message || "Milk sale recorded." };
  } catch (error) {
    return errorResult(error, "Failed to record milk sale.");
  }
}

export async function updateMilkSalePaymentAction(
  saleId: number,
  receivedAmount: number,
): Promise<AdminActionResult> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };
  try {
    const { message } = await callLaravel(`/milk-sales/${saleId}`, {
      method: "PATCH",
      token,
      body: { received_amount: receivedAmount },
    });
    revalidatePath("/farmer/milk-sales");
    revalidatePath("/admin/milk-sales");
    return { success: true, message: message || "Payment updated." };
  } catch (error) {
    return errorResult(error, "Failed to update milk sale payment.");
  }
}

export async function bookAppointmentAction(
  _prevState: AdminActionResult | null,
  formData: FormData,
): Promise<AdminActionResult> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };

  const farmCode = String(formData.get("farm_code") ?? "").trim();
  const animalCode = String(formData.get("animal_code") ?? "").trim();

  const body = {
    ...(farmCode ? { farm_code: farmCode } : {}),
    ...(animalCode ? { animal_code: animalCode } : {}),
    veterinarian_id: Number(formData.get("veterinarian_id") ?? 0),
    appointment_date: String(formData.get("appointment_date") ?? "").trim(),
    appointment_slot: String(formData.get("appointment_slot") ?? "").trim(),
    reason: String(formData.get("reason") ?? "").trim(),
    notes: String(formData.get("notes") ?? "").trim() || undefined,
  };

  try {
    const { message } = await callLaravel("/appointments", { method: "POST", token, body });
    revalidatePath("/farmer/appointments");
    revalidatePath("/farmer");
    return { success: true, message: message || "Appointment requested." };
  } catch (error) {
    return errorResult(error, "Failed to request appointment.");
  }
}

export async function cancelAppointmentAction(id: number): Promise<AdminActionResult> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };

  try {
    const { message } = await callLaravel(`/appointments/${id}/cancel`, {
      method: "POST",
      token,
      body: { cancellation_reason: "Cancelled by farmer" },
    });
    revalidatePath("/farmer/appointments");
    revalidatePath("/farmer");
    return { success: true, message: message || "Appointment cancelled." };
  } catch (error) {
    return errorResult(error, "Failed to cancel appointment.");
  }
}

export async function rescheduleAppointmentAction(
  id: number,
  _prevState: AdminActionResult | null,
  formData: FormData,
): Promise<AdminActionResult> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };

  try {
    const { message } = await callLaravel(`/appointments/${id}/reschedule`, {
      method: "POST",
      token,
      body: {
        appointment_date: String(formData.get("appointment_date") ?? "").trim(),
        appointment_slot: String(formData.get("appointment_slot") ?? "").trim(),
      },
    });
    revalidatePath("/farmer/appointments");
    return { success: true, message: message || "Appointment rescheduled." };
  } catch (error) {
    return errorResult(error, "Failed to reschedule appointment.");
  }
}

export interface PaymentInitiationResult extends AdminActionResult {
  payment?: {
    id: number;
    reference: string;
    status: string;
    qr_payload?: string | null;
    payment_url?: string | null;
    amount?: string;
    currency?: string;
    expires_at?: string | null;
  };
}

export async function initiateSubscriptionAction(
  planId: number,
  method: "cash" | "dynamix_qr",
): Promise<PaymentInitiationResult> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };

  try {
    const { data, message } = await callLaravel<{
      id: number;
      reference: string;
      status: string;
      qr_payload?: string | null;
      payment_url?: string | null;
      amount?: string;
      currency?: string;
      expires_at?: string | null;
    }>("/subscriptions/payments/initiate", {
      method: "POST",
      token,
      body: { plan_id: planId, method },
    });
    revalidatePath("/farmer/subscription");
    return { success: true, message: message || "Payment initiated.", payment: data };
  } catch (error) {
    return errorResult(error, "Payment could not be initiated.");
  }
}

export async function verifySubscriptionPaymentAction(
  paymentId: number,
): Promise<AdminActionResult> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };

  try {
    const { message } = await callLaravel(`/subscriptions/payments/${paymentId}/verify`, {
      method: "POST",
      token,
    });
    revalidatePath("/farmer/subscription");
    return { success: true, message: message || "Payment status updated." };
  } catch (error) {
    return errorResult(error, "Payment verification failed.");
  }
}
