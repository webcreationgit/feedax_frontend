"use server";

import { revalidatePath } from "next/cache";

import type { AdminActionResult } from "@/features/admin/types";
import { callLaravel, LaravelError } from "@/lib/auth/backend";
import { getSessionToken } from "@/lib/auth/session";
import { env } from "@/lib/env";

function errorResult(error: unknown, fallback: string): AdminActionResult {
  if (error instanceof LaravelError) {
    return { success: false, message: error.message, errors: error.errors };
  }
  return { success: false, message: fallback };
}

function text(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}

function optionalText(formData: FormData, key: string): string | undefined {
  const value = text(formData, key);
  return value === "" ? undefined : value;
}

function numberOrUndefined(formData: FormData, key: string): number | undefined {
  const value = text(formData, key);
  return value === "" ? undefined : Number(value);
}

// ---- Countries -------------------------------------------------------------

export async function saveCountryAction(
  _prev: AdminActionResult | null,
  formData: FormData,
): Promise<AdminActionResult> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };
  const id = text(formData, "id");

  const body: Record<string, unknown> = {
    code: text(formData, "code"),
    name_en: text(formData, "name_en"),
    name_ne: text(formData, "name_ne"),
    calling_code: text(formData, "calling_code"),
    currency: text(formData, "currency"),
    timezone: text(formData, "timezone"),
    flag_emoji: optionalText(formData, "flag_emoji"),
    mobile_regex: text(formData, "mobile_regex"),
    sms_provider: text(formData, "sms_provider"),
    address_label: optionalText(formData, "address_label"),
    is_active: text(formData, "is_active") === "1",
    is_default: text(formData, "is_default") === "1",
  };
  if (id) delete body.code;

  try {
    const { message } = await callLaravel(id ? `/countries/${id}` : "/countries", {
      method: id ? "PATCH" : "POST",
      token,
      body,
    });
    revalidatePath("/admin/settings/countries");
    return { success: true, message: message || "Country saved." };
  } catch (error) {
    return errorResult(error, "Failed to save country.");
  }
}

export async function deactivateCountryAction(id: number): Promise<AdminActionResult> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };
  try {
    const { message } = await callLaravel(`/countries/${id}`, { method: "DELETE", token });
    revalidatePath("/admin/settings/countries");
    return { success: true, message: message || "Country deactivated." };
  } catch (error) {
    return errorResult(error, "Failed to deactivate country.");
  }
}

// ---- SMS -------------------------------------------------------------------

export async function updateSmsProviderAction(
  id: number,
  _prev: AdminActionResult | null,
  formData: FormData,
): Promise<AdminActionResult> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };

  const credentials: Record<string, string> = {};
  for (const key of ["token", "account_sid", "auth_token", "from"]) {
    const value = text(formData, key);
    if (value) credentials[key] = value;
  }

  const body: Record<string, unknown> = {
    name: text(formData, "name"),
    sender_id: optionalText(formData, "sender_id") ?? null,
    is_active: text(formData, "is_active") === "1",
    cost_per_sms: optionalText(formData, "cost_per_sms") ?? null,
  };
  if (Object.keys(credentials).length > 0) body.credentials = credentials;

  try {
    const { message } = await callLaravel(`/sms/providers/${id}`, { method: "PATCH", token, body });
    revalidatePath("/admin/settings/sms");
    return { success: true, message: message || "SMS provider updated." };
  } catch (error) {
    return errorResult(error, "Failed to update SMS provider.");
  }
}

export async function saveSmsTemplateAction(
  _prev: AdminActionResult | null,
  formData: FormData,
): Promise<AdminActionResult> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };
  const id = text(formData, "id");

  const body: Record<string, unknown> = {
    name: text(formData, "name"),
    body_ne: text(formData, "body_ne"),
    body_en: optionalText(formData, "body_en") ?? null,
    description: optionalText(formData, "description") ?? null,
    is_active: text(formData, "is_active") === "1",
  };
  if (!id) body.code = text(formData, "code");

  try {
    const { message } = await callLaravel(
      id ? `/sms/templates/${id}` : "/sms/templates",
      { method: id ? "PATCH" : "POST", token, body },
    );
    revalidatePath("/admin/settings/sms");
    return { success: true, message: message || "SMS template saved." };
  } catch (error) {
    return errorResult(error, "Failed to save SMS template.");
  }
}

