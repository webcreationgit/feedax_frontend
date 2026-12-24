import { cookies } from "next/headers";

import { getSession } from "@/lib/auth/session";

export const ADMIN_COUNTRY_COOKIE = "feedax_admin_country";

export type AdminCountryCode = "NP" | "IN" | "ALL";

export async function getAdminCountryCode(): Promise<AdminCountryCode> {
  const session = await getSession();
  if (session.status !== "authenticated") return "ALL";
  if (!session.user.roles.some((role) => role === "admin" || role === "super_admin")) {
    return "ALL";
  }

  const store = await cookies();
  const value = store.get(ADMIN_COUNTRY_COOKIE)?.value?.toUpperCase();
  if (value === "NP" || value === "IN") return value;
  return "ALL";
}

export async function withAdminCountryQuery(path: string): Promise<string> {
  const country = await getAdminCountryCode();
  if (country === "ALL") return path;
  if (path.includes("country_code=")) return path;

  const filterable =
    path.startsWith("/farmers") ||
    path.startsWith("/farms") ||
    path.startsWith("/animals") ||
    path.startsWith("/dashboard/admin") ||
    path.startsWith("/reports") ||
    path.startsWith("/vaccinations") ||
    path.startsWith("/dewormings") ||
    path.startsWith("/animal-health") ||
    path.startsWith("/milk-sales") ||
    path.startsWith("/feed-products") ||
    path.startsWith("/feed-records") ||
    path.startsWith("/milk-records") ||
    path.startsWith("/admin/feed") ||
    path.startsWith("/admin/finance") ||
    path.startsWith("/subscriptions") ||
    path.startsWith("/payments") ||
    path.startsWith("/farm-visits") ||
    path.startsWith("/followups") ||
    path.startsWith("/support-tickets") ||
    path.startsWith("/appointments");

  if (!filterable) return path;

  return `${path}${path.includes("?") ? "&" : "?"}country_code=${country}`;
}
