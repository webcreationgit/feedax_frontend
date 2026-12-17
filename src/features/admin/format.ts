import type { Locale } from "@/lib/i18n/config";

import type { AdminAddress, AdminRegion } from "./types";

export function adminRegionName(
  region: AdminRegion | null | undefined,
  locale: Locale,
): string {
  if (!region) return "";

  return locale === "ne" ? region.name_ne : region.name_en;
}

export function primaryAddress(addresses: AdminAddress[]): AdminAddress | null {
  return addresses.find((address) => address.is_primary) ?? addresses[0] ?? null;
}

export function adminAddressLabel(
  address: AdminAddress | null | undefined,
  locale: Locale,
): string {
  if (!address) return "";

  const wardLabel = address.ward_number
    ? locale === "ne"
      ? `वडा नं. ${address.ward_number}`
      : `Ward ${address.ward_number}`
    : "";

  return [address.tole_or_village, wardLabel, adminRegionName(address.region, locale)]
    .filter((part): part is string => Boolean(part))
    .join(", ");
}

/** Makes backend snake_case identifiers readable without inventing labels. */
export function humanizeCode(value: string): string {
  return value
    .split("_")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}
