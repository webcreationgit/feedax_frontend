import { redirect } from "next/navigation";

/** Loyalty has been retired; old bookmarks land on subscription plans. */
export default function AdminLoyaltyPage() {
  redirect("/admin/subscriptions/plans");
}
