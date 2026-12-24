import { createHash } from "node:crypto";
import { connection } from "next/server";
import { cache } from "react";

import { getAdminCountryCode } from "@/lib/admin-country";
import { callLaravel } from "@/lib/auth/backend";
import { getSessionToken } from "@/lib/auth/session";

import { lastSevenDays, normalizeAdminDashboardDays } from "./period";
import type {
  AdminDashboardData,
  AnimalSummary,
  FarmListItem,
  FarmVisit,
  FarmerDashboardCalvingItem,
  FarmerDashboardCheckupItem,
  FarmerDashboardData,
  FarmerDashboardFeedItem,
  FarmerDashboardVaccineItem,
  FarmerFarmSummary,
  FarmerProfile,
  FeedSummary,
  MilkSummary,
  StaffDashboardData,
  StaffFollowup,
} from "./types";

interface Page<T> {
  rows: T[];
  total: number;
}

async function getPage<T>(token: string, path: string): Promise<Page<T>> {
  const { data, meta } = await callLaravel<T[]>(path, { token });

  if (!Array.isArray(data)) {
    throw new Error("The dashboard endpoint returned an invalid list.");
  }

  return { rows: data, total: meta?.total ?? data.length };
}

async function safePage<T>(token: string, path: string): Promise<Page<T> | null> {
  try {
    return await getPage<T>(token, path);
  } catch {
    return null;
  }
}

async function getOne<T>(token: string, path: string): Promise<T> {
  const { data } = await callLaravel<T>(path, { token });

  return data;
}

async function safeOne<T>(token: string, path: string): Promise<T | null> {
  try {
    return await getOne<T>(token, path);
  } catch {
    return null;
  }
}

async function requireToken(): Promise<string> {
  const token = await getSessionToken();

  if (!token) {
    throw new Error("No authenticated session is available.");
  }

  return token;
}

export async function loadFarmerDashboard(): Promise<FarmerDashboardData> {
  const token = await requireToken();
  // A farmer account only receives its own row, so one record is enough.
  const profilePage = await getPage<FarmerProfile>(token, "/farmers?per_page=1");

  // A farmer account only receives its own row. Staff/administrators may see
  // many rows, so no row is safe to label as "your profile" in that case.
  const profile = profilePage.rows.length === 1 ? profilePage.rows[0] : null;

  if (!profile) {
    return { profile: null, farms: [] };
  }

  const query = new URLSearchParams({
    owner_farmer_code: profile.farmer_code,
    per_page: "100",
  });
  const [farmPage, milkOverview, feedOverview, healthOverview, reproductionOverview] =
    await Promise.all([
      getPage<FarmListItem>(token, `/farms?${query.toString()}`),
      safeOne<{
        today_summary?: {
          total_litres?: number;
          morning_litres?: number;
          evening_litres?: number;
          animals_producing?: number;
        };
      }>(token, "/milk-records"),
      safeOne<{
        summary?: { ongoing_records?: number; total_records?: number };
        records?: FarmerDashboardFeedItem[];
      }>(token, "/feed-records?per_page=5"),
      safeOne<{
        summary?: { due_vaccinations?: number; upcoming_checkups?: number };
        due_vaccinations?: FarmerDashboardVaccineItem[];
        upcoming_checkups?: FarmerDashboardCheckupItem[];
      }>(token, "/animal-health/overview?per_page=5"),
      safeOne<{
        summary?: { upcoming_calvings?: number; pregnant?: number };
        pregnancies?: FarmerDashboardCalvingItem[];
      }>(token, "/animal-reproduction/overview?per_page=5"),
    ]);

  const { from, to } = lastSevenDays();
  const period = new URLSearchParams({ from, to });

  const farms: FarmerFarmSummary[] = await Promise.all(
    farmPage.rows.map(async (farm) => {
      const code = encodeURIComponent(farm.farm_code);

      const [animals, milk, feed] = await Promise.all([
        safeOne<AnimalSummary>(token, `/farms/${code}/animal-summary`),
        safeOne<MilkSummary>(
          token,
          `/farms/${code}/milk-summary?${period.toString()}&granularity=daily`,
        ),
        safeOne<FeedSummary>(token, `/farms/${code}/feed-summary?${period.toString()}`),
      ]);

      return { farm, animals, milk, feed };
    }),
  );

  const recentFeed = (feedOverview?.records ?? []).slice(0, 5);
  const upcomingVaccinations = (healthOverview?.due_vaccinations ?? []).slice(0, 5);
  const upcomingCheckups = (healthOverview?.upcoming_checkups ?? []).slice(0, 5);
  const upcomingCalvings = (reproductionOverview?.pregnancies ?? [])
    .filter((item) => Boolean(item.expected_calving_date))
    .slice(0, 5);

  return {
    profile,
    farms,
    todayMilk: milkOverview?.today_summary
      ? {
          totalLitres: Number(milkOverview.today_summary.total_litres ?? 0),
          morningLitres: Number(milkOverview.today_summary.morning_litres ?? 0),
          eveningLitres: Number(milkOverview.today_summary.evening_litres ?? 0),
          animalsProducing: Number(milkOverview.today_summary.animals_producing ?? 0),
        }
      : null,
    recentFeed,
    upcomingVaccinations,
    upcomingCheckups,
    upcomingCalvings,
    counts: {
      dueVaccinations:
        healthOverview?.summary?.due_vaccinations ?? upcomingVaccinations.length,
      upcomingCheckups:
        healthOverview?.summary?.upcoming_checkups ?? upcomingCheckups.length,
      expectedCalvings:
        reproductionOverview?.summary?.upcoming_calvings ??
        reproductionOverview?.summary?.pregnant ??
        upcomingCalvings.length,
      recentFeed:
        feedOverview?.summary?.ongoing_records ??
        feedOverview?.summary?.total_records ??
        recentFeed.length,
    },
  };
}