export async function sendTestSmsAction(
  _prev: AdminActionResult | null,
  formData: FormData,
): Promise<AdminActionResult> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };
  try {
    const { message } = await callLaravel("/sms/test", {
      method: "POST",
      token,
      body: {
        mobile: text(formData, "mobile"),
        message: text(formData, "message"),
        provider: optionalText(formData, "provider"),
      },
    });
    revalidatePath("/admin/settings/sms");
    return { success: true, message: message || "Test SMS sent." };
  } catch (error) {
    return errorResult(error, "Failed to send test SMS.");
  }
}

export async function retrySmsMessageAction(id: number): Promise<AdminActionResult> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };
  try {
    const { message } = await callLaravel(`/sms/messages/${id}/retry`, { method: "POST", token });
    revalidatePath("/admin/settings/sms");
    return { success: true, message: message || "SMS retry attempted." };
  } catch (error) {
    return errorResult(error, "Failed to retry SMS.");
  }
}

export async function generateFarmSmsReportsAction(): Promise<AdminActionResult> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };
  try {
    const { message } = await callLaravel("/sms/reports/generate", { method: "POST", token });
    revalidatePath("/admin/sms-reports");
    return { success: true, message: message || "Reports generated." };
  } catch (error) {
    return errorResult(error, "Failed to generate reports.");
  }
}

export async function retryFarmSmsReportAction(id: number): Promise<AdminActionResult> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };
  try {
    const { message } = await callLaravel(`/sms/reports/${id}/retry`, { method: "POST", token });
    revalidatePath("/admin/sms-reports");
    return { success: true, message: message || "Report retry attempted." };
  } catch (error) {
    return errorResult(error, "Failed to retry report.");
  }
}

// ---- Shed environments -----------------------------------------------------

export async function saveShedEnvironmentAction(
  _prev: AdminActionResult | null,
  formData: FormData,
): Promise<AdminActionResult> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };
  const id = text(formData, "id");
  const body: Record<string, unknown> = {
    name_ne: text(formData, "name_ne"),
    name_en: optionalText(formData, "name_en") ?? null,
    is_active: text(formData, "is_active") === "1",
    display_order: numberOrUndefined(formData, "display_order") ?? 0,
  };
  try {
    const { message } = await callLaravel(
      id ? `/shed-environments/${id}` : "/shed-environments",
      { method: id ? "PATCH" : "POST", token, body },
    );
    revalidatePath("/admin/settings/shed-environments");
    return { success: true, message: message || "Shed environment saved." };
  } catch (error) {
    return errorResult(error, "Failed to save shed environment.");
  }
}

// ---- Subscriptions ---------------------------------------------------------

