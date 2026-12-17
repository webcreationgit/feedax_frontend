import type { Metadata } from "next";

import {
  SubscriptionView,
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
  subscriptions: FarmerSubscriptionRow[];
  payments: FarmerPaymentRow[];
}

export default async function FarmerSubscriptionPage() {
  await requireRole("farmer", "/farmer/subscription");
  const overview = await loadFarmerResource<Overview>("/subscriptions/overview", {
    country_code: "NP",
    payment_methods: [],
    plans: [],
    current_subscription: null,
    subscriptions: [],
    payments: [],
  });

  return (
    <SubscriptionView
      countryCode={overview.country_code}
      paymentMethods={overview.payment_methods ?? []}
      plans={overview.plans}
      current={overview.current_subscription}
      subscriptions={overview.subscriptions}
      payments={overview.payments}
    />
  );
}
