import { callLaravel } from "@/lib/auth/backend";
import { getSessionToken } from "@/lib/auth/session";

import { lastDays, lastSevenDays, normalizeAdminDashboardDays } from "./period";
import type {
  AdminDashboardData,
  AdminFeedSummary,
  AdminMilkSummary,
  AdminStaffSummary,
  AnimalSummary,
  DataQualityFlag,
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
  StaffActivityRow,
  StaffDashboardData,
  StaffFollowup,
} from "./types";

interface CompanyReportSummary {
  farmers_registered_in_period: number;
  farms_created_in_period: number;
  animals_registered_in_period: number;
  milk: {
    total_litres: number;
    records: number;
    recorded_days: number;
    missing_days: number;
    coverage_pct: number | null;
    farms_reporting: number;
  };
  feed: {
    records_included: number;
    records_excluded: number;
    groups: number;
    totals_by_base_unit: Record<string, number>;
  };
}

interface StaffReportSummary {
  staff_in_scope: number;
  visits: number;
  completed_visits: number;
  farmers_served: number;
  followups_overdue_now: number;
}

export interface AdminDashboardAccess {
  canViewFarmers: boolean;
  canViewFarms: boolean;
  canViewAnimals: boolean;
  canViewStaff: boolean;
  canViewFollowups: boolean;
  canViewCompany: boolean;
  canViewStaffActivity: boolean;
  canViewDataQuality: boolean;
}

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

