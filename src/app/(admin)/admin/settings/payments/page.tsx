import { loadAdminResource } from "@/features/admin/feedback-data";
import { PaymentSettingsView, type PaymentConfiguration } from "@/features/admin/feedback/payment-settings-view";
import { requirePermission } from "@/lib/auth/session";

export const instant = false;

export default async function PaymentSettingsPage() {
  await requirePermission("admin", "/admin/settings/payments", "subscription.manage");
  const [settings, countries] = await Promise.all([
    loadAdminResource<PaymentConfiguration | null>("/admin/payment-settings", null),
    loadAdminResource<Array<{ code: string; name_en: string; name_ne: string; is_active: boolean }>>("/countries", []),
  ]);

  return <PaymentSettingsView settings={settings} countries={countries.filter((country) => country.is_active)} />;
}
