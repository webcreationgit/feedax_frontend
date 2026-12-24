import type { Metadata } from "next";

import {
  SubscriptionView,
  type EntitlementState,
  type FarmerPaymentRow,
  type FarmerSubscriptionRow,
  type SubscriptionPlanOption,
} from "@/features/farmer/subscription-view";
import { loadFarmerResource } from "@/features/farmer/feedback-data";
import { requireRole } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = {
  title: "Subscription · Farmer",
  robots: { index: false, follow: false },
};

interface Overview {
  country_code: string;
  payment_methods: ("cash" | "dynamix_qr")[];
  plans: SubscriptionPlanOption[];
  current_subscription: FarmerSubscriptionRow | null;
  entitlement_state?: EntitlementState | null;
  subscriptions: FarmerSubscriptionRow[];
  payments: FarmerPaymentRow[];
}

export default async function FarmerSubscriptionPage() {
  await requireRole("farmer", "/farmer/subscription");
  const overview = await loadFarmerResource<Overview>("/subscriptions/overview", {
    country_code: "",
    payment_methods: [],
    plans: [],
    current_subscription: null,
    entitlement_state: null,
    subscriptions: [],
    payments: [],
  });
  const timeZone = overview.country_code === "IN" ? "Asia/Kolkata" : "Asia/Kathmandu";
  const businessDate = new Intl.DateTimeFormat("sv-SE", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());

  return (
    <SubscriptionView
      countryCode={overview.country_code}
      businessDate={businessDate}
      paymentMethods={overview.payment_methods ?? []}
      plans={overview.plans}
      current={overview.current_subscription}
      subscriptions={overview.subscriptions}
      payments={overview.payments}
      entitlementState={overview.entitlement_state}
    />
  );
}