async function getReport<T>(token: string, path: string): Promise<T | null> {
  try {
    const { data } = await callLaravel<T>(path, { token });

    return data;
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

function readFiniteNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function toMilkSummary(
  value: CompanyReportSummary["milk"] | undefined,
): AdminMilkSummary | null {
  if (!value) return null;

  const totalLitres = readFiniteNumber(value.total_litres);
  const records = readFiniteNumber(value.records);
  const recordedDays = readFiniteNumber(value.recorded_days);
  const missingDays = readFiniteNumber(value.missing_days);
  const farmsReporting = readFiniteNumber(value.farms_reporting);

  if (
    totalLitres === null ||
    records === null ||
    recordedDays === null ||
    missingDays === null ||
    farmsReporting === null
  ) {
    return null;
  }

  return {
    totalLitres,
    records,
    recordedDays,
    missingDays,
    coveragePct: readFiniteNumber(value.coverage_pct),
    farmsReporting,
  };
}

function toFeedSummary(
  value: CompanyReportSummary["feed"] | undefined,
): AdminFeedSummary | null {
  if (!value) return null;

  const recordsIncluded = readFiniteNumber(value.records_included);
  const recordsExcluded = readFiniteNumber(value.records_excluded);
  const groups = readFiniteNumber(value.groups);

  if (recordsIncluded === null || recordsExcluded === null || groups === null) {
    return null;
  }

  const totalsByBaseUnit = Object.fromEntries(
    Object.entries(value.totals_by_base_unit ?? {}).filter(
      (entry): entry is [string, number] =>
        typeof entry[1] === "number" && Number.isFinite(entry[1]),
    ),
  );

  return { recordsIncluded, recordsExcluded, groups, totalsByBaseUnit };
}

function toStaffSummary(value: StaffReportSummary | undefined): AdminStaffSummary | null {
  if (!value) return null;

  const staffInScope = readFiniteNumber(value.staff_in_scope);
  const visits = readFiniteNumber(value.visits);
  const completedVisits = readFiniteNumber(value.completed_visits);
  const farmersServed = readFiniteNumber(value.farmers_served);
  const followupsOverdueNow = readFiniteNumber(value.followups_overdue_now);

  if (
    staffInScope === null ||
    visits === null ||
    completedVisits === null ||
    farmersServed === null ||
    followupsOverdueNow === null
  ) {
    return null;
  }

  return {
    staffInScope,
    visits,
    completedVisits,
    farmersServed,
    followupsOverdueNow,
  };
}

function maybePage<T>(
  enabled: boolean,
  token: string,
  path: string,
): Promise<Page<T> | null> {
  return enabled ? safePage<T>(token, path) : Promise.resolve(null);
}

/**
 * Loads every dashboard value once on the server. Personal counts and report
 * rows are permission-filtered before requests are made, and unavailable
 * reads stay null instead of becoming invented zeroes.
 */
export async function loadAdminDashboard(
  access: AdminDashboardAccess,
  requestedDays = 7,
): Promise<AdminDashboardData> {
  const token = await requireToken();
  const days = normalizeAdminDashboardDays(requestedDays);
  const { from, to } = lastDays(days);
  const period = new URLSearchParams({ from, to }).toString();

  const [
    totalFarmers,
    activeFarmers,
    totalFarms,
    totalAnimals,
    activeAnimals,
    totalStaff,
    activeStaff,
    openFollowups,
    inProgressFollowups,
    company,
    staffActivity,
    flags,
  ] = await Promise.all([
    maybePage<unknown>(access.canViewFarmers, token, "/farmers?per_page=1"),
    maybePage<unknown>(
      access.canViewFarmers,
      token,
      "/farmers?membership_status=active&per_page=1",
    ),
    maybePage<unknown>(access.canViewFarms, token, "/farms?per_page=1"),
    maybePage<unknown>(access.canViewAnimals, token, "/animals?per_page=1"),
    maybePage<unknown>(
      access.canViewAnimals,
      token,
      "/animals?animal_status=active&per_page=1",
    ),
    maybePage<unknown>(access.canViewStaff, token, "/staff?per_page=1"),
    maybePage<unknown>(
      access.canViewStaff,
      token,
      "/staff?employment_status=active&per_page=1",
    ),
    maybePage<unknown>(
      access.canViewFollowups,
      token,
      "/followups?status=open&per_page=1",
    ),
    maybePage<unknown>(
      access.canViewFollowups,
      token,
      "/followups?status=in_progress&per_page=1",
    ),
    access.canViewCompany
      ? getReport<{ summary: CompanyReportSummary }>(token, `/reports/company?${period}`)
      : Promise.resolve(null),
    access.canViewStaffActivity
      ? getReport<{ summary: StaffReportSummary; rows: StaffActivityRow[] }>(
          token,
          `/reports/staff?${period}&per_page=100`,
        )
      : Promise.resolve(null),
    maybePage<DataQualityFlag>(
      access.canViewDataQuality,
      token,
      "/data-quality-flags?status=open&per_page=5",
    ),
  ]);

  const summary = company?.summary;
  const staffSummary = toStaffSummary(staffActivity?.summary);

  return {
    period: { days, from, to, reportingDate: to },
    metrics: {
      totalFarmers: totalFarmers?.total ?? null,
      activeFarmers: activeFarmers?.total ?? null,
      totalFarms: totalFarms?.total ?? null,
      totalAnimals: totalAnimals?.total ?? null,
      activeAnimals: activeAnimals?.total ?? null,
      totalStaff: totalStaff?.total ?? null,
      activeStaff: activeStaff?.total ?? null,
      milkLitres: summary ? (toMilkSummary(summary.milk)?.totalLitres ?? null) : null,
      feedRecords: summary
        ? (toFeedSummary(summary.feed)?.recordsIncluded ?? null)
        : null,
      pendingFollowups:
        openFollowups && inProgressFollowups
          ? openFollowups.total + inProgressFollowups.total
          : null,
      openFlags: flags?.total ?? null,
    },
    periodMetrics: {
      farmersRegistered: summary?.farmers_registered_in_period ?? null,
      farmsCreated: summary?.farms_created_in_period ?? null,
      animalsRegistered: summary?.animals_registered_in_period ?? null,
    },
    milk: toMilkSummary(summary?.milk),
    feed: toFeedSummary(summary?.feed),
    staff:
      staffSummary && staffActivity
        ? {
            summary: staffSummary,
            rows: Array.isArray(staffActivity.rows) ? staffActivity.rows : [],
          }
        : null,
    flags: flags?.rows ?? null,
  };
}
