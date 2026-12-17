import { redirect } from "next/navigation";

export default function SubscriptionsIndex() {
  redirect("/admin/subscriptions/plans");
}
