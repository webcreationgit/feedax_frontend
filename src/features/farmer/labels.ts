import { useSyncExternalStore } from "react";

import type { BadgeTone } from "@/components/ui/badge";
import type { TranslationKey } from "@/lib/i18n";

type Translate = (key: TranslationKey) => string;

const farmerMappings = {
  animalStatus: {
    active: "farmer.panel.animalStatus.active",
    sold: "farmer.panel.animalStatus.sold",
    dead: "farmer.panel.animalStatus.dead",
    deceased: "farmer.panel.animalStatus.dead",
    inactive: "farmer.panel.animalStatus.inactive",
    transferred: "farmer.panel.animalStatus.transferred",
    missing: "farmer.panel.animalStatus.missing",
    retired: "farmer.panel.animalStatus.retired",
  },
  gender: {
    female: "farmer.animals.female",
    male: "farmer.animals.male",
    unknown: "farmer.animals.unknown",
  },
  lactation: {
    lactating: "farmer.animals.lactation.lactating",
    dry: "farmer.animals.lactation.dry",
    heifer: "farmer.animals.lactation.heifer",
    calf: "farmer.animals.lactation.calf",
    unknown: "farmer.animals.lactation.unknown",
  },
  calvingOutcome: {
    live_birth: "farmer.animals.calving.live_birth",
    stillbirth: "farmer.animals.calving.stillbirth",
    other: "farmer.animals.calving.other",
  },
  healthCategory: {
    illness: "farmer.health.category.illness",
    injury: "farmer.health.category.injury",
    checkup: "farmer.health.category.checkup",
    treatment: "farmer.health.category.treatment",
    deworming: "farmer.health.category.deworming",
    other: "farmer.health.category.other",
  },
  healthStatus: {
    under_treatment: "farmer.panel.health.status.under_treatment",
    recovering: "farmer.panel.health.status.recovering",
    recovered: "farmer.panel.health.status.recovered",
    follow_up_required: "farmer.panel.health.status.follow_up_required",
    chronic: "farmer.panel.health.status.chronic",
  },
  reproductionEvent: {
    heat: "farmer.reproduction.event.heat",
    insemination: "farmer.reproduction.event.insemination",
    natural_service: "farmer.reproduction.event.natural_service",
    pregnancy_confirmed: "farmer.reproduction.event.pregnancy_confirmed",
    pregnancy_loss: "farmer.reproduction.event.pregnancy_loss",
    dry_off: "farmer.reproduction.event.dry_off",
  },
  pregnancyStatus: {
    open: "farmer.reproduction.status.open",
    pregnant: "farmer.reproduction.status.pregnant",
    calved: "farmer.reproduction.status.calved",
    lost: "farmer.reproduction.status.lost",
    unknown: "farmer.reproduction.status.unknown",
  },
  milkStatus: {
    recorded: "farmer.panel.milk.status.recorded",
    zero: "farmer.panel.milk.status.zero",
    not_milked: "farmer.panel.milk.status.not_milked",
    dry: "farmer.panel.milk.status.dry",
    sick: "farmer.panel.milk.status.sick",
  },
  feedingScope: {
    farm: "farmer.panel.scope.wholeFarm",
    animal: "farmer.panel.scope.singleAnimal",
    group: "farmer.panel.scope.animalGroup",
  },
} as const satisfies Record<string, Record<string, TranslationKey>>;

/** Translates farmer-facing enum values with safe human-readable fallback. */
export function farmerEnumLabel(
  t: Translate,
  group: keyof typeof farmerMappings,
  value: string | null | undefined,
): string {
  if (!value) return "—";
  const dict = farmerMappings[group] as Record<string, TranslationKey>;
  const key = dict[value];
  return key ? t(key) : value.replace(/_/g, " ");
}

/** Maps common farmer-facing status enums to badge tones. */
export function farmerStatusTone(value: string | null | undefined): BadgeTone {
  switch (value) {
    case "active":
    case "recovered":
    case "recorded":
    case "completed":
    case "calved":
      return "success";
    case "pregnant":
    case "recovering":
    case "scheduled":
    case "upcoming":
    case "zero":
      return "info";
    case "under_treatment":
    case "follow_up_required":
    case "overdue":
    case "sick":
    case "dry":
      return "warning";
    case "dead":
    case "lost":
    case "pregnancy_loss":
      return "danger";
    default:
      return "neutral";
  }
}

export const FARM_PREFERENCE_STORAGE_KEY = "feedax:farmerPreferredFarm";
const FARM_PREFERENCE_EVENT = "feedax:farmerPreferredFarmChange";

/** Reads the last selected farm code for farmer forms safely on the client. */
export function readPreferredFarmerFarm(): string {
  if (typeof window === "undefined") return "";
  try {
    return window.localStorage.getItem(FARM_PREFERENCE_STORAGE_KEY) ?? "";
  } catch {
    return "";
  }
}

/** Stores the recently used farm code cleanly for farmer activity forms. */
export function savePreferredFarmerFarm(farmCode: string): void {
  if (typeof window === "undefined" || !farmCode) return;
  try {
    window.localStorage.setItem(FARM_PREFERENCE_STORAGE_KEY, farmCode);
    window.dispatchEvent(new Event(FARM_PREFERENCE_EVENT));
  } catch {
    // Ignore storage quota / private mode failures.
  }
}

function subscribeFarmPreference(onStoreChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("storage", onStoreChange);
  window.addEventListener(FARM_PREFERENCE_EVENT, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener(FARM_PREFERENCE_EVENT, onStoreChange);
  };
}

/** Subscribes to stored preferred farm code with hydration-safe SSR snapshot. */
export function usePreferredFarmerFarm(): string {
  return useSyncExternalStore(
    subscribeFarmPreference,
    readPreferredFarmerFarm,
    () => "",
  );
}
