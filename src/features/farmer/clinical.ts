import type {
  AdminCalvingRecord,
  AdminHealthRecord,
  AdminReproductiveRecord,
  AdminVaccination,
} from "@/features/admin/animals/types";
import { queryString } from "@/features/admin/data";
import type { AdminListResult } from "@/features/admin/types";
import { withAdminCountryQuery } from "@/lib/admin-country";
import { callLaravel, LaravelError } from "@/lib/auth/backend";
import { getSessionToken } from "@/lib/auth/session";

/** Aggregated clinical rows carry the animal they belong to. */
export interface FarmerHealthRecord extends AdminHealthRecord {
  animal_code: string | null;
}

export interface FarmerVaccination extends AdminVaccination {
  animal_code: string | null;
}

export interface FarmerReproductiveRecord extends AdminReproductiveRecord {
  animal_code: string | null;
}

export interface FarmerHealthOverview {
  summary: {
    animals: number;
    records: number;
    under_treatment?: number;
    due_vaccinations: number;
    upcoming_vaccinations?: number;
    upcoming_checkups: number;
  };
  records: FarmerHealthRecord[];
  due_vaccinations: FarmerVaccination[];
  upcoming_checkups: FarmerHealthRecord[];
}

export interface FarmerCalvingRecord extends AdminCalvingRecord {
  animal_code: string | null;
}

export interface FarmerReproductionOverview {
  summary: {
    animals: number;
    records: number;
    pregnant: number;
    in_heat?: number;
    upcoming_calvings?: number;
    inseminations: number;
    calvings: number;
  };
  records: FarmerReproductiveRecord[];
  pregnancies: FarmerReproductiveRecord[];
  recent_calvings?: FarmerCalvingRecord[];
}

export type FarmerOverviewResult<T> =
  | { status: "ok"; data: T; page: number; lastPage: number; total: number }
  | { status: "forbidden" }
  | { status: "unavailable" };

export interface FarmerHealthFilters {
  farmerCode?: string;
  farmCode?: string;
  animalCode: string;
  category: string;
  healthStatus?: string;
  page: number;
}

export interface FarmerReproductionFilters {
  farmerCode?: string;
  farmCode?: string;
  animalCode: string;
  eventType: string;
  pregnancyStatus?: string;
  page: number;
}

const PAGE_SIZE = 15;

async function loadOverview<T>(path: string): Promise<FarmerOverviewResult<T>> {
  const token = await getSessionToken();

  if (!token) return { status: "forbidden" };

  try {
    const { data, meta } = await callLaravel<T>(await withAdminCountryQuery(path), { token });

    if (data === null || typeof data !== "object" || Array.isArray(data)) {
      return { status: "unavailable" };
    }

    return {
      status: "ok",
      data,
      page: meta?.current_page ?? 1,
      lastPage: meta?.last_page ?? 1,
      total: meta?.total ?? 0,
    };
  } catch (error) {
    if (error instanceof LaravelError && error.status === 403) {
      return { status: "forbidden" };
    }

    return { status: "unavailable" };
  }
}

export function loadFarmerHealth(
  filters: FarmerHealthFilters,
): Promise<FarmerOverviewResult<FarmerHealthOverview>> {
  const query = queryString({
    farmer_code: filters.farmerCode,
    farm_code: filters.farmCode,
    animal_code: filters.animalCode,
    health_category: filters.category,
    health_status: filters.healthStatus,
    page: filters.page,
    per_page: PAGE_SIZE,
  });

  return loadOverview<FarmerHealthOverview>(`/animal-health/overview?${query}`);
}

