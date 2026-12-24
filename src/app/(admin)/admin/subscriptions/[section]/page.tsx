import { notFound } from "next/navigation";

import { loadAdminPage, loadAdminResource } from "@/features/admin/feedback-data";
import {
  AdminSubscriptionsView,
  type AdminPaymentRow,
  type AdminPlanRow,
  type AdminSubscriptionRow,
  type SubscriptionSection,
} from "@/features/admin/feedback/subscriptions-view";
import { requirePermission } from "@/lib/auth/session";

export const instant = false;

function isSection(value: string): value is SubscriptionSection {
  return value === "plans" || value === "farmers" || value === "payments";
}

export default async function SubscriptionSectionPage({ params, searchParams }: {
  params: Promise<{ section: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ section }, search] = await Promise.all([params, searchParams]);
  if (!isSection(section)) notFound();
  const path = "/admin/subscriptions/" + section;
  await requirePermission("admin", path, "subscription.manage");

  const query = Object.fromEntries(
    ["page", "status", "farmer_code", "method", "country_code", "from", "to", "expiring_days", "plan_id"]
      .flatMap((key) => typeof search[key] === "string" && search[key] ? [[key, search[key]]] : []),
  ) as Record<string, string>;
  const paramsString = new URLSearchParams({ ...query, per_page: "25" }).toString();
  const blank = { rows: [], meta: undefined };
  const [plans, subscriptions, payments, countries] = await Promise.all([
    loadAdminResource<AdminPlanRow[]>("/admin/subscription-plans", []),
    section === "farmers" ? loadAdminPage<AdminSubscriptionRow>("/admin/subscriptions?" + paramsString) : blank,
    section === "payments" ? loadAdminPage<AdminPaymentRow>("/admin/subscription-payments?" + paramsString) : blank,
    loadAdminResource<Array<{ code: string; name_en: string; name_ne?: string; currency: string; is_active: boolean }>>("/countries", []),
  ]);
  const meta = (subscriptions.meta ?? payments.meta) as {
    current_page: number; last_page: number; total: number; per_page: number;
    summary?: { total: number; success: number; pending: number; failed: number; collected_by_currency: Record<string, string> };
  } | undefined;

  return (
    <AdminSubscriptionsView
      section={section}
      path={path}
      query={query}
      plans={plans}
      subscriptions={subscriptions.rows}
      payments={payments.rows}
      paymentSummary={meta?.summary ?? null}
      pagination={meta}
      countries={countries}
    />
  );
}
