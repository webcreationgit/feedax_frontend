import { cache } from "react";

import {
  loadAdminArray,
  loadAdminItem,
  loadAdminList,
  queryString,
} from "@/features/admin/data";
import type { AdminListResult } from "@/features/admin/types";

import type {
  AdminAnimalBreed,
  AdminAnimalDetail,
  AdminAnimalFilters,
  AdminAnimalOwnershipHistory,
  AdminAnimalProfileSummary,
  AdminAnimalRow,
  AdminAnimalStatusHistory,
  AdminAnimalType,
  AdminCalvingRecord,
  AdminHealthRecord,
  AdminReproductiveRecord,
  AdminVaccination,
  AdminVaccinationSchedule,
} from "./types";

const PAGE_SIZE = 20;

export function loadAdminAnimals(
  filters: AdminAnimalFilters,
): Promise<AdminListResult<AdminAnimalRow>> {
  const query = queryString({
    q: filters.q,
    animal_type: filters.animalType,
    animal_status: filters.animalStatus,
    lactation_status: filters.lactationStatus ?? "",
    farm_code: filters.farmCode ?? "",
    gender: filters.gender,
    breed_id: filters.breedId,
    age_group: filters.ageGroup,
    page: filters.page,
    per_page: PAGE_SIZE,
  });

  return loadAdminList<AdminAnimalRow>(`/animals?${query}`);
}

export function loadAnimalDetail(code: string): Promise<AdminAnimalDetail | null> {
  return loadAdminItem<AdminAnimalDetail>(`/animals/${encodeURIComponent(code)}`);
}

export const loadAnimalTypes = cache((): Promise<AdminAnimalType[]> => {
  return loadAdminArray<AdminAnimalType>("/animal-types");
});

export const loadAnimalBreeds = cache((): Promise<AdminAnimalBreed[]> => {
  return loadAdminArray<AdminAnimalBreed>("/animal-breeds");
});

export const loadVaccinationSchedules = cache((): Promise<AdminVaccinationSchedule[]> =>
  loadAdminArray<AdminVaccinationSchedule>("/vaccination-schedules"),
);

export function loadAnimalHealthRecords(code: string): Promise<AdminHealthRecord[]> {
  return loadAdminArray<AdminHealthRecord>(
    `/animals/${encodeURIComponent(code)}/health-records`,
  );
}

export function loadAnimalVaccinations(code: string): Promise<AdminVaccination[]> {
  return loadAdminArray<AdminVaccination>(
    `/animals/${encodeURIComponent(code)}/vaccinations`,
  );
}

export function loadAnimalReproductiveRecords(
  code: string,
): Promise<AdminReproductiveRecord[]> {
  return loadAdminArray<AdminReproductiveRecord>(
    `/animals/${encodeURIComponent(code)}/reproductive-records`,
  );
}

export function loadAnimalCalvingRecords(code: string): Promise<AdminCalvingRecord[]> {
  return loadAdminArray<AdminCalvingRecord>(
    `/animals/${encodeURIComponent(code)}/calving-records`,
  );
}

export function loadAnimalStatusHistory(
  code: string,
): Promise<AdminAnimalStatusHistory[]> {
  return loadAdminArray<AdminAnimalStatusHistory>(
    `/animals/${encodeURIComponent(code)}/status-history`,
  );
}

export function loadAnimalOwnershipHistory(
  code: string,
): Promise<AdminAnimalOwnershipHistory[]> {
  return loadAdminArray<AdminAnimalOwnershipHistory>(
    `/animals/${encodeURIComponent(code)}/ownership-history`,
  );
}

export function loadAnimalProfileSummary(
  code: string,
): Promise<AdminAnimalProfileSummary | null> {
  return loadAdminItem<AdminAnimalProfileSummary>(
    `/animals/${encodeURIComponent(code)}/profile-summary`,
  );
}