export async function loadVaccinationOverview(filters: {
  status?: string;
  farmerCode?: string;
  farmCode?: string;
  animalCode?: string;
  q?: string;
  page?: number;
}): Promise<AdminListResult<FarmerVaccination>> {
  const token = await getSessionToken();
  if (!token) return { status: "forbidden" };

  const query = queryString({
    status: filters.status,
    farmer_code: filters.farmerCode,
    farm_code: filters.farmCode,
    animal_code: filters.animalCode,
    q: filters.q,
    page: filters.page ?? 1,
    per_page: 20,
  });

  try {
    const { data, meta } = await callLaravel<FarmerVaccination[]>(
      await withAdminCountryQuery(`/vaccinations?${query}`),
      { token },
    );
    const rows = Array.isArray(data) ? data : [];
    return {
      status: "ok",
      rows,
      total: meta?.total ?? rows.length,
      page: meta?.current_page ?? 1,
      lastPage: meta?.last_page ?? 1,
    };
  } catch (error) {
    if (error instanceof LaravelError && error.status === 403) {
      return { status: "forbidden" };
    }
    return { status: "unavailable" };
  }
}

export interface FarmerDeworming {
  id: number;
  product_name: string;
  administered_on: string | null;
  dose_quantity: number | null;
  dose_unit: string | null;
  administered_by: string | null;
  next_due_date: string | null;
  deworming_status: string | null;
  animal_code: string | null;
  animal_name: string | null;
  notes: string | null;
}

export async function loadDewormingOverview(filters: {
  status?: string;
  farmerCode?: string;
  farmCode?: string;
  animalCode?: string;
  page?: number;
}): Promise<AdminListResult<FarmerDeworming>> {
  const token = await getSessionToken();
  if (!token) return { status: "forbidden" };

  const query = queryString({
    status: filters.status,
    farmer_code: filters.farmerCode,
    farm_code: filters.farmCode,
    animal_code: filters.animalCode,
    page: filters.page ?? 1,
    per_page: 20,
  });

  try {
    const { data, meta } = await callLaravel<FarmerDeworming[]>(
      await withAdminCountryQuery(`/dewormings?${query}`),
      { token },
    );
    const rows = Array.isArray(data) ? data : [];
    return {
      status: "ok",
      rows,
      total: meta?.total ?? rows.length,
      page: meta?.current_page ?? 1,
      lastPage: meta?.last_page ?? 1,
    };
  } catch (error) {
    if (error instanceof LaravelError && error.status === 403) {
      return { status: "forbidden" };
    }
    return { status: "unavailable" };
  }
}

export function loadFarmerReproduction(
  filters: FarmerReproductionFilters,
): Promise<FarmerOverviewResult<FarmerReproductionOverview>> {
  const query = queryString({
    farmer_code: filters.farmerCode,
    farm_code: filters.farmCode,
    animal_code: filters.animalCode,
    event_type: filters.eventType,
    pregnancy_status: filters.pregnancyStatus,
    page: filters.page,
    per_page: PAGE_SIZE,
  });

  return loadOverview<FarmerReproductionOverview>(`/animal-reproduction/overview?${query}`);
}

export async function loadCalvingOverview(filters: {
  farmerCode?: string;
  farmCode?: string;
  animalCode?: string;
  outcome?: string;
  page?: number;
}): Promise<AdminListResult<AdminCalvingRecord>> {
  const token = await getSessionToken();
  if (!token) return { status: "forbidden" };

  const query = queryString({
    farmer_code: filters.farmerCode,
    farm_code: filters.farmCode,
    animal_code: filters.animalCode,
    outcome: filters.outcome,
    page: filters.page ?? 1,
    per_page: 20,
  });

  try {
    const { data, meta } = await callLaravel<AdminCalvingRecord[]>(
      `/calving-records?${query}`,
      { token },
    );
    const rows = Array.isArray(data) ? data : [];
    return {
      status: "ok",
      rows,
      total: meta?.total ?? rows.length,
      page: meta?.current_page ?? 1,
      lastPage: meta?.last_page ?? 1,
    };
  } catch (error) {
    if (error instanceof LaravelError && error.status === 403) {
      return { status: "forbidden" };
    }
    return { status: "unavailable" };
  }
}