export async function loadStaffDashboard(): Promise<StaffDashboardData> {
  const token = await requireToken();

  const [
    farmers,
    openFollowups,
    inProgressFollowups,
    overdueFollowups,
    plannedVisits,
    openRows,
    inProgressRows,
    visits,
  ] = await Promise.all([
    safePage<unknown>(token, "/farmers?per_page=1"),
    safePage<StaffFollowup>(token, "/followups?status=open&per_page=1"),
    safePage<StaffFollowup>(token, "/followups?status=in_progress&per_page=1"),
    safePage<StaffFollowup>(token, "/followups?overdue=1&per_page=1"),
    safePage<FarmVisit>(token, "/farm-visits?status=scheduled&per_page=1"),
    safePage<StaffFollowup>(token, "/followups?status=open&per_page=5"),
    safePage<StaffFollowup>(token, "/followups?status=in_progress&per_page=5"),
    safePage<FarmVisit>(token, "/farm-visits?per_page=5"),
  ]);

  const followupSections = [openRows, inProgressRows];
  const followups = followupSections.some((section) => section === null)
    ? null
    : followupSections
        .flatMap((section) => section?.rows ?? [])
        .sort((left, right) =>
          (left.due_date ?? "9999").localeCompare(right.due_date ?? "9999"),
        )
        .slice(0, 5);

  return {
    counts: {
      farmers: farmers?.total ?? null,
      openFollowups:
        openFollowups && inProgressFollowups
          ? openFollowups.total + inProgressFollowups.total
          : null,
      overdueFollowups: overdueFollowups?.total ?? null,
      plannedVisits: plannedVisits?.total ?? null,
    },
    followups,
    visits: visits?.rows ?? null,
  };
}

const ADMIN_DASHBOARD_MEMO_TTL_MS = 15_000;
const ADMIN_DASHBOARD_MEMO_MAX = 200;
const adminDashboardMemo = new Map<string, { at: number; data: AdminDashboardData }>();

/**
 * Loads the whole admin dashboard with one request. The backend aggregates
 * every value in SQL and enforces the same permissions as the list endpoints.
 * A short token-keyed memo keeps route changes instant without stale data.
 */
export const loadAdminDashboard = cache(
  async (requestedDays = 7): Promise<AdminDashboardData> => {
    await connection();
    const token = await requireToken();
    const days = normalizeAdminDashboardDays(requestedDays);
    const country = await getAdminCountryCode();
    const key = `${createHash("sha256").update(token).digest("hex")}:${days}:${country}`;
    const now = Date.now();
    const cached = adminDashboardMemo.get(key);

    if (cached && now - cached.at < ADMIN_DASHBOARD_MEMO_TTL_MS) {
      return cached.data;
    }

    const countryQuery = country === "ALL" ? "" : `&country_code=${country}`;
    const { data } = await callLaravel<AdminDashboardData>(
      `/dashboard/admin?days=${days}${countryQuery}`,
      { token },
    );

    if (adminDashboardMemo.size >= ADMIN_DASHBOARD_MEMO_MAX) {
      const oldestKey = adminDashboardMemo.keys().next().value;
      if (oldestKey) adminDashboardMemo.delete(oldestKey);
    }
    adminDashboardMemo.set(key, { at: now, data });

    return data;
  },
);
