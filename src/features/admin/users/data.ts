import { callLaravel, LaravelError } from "@/lib/auth/backend";
import { getSessionToken } from "@/lib/auth/session";

import type { AdminUserRow } from "../types";
import type { AdminUserDetail, UserSummaryStats } from "./types";

export async function loadAdminUser(
  userId: number,
): Promise<{ status: "ok"; user: AdminUserDetail } | { status: "not_found" } | { status: "forbidden" } | { status: "unavailable" }> {
  const token = await getSessionToken();

  if (!token) return { status: "forbidden" };

  try {
    const { data } = await callLaravel<AdminUserDetail>(`/users/${userId}`, { token });

    if (!data || typeof data.id !== "number") {
      return { status: "unavailable" };
    }

    return { status: "ok", user: data };
  } catch (error) {
    if (error instanceof LaravelError) {
      if (error.status === 404) return { status: "not_found" };
      if (error.status === 403) return { status: "forbidden" };
    }

    return { status: "unavailable" };
  }
}

export async function loadAdminUserStats(): Promise<UserSummaryStats | null> {
  const token = await getSessionToken();

  if (!token) return null;

  try {
    const { data, meta } = await callLaravel<AdminUserRow[]>("/users?per_page=100", { token });

    if (!Array.isArray(data)) return null;

    const total = meta?.total ?? data.length;
    let active = 0;
    let inactive = 0;
    let suspended = 0;
    let twoFactorEnabled = 0;

    for (const user of data) {
      if (user.status === "active") active++;
      else if (user.status === "inactive") inactive++;
      else if (user.status === "suspended") suspended++;

      if (user.two_factor_enabled) twoFactorEnabled++;
    }

    return {
      total,
      active,
      inactive,
      suspended,
      twoFactorEnabled,
    };
  } catch {
    return null;
  }
}
