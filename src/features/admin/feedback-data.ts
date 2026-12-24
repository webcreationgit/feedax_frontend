import { withAdminCountryQuery } from "@/lib/admin-country";
import { callLaravel } from "@/lib/auth/backend";
import { getSessionToken } from "@/lib/auth/session";

export interface ShedEnvironmentOption {
  id: number;
  name_ne: string;
  name_en: string | null;
  is_active: boolean;
  display_order: number | null;
}

export async function loadAdminResource<T>(path: string, fallback: T): Promise<T> {
  const token = await getSessionToken();
  if (!token) return fallback;
  try {
    const { data } = await callLaravel<T>(await withAdminCountryQuery(path), { token });
    return data ?? fallback;
  } catch {
    return fallback;
  }
}

export async function loadAdminPage<T>(
  path: string,
  fallback: { rows: T[]; meta?: unknown } = { rows: [] },
): Promise<{ rows: T[]; meta?: unknown }> {
  const token = await getSessionToken();
  if (!token) return fallback;
  try {
    const res = await callLaravel<T[]>(await withAdminCountryQuery(path), { token });
    return {
      rows: Array.isArray(res.data) ? res.data : [],
      meta: res.meta,
    };
  } catch {
    return fallback;
  }
}

export async function loadShedEnvironments(): Promise<ShedEnvironmentOption[]> {
  const data = await loadAdminResource<ShedEnvironmentOption[]>("/shed-environments", []);
  return Array.isArray(data) ? data : [];
}