export async function saveSubscriptionPlanAction(
  _prev: AdminActionResult | null,
  formData: FormData,
): Promise<AdminActionResult> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };
  const id = text(formData, "id");

  const body: Record<string, unknown> = {
    name: text(formData, "name"),
    name_ne: optionalText(formData, "name_ne") ?? null,
    description_en: optionalText(formData, "description_en") ?? null,
    description_ne: optionalText(formData, "description_ne") ?? null,
    promotional_description_en: optionalText(formData, "promotional_description_en") ?? null,
    promotional_description_ne: optionalText(formData, "promotional_description_ne") ?? null,
    country_prices: Object.fromEntries(Array.from(formData.entries())
      .filter(([name, value]) => name.startsWith("price_") && String(value).trim() !== "")
      .map(([name, value]) => [name.slice(6), String(value)])),
    duration_days: 365,
    is_active: text(formData, "is_active") === "1",
    display_order: numberOrUndefined(formData, "display_order") ?? 0,
    entitlements: {
      farm_access: text(formData, "farm_access") || "unlimited",
      max_farms: numberOrUndefined(formData, "max_farms") ?? null,
      features: Object.fromEntries(
        ["animals", "feed", "health", "vaccination", "reproduction", "milk", "finance", "animal_finance", "consultation", "ai_assistant", "ai_voice", "pdf_reports", "advanced_reports"]
          .map((key) => [key, formData.getAll(`feature_${key}`).includes("1")]),
      ),
      ai_text_unlimited: formData.getAll("ai_text_unlimited").includes("1"),
      ai_text_limit: numberOrUndefined(formData, "ai_text_limit") ?? null,
      ai_text_period: text(formData, "ai_text_period") || "month",
      ai_voice_unlimited: formData.getAll("ai_voice_unlimited").includes("1"),
      ai_voice_minutes: numberOrUndefined(formData, "ai_voice_minutes") ?? null,
      consultation_booking: formData.getAll("consultation_booking").includes("1"),
      consultation_unlimited: formData.getAll("consultation_unlimited").includes("1"),
      consultation_included: numberOrUndefined(formData, "consultation_included") ?? null,
      consultation_period: text(formData, "consultation_period") || "year",
      reports_standard: true,
      reports_pdf: formData.getAll("feature_pdf_reports").includes("1"),
      reports_advanced: formData.getAll("feature_advanced_reports").includes("1"),
      reports_animal_profit: true,
      reports_farm_profit: true,
    },
  };
  if (!id) {
    body.code = optionalText(formData, "code") ?? text(formData, "name").toLowerCase().replace(/[^a-z0-9]+/g, "_");
  }

  try {
    const { message } = await callLaravel(
      id ? `/admin/subscription-plans/${id}` : "/admin/subscription-plans",
      { method: id ? "PATCH" : "POST", token, body },
    );
    revalidatePath("/admin/subscriptions", "layout");
    return { success: true, message: message || "Subscription plan saved." };
  } catch (error) {
    return errorResult(error, "Failed to save subscription plan.");
  }
}

export async function setSubscriptionPlanActiveAction(id: number, active: boolean): Promise<AdminActionResult> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };
  try {
    const { message } = await callLaravel("/admin/subscription-plans/" + id, {
      method: "PATCH",
      token,
      body: { is_active: active },
    });
    revalidatePath("/admin/subscriptions", "layout");
    return { success: true, message };
  } catch (error) {
    return errorResult(error, "Plan status could not be updated.");
  }
}

export async function manualAssignSubscriptionAction(
  _prev: AdminActionResult | null,
  formData: FormData,
): Promise<AdminActionResult> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };
  try {
    const { message } = await callLaravel("/admin/subscriptions/assign", {
      method: "POST",
      token,
      body: {
        farmer_code: text(formData, "farmer_code"),
        plan_id: Number(formData.get("plan_id") ?? 0),
        notes: optionalText(formData, "notes"),
        confirm_manual_activation: formData.get("confirm_manual_activation") === "on",
      },
    });
    revalidatePath("/admin/subscriptions", "layout");
    return { success: true, message: message || "Subscription assigned." };
  } catch (error) {
    return errorResult(error, "Failed to assign subscription.");
  }
}

export async function verifyAdminPaymentAction(id: number): Promise<AdminActionResult> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };
  try {
    const { message } = await callLaravel(`/admin/subscription-payments/${id}/verify`, {
      method: "POST",
      token,
    });
    revalidatePath("/admin/subscriptions", "layout");
    return { success: true, message: message || "Payment verification attempted." };
  } catch (error) {
    return errorResult(error, "Payment verification failed.");
  }
}

export async function updateSubscriptionPaymentAction(
  operation: "cash" | "review-cash" | "cancel",
  fields: { id?: number; farmer_code?: string; plan_id?: number; decision?: "verify" | "reject"; received?: boolean; reference?: string; reason?: string },
): Promise<AdminActionResult> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };

  const { id, ...body } = fields;
  const path = operation === "cash" ? "/admin/subscription-payments/cash"
    : operation === "review-cash" ? "/admin/subscription-payments/" + id + "/review-cash"
      : "/admin/subscriptions/" + id + "/cancel";
  try {
    const { message } = await callLaravel(path, { method: "POST", token, body });
    revalidatePath("/admin/subscriptions", "layout");
    return { success: true, message };
  } catch (error) {
    return errorResult(error, "The request could not be completed.");
  }
}

