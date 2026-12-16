import { callLaravel } from "@/lib/auth/backend";
import { getSessionToken } from "@/lib/auth/session";

export interface FarmerFeedFarm {
  farm_code: string;
  farm_name: string;
}

export async function loadFarmerFarms(): Promise<FarmerFeedFarm[]> {
  const token = await getSessionToken();
  if (!token) return [];
  try {
    const { data } = await callLaravel<FarmerFeedFarm[]>("/farms?per_page=100", { token });
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

export async function loadFarmerResource<T>(path: string, fallback: T): Promise<T> {
  const token = await getSessionToken();
  if (!token) return fallback;
  try {
    const { data } = await callLaravel<T>(path, { token });
    return data ?? fallback;
  } catch {
    return fallback;
  }
}

export async function loadFarmerPaginated<T>(
  path: string,
  fallback: T[] = [],
): Promise<T[]> {
  const token = await getSessionToken();
  if (!token) return fallback;
  try {
    const { data } = await callLaravel<T[]>(path, { token });
    return Array.isArray(data) ? data : fallback;
  } catch {
    return fallback;
  }
}
