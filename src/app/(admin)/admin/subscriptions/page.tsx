import type { Metadata } from "next";

import { loadAdminPage, loadAdminResource } from "@/features/admin/feedback-data";
import {
  AdminSubscriptionsView,
  type AdminPaymentRow,
  type AdminPlanRow,
  type AdminSubscriptionRow,
} from "@/features/admin/feedback/subscriptions-view";
import { requirePermission } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = { title: "Subscriptions · Admin", robots: { index: false, follow: false } };

export default async function AdminSubscriptionsPage() {
  await requirePermission("admin", "/admin/subscriptions", ["subscription.manage", "subscription.view"]);
  const [plans, subs, paymentsRes, countries] = await Promise.all([
    loadAdminResource<AdminPlanRow[]>("/admin/subscription-plans", []),
    loadAdminPage<AdminSubscriptionRow>("/admin/subscriptions?per_page=25", { rows: [] }),
    loadAdminPage<AdminPaymentRow>("/admin/subscription-payments?per_page=25", { rows: [] }),
    loadAdminResource<Array<{ code: string; name_en: string }>>("/countries", []),
  ]);
  const meta = (paymentsRes.meta ?? {}) as { summary?: { total: number; success: number; pending: number; failed: number; collected_by_currency: Record<string, string> } };
  return (
    <AdminSubscriptionsView
      plans={Array.isArray(plans) ? plans : []}
      subscriptions={subs.rows}
      payments={paymentsRes.rows}
      paymentSummary={meta.summary ?? null}
      countries={Array.isArray(countries) ? countries : []}
    />
  );
}