export async function updatePaymentSettingsAction(
  method: "cash" | "dynamix_qr",
  formData: FormData,
): Promise<AdminActionResult> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };
  const body = {
    enabled: formData.get("enabled") === "on",
    country_codes: formData.getAll("country_codes"),
    ...(method === "dynamix_qr" ? {
      merchant_id: optionalText(formData, "merchant_id"),
      api_key: optionalText(formData, "api_key"),
      webhook_secret: optionalText(formData, "webhook_secret"),
      clear_credentials: formData.get("clear_credentials") === "on",
    } : {}),
  };
  try {
    const { message } = await callLaravel("/admin/payment-settings/" + method, { method: "PUT", token, body });
    revalidatePath("/admin/settings/payments");
    revalidatePath("/farmer/subscription");
    return { success: true, message };
  } catch (error) {
    return errorResult(error, "Payment settings could not be saved.");
  }
}

export async function testQrGatewayAction(): Promise<AdminActionResult> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };
  try {
    const { message } = await callLaravel("/admin/payment-settings/dynamix-qr/test", { method: "POST", token });
    return { success: true, message };
  } catch (error) {
    return errorResult(error, "The gateway could not be reached.");
  }
}

// ---- Veterinarians & appointments ------------------------------------------

export async function saveVeterinarianAction(
  _prev: AdminActionResult | null,
  formData: FormData,
): Promise<AdminActionResult> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };
  const id = text(formData, "id");
  const days = formData.getAll("available_days").map((v) => Number(v)).filter((n) => Number.isFinite(n));

  const body: Record<string, unknown> = {
    full_name: text(formData, "full_name"),
    mobile: text(formData, "mobile"),
    email: optionalText(formData, "email") ?? null,
    qualification: optionalText(formData, "qualification") ?? null,
    specialization: optionalText(formData, "specialization") ?? null,
    license_number: optionalText(formData, "license_number") ?? null,
    country_id: numberOrUndefined(formData, "country_id") ?? null,
    province_id: numberOrUndefined(formData, "province_id") ?? null,
    district_id: numberOrUndefined(formData, "district_id") ?? null,
    municipality_id: numberOrUndefined(formData, "municipality_id") ?? null,
    available_days: days,
    available_from: optionalText(formData, "available_from") ?? null,
    available_to: optionalText(formData, "available_to") ?? null,
    is_active: text(formData, "is_active") === "1",
    notes: optionalText(formData, "notes") ?? null,
  };
  try {
    const { message } = await callLaravel(
      id ? `/veterinarians/${id}` : "/veterinarians",
      { method: id ? "PATCH" : "POST", token, body },
    );
    revalidatePath("/admin/veterinarians");
    return { success: true, message: message || "Veterinarian saved." };
  } catch (error) {
    return errorResult(error, "Failed to save veterinarian.");
  }
}

export async function updateAppointmentAction(
  _prev: AdminActionResult | null,
  formData: FormData,
): Promise<AdminActionResult> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };
  const id = text(formData, "id");
  const body: Record<string, unknown> = {};
  for (const key of ["status", "consultation_notes", "clinical_observations", "prescription", "follow_up_date", "cancellation_reason"]) {
    if (formData.has(key)) {
      const value = text(formData, key);
      body[key] = key === "status" ? value : value || null;
    }
  }
  try {
    const { message } = await callLaravel(`/appointments/${id}`, { method: "PATCH", token, body });
    revalidatePath("/admin/appointments");
    return { success: true, message: message || "Appointment updated." };
  } catch (error) {
    return errorResult(error, "Failed to update appointment.");
  }
}

// ---- FEEDAX catalog --------------------------------------------------------

