import type { AdminFeedProduct, AdminMeasurementUnit } from "@/features/admin/feed/types";

export function compatibleUnitsForProduct(
  product: AdminFeedProduct | undefined,
  units: AdminMeasurementUnit[],
): AdminMeasurementUnit[] {
  if (!product) return units;
  const explicit = (product.compatible_unit_ids ?? []).filter((id) => id > 0);
  if (explicit.length > 0) {
    const allowed = new Set(explicit);
    if (product.standard_unit?.id) allowed.add(product.standard_unit.id);
    return units.filter((unit) => allowed.has(unit.id));
  }
  const type = product.standard_unit?.unit_type;
  if (!type) {
    return product.standard_unit
      ? units.filter((unit) => unit.id === product.standard_unit?.id)
      : units;
  }
  return units.filter((unit) => unit.unit_type === type);
}
