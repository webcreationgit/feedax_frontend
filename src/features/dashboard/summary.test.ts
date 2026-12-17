import { describe, expect, it } from "vitest";

import { farmerTotals } from "./summary";
import type { FarmerFarmSummary } from "./types";

const farm = (overrides: Partial<FarmerFarmSummary> = {}): FarmerFarmSummary => ({
  farm: {
    farm_code: "FRM-2026-ABC123",
    farm_name: "Test farm",
    farm_type: "dairy",
    farm_status: "active",
    owner: null,
  },
  animals: null,
  milk: null,
  feed: null,
  ...overrides,
});

describe("farmerTotals", () => {
  it("returns zeroes when there are no farms", () => {
    expect(farmerTotals([])).toEqual({
      farms: 0,
      animals: 0,
      milkLitres: 0,
      feedingRecords: 0,
    });
  });

  it("sums only available backend summaries", () => {
    const totals = farmerTotals([
      farm({
        animals: {
          total_animals: 4,
          by_status: {},
          by_type: {},
          animals_with_active_qr: 0,
          active_group_memberships: 0,
        },
        milk: {
          from: "2026-11-24",
          to: "2026-11-30",
          period_days: 7,
          total_litres: 12.5,
          recorded_days: 5,
          missing_days: 2,
          average_per_recorded_day: 2.5,
        },
        feed: {
          from: "2026-11-24",
          to: "2026-11-30",
          period_days: 7,
          groups: [
            {
              feeding_scope: "farm",
              base_unit: "kg",
              total_quantity: 21,
              total_quantity_per_day: 3,
              record_count: 2,
            },
          ],
          excluded_records: 0,
        },
      }),
      farm({
        animals: {
          total_animals: 2,
          by_status: {},
          by_type: {},
          animals_with_active_qr: 1,
          active_group_memberships: 0,
        },
        milk: {
          from: "2026-11-24",
          to: "2026-11-30",
          period_days: 7,
          total_litres: 0,
          recorded_days: 0,
          missing_days: 7,
          average_per_recorded_day: null,
        },
        feed: {
          from: "2026-11-24",
          to: "2026-11-30",
          period_days: 7,
          groups: [],
          excluded_records: 0,
        },
      }),
    ]);

    expect(totals).toEqual({
      farms: 2,
      animals: 6,
      milkLitres: 12.5,
      feedingRecords: 2,
    });
  });

  it("keeps totals unavailable when one farm summary failed", () => {
    expect(farmerTotals([farm(), farm()])).toEqual({
      farms: 2,
      animals: null,
      milkLitres: null,
      feedingRecords: null,
    });
  });
});