export async function saveFeedaxProductAction(
  _prev: AdminActionResult | null,
  formData: FormData,
): Promise<AdminActionResult> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };
  const id = text(formData, "id");

  const multipart = new FormData();
  if (id) multipart.append("_method", "PATCH");
  for (const key of [
    "product_type",
    "product_name",
    "product_name_ne",
    "product_code",
    "description_en",
    "description_ne",
    "approved_usage",
    "packaging_info",
    "package_type",
    "brand_id",
    "category_id",
    "standard_unit_id",
    "pack_size",
    "pack_unit_id",
    "display_order",
  ]) {
    const value = text(formData, key);
    if (value !== "") multipart.append(key, value);
  }
  multipart.append("is_active", text(formData, "is_active") === "1" ? "1" : "0");
  for (const species of formData.getAll("applicable_species")) {
    if (String(species).trim()) multipart.append("applicable_species[]", String(species).trim());
  }
  for (const code of formData.getAll("country_codes")) {
    if (String(code).trim()) multipart.append("country_codes[]", String(code).trim());
  }
  for (const unitId of formData.getAll("compatible_unit_ids")) {
    if (String(unitId).trim()) multipart.append("compatible_unit_ids[]", String(unitId).trim());
  }
  const selectedCountries = formData
    .getAll("country_codes")
    .map((code) => String(code).trim().toUpperCase())
    .filter((code) => code === "NP" || code === "IN");
  const pricedCountries = selectedCountries.length > 0 ? selectedCountries : ["NP"];
  for (const country of pricedCountries) {
    const amt = text(formData, `ref_price_${country}_amount`);
    const basis = text(formData, `ref_price_${country}_basis`) || "per_unit";
    const amount = Number(amt);
    if (amt === "" || !Number.isFinite(amount) || amount <= 0) {
      return {
        success: false,
        message:
          country === "IN"
            ? "Enter the India price in INR. Farmers need this product price."
            : "Enter the Nepal price in NPR. Farmers need this product price.",
      };
    }
    multipart.append(`reference_prices[${country}][amount]`, amt);
    multipart.append(`reference_prices[${country}][basis]`, basis);
  }
  const image = formData.get("image");
  if (image instanceof File && image.size > 0) multipart.append("image", image);

  try {
    const response = await fetch(
      `${env.apiUrl}/feed-products${id ? `/${id}` : ""}`,
      {
        method: "POST",
        headers: { Accept: "application/json", Authorization: `Bearer ${token}` },
        body: multipart,
      },
    );
    const payload = (await response.json().catch(() => ({}))) as {
      message?: string;
      errors?: Record<string, string[]>;
    };
    if (!response.ok) {
      return {
        success: false,
        message: payload.message || "Failed to save FEEDAX product.",
        errors: payload.errors,
      };
    }
    revalidatePath("/admin/feed/catalog");
    revalidatePath("/farmer/feed");
    revalidatePath("/farmer/health");
    return { success: true, message: payload.message || "FEEDAX product saved." };
  } catch {
    return { success: false, message: "Failed to save FEEDAX product." };
  }
}

// ---- Feed brands and categories -------------------------------------------

export async function saveFeedBrandAction(
  _prev: AdminActionResult | null,
  formData: FormData,
): Promise<AdminActionResult> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };
  const id = text(formData, "id");
  const body = {
    brand_name: text(formData, "brand_name"),
    brand_type: text(formData, "brand_type"),
    is_active: text(formData, "is_active") === "1",
  };

  try {
    const { data, message } = await callLaravel(id ? `/brands/${id}` : "/brands", {
      method: id ? "PATCH" : "POST",
      token,
      body,
    });
    revalidatePath("/admin/feed/catalog");
    revalidatePath("/farmer/feed");
    return { success: true, message: message || "Brand saved.", data };
  } catch (error) {
    return errorResult(error, "Failed to save brand.");
  }
}

export async function saveFeedCategoryAction(
  _prev: AdminActionResult | null,
  formData: FormData,
): Promise<AdminActionResult> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };
  const id = text(formData, "id");
  const nameEn = text(formData, "name_en");
  const body = {
    name_ne: text(formData, "name_ne"),
    name_en: nameEn === "" ? null : nameEn,
    kind: text(formData, "kind"),
    is_active: text(formData, "is_active") === "1",
  };

  try {
    const { data, message } = await callLaravel(id ? `/feed-categories/${id}` : "/feed-categories", {
      method: id ? "PATCH" : "POST",
      token,
      body,
    });
    revalidatePath("/admin/feed/catalog");
    revalidatePath("/farmer/feed");
    return { success: true, message: message || "Category saved.", data };
  } catch (error) {
    return errorResult(error, "Failed to save category.");
  }
}
