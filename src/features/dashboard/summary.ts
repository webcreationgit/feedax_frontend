import type { FarmerFarmSummary } from "./types";

export interface FarmerTotals {
  farms: number;
  animals: number | null;
  milkLitres: number | null;
  feedingRecords: number | null;
}

/** Aggregate backend summaries without presenting missing sections as zero. */
export function farmerTotals(farms: FarmerFarmSummary[]): FarmerTotals {
  const hasFarms = farms.length > 0;
  const animalsAvailable = farms.every((row) => row.animals !== null);
  const milkAvailable = farms.every((row) => row.milk !== null);
  const feedAvailable = farms.every((row) => row.feed !== null);

  return {
    farms: farms.length,
    animals:
      hasFarms && !animalsAvailable
        ? null
        : farms.reduce((sum, row) => sum + (row.animals?.total_animals ?? 0), 0),
    milkLitres:
      hasFarms && !milkAvailable
        ? null
        : farms.reduce((sum, row) => sum + (row.milk?.total_litres ?? 0), 0),
    feedingRecords:
      hasFarms && !feedAvailable
        ? null
        : farms.reduce(
            (sum, row) =>
              sum +
              (row.feed?.groups.reduce(
                (groupSum, group) => groupSum + group.record_count,
                0,
              ) ?? 0),
            0,
          ),
  };
}
