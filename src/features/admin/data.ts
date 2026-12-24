import { withAdminCountryQuery } from "@/lib/admin-country";
import { callLaravel, LaravelError } from "@/lib/auth/backend";
import { getSessionToken } from "@/lib/auth/session";

import type {
  AdminFarmRow,
  AdminFarmerRow,
  AdminListResult,
  AdminQualityFlagRow,
  AdminStaffRow,
  AdminUserRow,
} from "./types";

const PAGE_SIZE = 20;

export interface AdminFarmerFilters {
  q: string;
  membershipStatus: string;
  farmerType: string;
  page: number;
}

export interface AdminFarmFilters {
  q: string;
  farmStatus: string;
  farmType: string;
  farmerCode?: string;
  regionId?: string;
  page: number;
}

export interface AdminStaffFilters {
  q: string;
  employmentStatus: string;
  page: number;
}

export interface AdminUserFilters {
  q: string;
  status: string;
  role: string;
  page: number;
}

export interface AdminQualityFilters {
  status: string;
  severity: string;
  page: number;
}

export function queryString(values: Record<string, string | number | undefined>): string {
  const params = new URLSearchParams();

  for (const [key, value] of Object.entries(values)) {
    if (value === undefined || value === "") continue;

    params.set(key, String(value));
  }

  return params.toString();
}

export async function loadAdminList<T>(path: string): Promise<AdminListResult<T>> {
  const token = await getSessionToken();

  if (!token) return { status: "forbidden" };

  try {
    const { data, meta } = await callLaravel<T[]>(await withAdminCountryQuery(path), { token });

    if (!Array.isArray(data)) {
      return { status: "unavailable" };
    }

    return {
      status: "ok",
      rows: data,
      total: meta?.total ?? data.length,
      page: meta?.current_page ?? 1,
      lastPage: meta?.last_page ?? 1,
      ...(meta?.unread_count !== undefined ? { unreadCount: meta.unread_count } : {}),
    };
  } catch (error) {
    if (error instanceof LaravelError && (error.status === 401 || error.status === 403)) {
      return { status: "forbidden" };
    }

    return { status: "unavailable" };
  }
}

export async function loadAdminItem<T>(path: string): Promise<T | null> {
  const token = await getSessionToken();

  if (!token) return null;

  try {
    const { data } = await callLaravel<T>(await withAdminCountryQuery(path), { token });

    return data ?? null;
  } catch {
    return null;
  }
}

export async function loadAdminArray<T>(path: string): Promise<T[]> {
  const token = await getSessionToken();

  if (!token) return [];

  try {
    const { data } = await callLaravel<T[]>(await withAdminCountryQuery(path), { token });

    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

export function loadAdminFarmers(
  filters: AdminFarmerFilters,
): Promise<AdminListResult<AdminFarmerRow>> {
  const query = queryString({
    q: filters.q,
    membership_status: filters.membershipStatus,
    farmer_type: filters.farmerType,
    page: filters.page,
    per_page: PAGE_SIZE,
  });

  return loadAdminList<AdminFarmerRow>(`/farmers?${query}`);
}

export function loadAdminFarms(
  filters: AdminFarmFilters,
): Promise<AdminListResult<AdminFarmRow>> {
  const query = queryString({
    q: filters.q,
    farm_status: filters.farmStatus,
    farm_type: filters.farmType,
    owner_farmer_code: filters.farmerCode,
    region_id: filters.regionId,
    page: filters.page,
    per_page: PAGE_SIZE,
  });

  return loadAdminList<AdminFarmRow>(`/farms?${query}`);
}

export function loadAdminStaff(
  filters: AdminStaffFilters,
): Promise<AdminListResult<AdminStaffRow>> {
  const query = queryString({
    q: filters.q,
    employment_status: filters.employmentStatus,
    page: filters.page,
    per_page: PAGE_SIZE,
  });

  return loadAdminList<AdminStaffRow>(`/staff?${query}`);
}

/** Active accounts that can still receive a staff profile. */
export function loadStaffCandidates(): Promise<AdminListResult<AdminUserRow>> {
  return loadAdminList<AdminUserRow>(
    "/users?status=active&without_staff_profile=1&per_page=100",
  );
}

export function loadAdminUsers(
  filters: AdminUserFilters,
): Promise<AdminListResult<AdminUserRow>> {
  const query = queryString({
    q: filters.q,
    status: filters.status,
    role: filters.role,
    page: filters.page,
    per_page: PAGE_SIZE,
  });

  return loadAdminList<AdminUserRow>(`/users?${query}`);
}

export function loadAdminQualityFlags(
  filters: AdminQualityFilters,
): Promise<AdminListResult<AdminQualityFlagRow>> {
  const query = queryString({
    status: filters.status,
    severity: filters.severity,
    page: filters.page,
    per_page: PAGE_SIZE,
  });

  return loadAdminList<AdminQualityFlagRow>(`/data-quality-flags?${query}`);
}
