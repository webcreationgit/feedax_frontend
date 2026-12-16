import type { Metadata } from "next";

import { loadAdminResource } from "@/features/admin/feedback-data";
import { CountriesView, type CountryRow } from "@/features/admin/feedback/countries-view";
import { requirePermission } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = { title: "Country settings · Admin", robots: { index: false, follow: false } };

export default async function AdminCountriesPage() {
  await requirePermission("admin", "/admin/settings/countries", "country.manage");
  const [countries, providers] = await Promise.all([
    loadAdminResource<CountryRow[]>("/countries", []),
    loadAdminResource<Array<{ code: string }>>("/sms/providers", []),
  ]);
  return (
    <CountriesView
      countries={Array.isArray(countries) ? countries : []}
      providers={Array.isArray(providers) ? providers.map((p) => p.code) : []}
    />
  );
}
