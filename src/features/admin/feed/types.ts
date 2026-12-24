export interface AdminFeedCategory {
  id: number;
  product_type?: "feed" | "supplement" | "forage";
  name_ne: string;
  name_en: string;
  kind: string | null;
  description?: string | null;
  display_order?: number;
  is_active: boolean;
}

export interface AdminBrand {
  id: number;
  brand_name: string;
  brand_type: string | null;
  description?: string | null;
  country_codes?: string[];
  is_active: boolean;
}

export interface AdminMeasurementUnit {
  id: number;
  unit_name_ne: string;
  unit_name_en: string;
  unit_symbol: string;
  unit_type: string | null;
  base_unit: { id: number; unit_symbol: string } | null;
  conversion_to_base: number | null;
  is_active?: boolean;
}

export interface AdminFeedProduct {
  id: number;
  product_type?: "feed" | "supplement" | "forage";
  product_name: string;
  product_name_ne: string | null;
  product_code?: string | null;
  applicable_species?: string[] | null;
  country_codes?: string[] | null;
  reference_prices?: Record<string, { amount?: number | string; basis?: string }> | null;
  approved_usage?: string | null;
  packaging_info?: string | null;
  package_type?: string | null;
  display_order?: number | null;
  image_path?: string | null;
  brand: { id: number; brand_name: string; brand_type: string | null } | null;
  category: { id: number; name_ne: string; name_en: string; kind: string | null } | null;
  is_feedax_product: boolean;
  standard_unit: AdminMeasurementUnit | null;
  compatible_unit_ids?: number[] | null;
  pack_size: number | null;
  pack_unit: AdminMeasurementUnit | null;
  description_ne: string | null;
  description_en: string | null;
  approval_status: string | null;
  is_active: boolean;
}

export interface AdminFeedRecord {
  id: number;
  farm_code: string | null;
  farm_name?: string | null;
  farmer?: { farmer_code: string; full_name: string } | null;
  feeding_scope: string | null;
  animal: { animal_code: string; animal_name: string | null } | null;
  animal_group: { id: number; group_name: string } | null;
  product: { id: number; product_name: string } | null;
  feed_name_snapshot: string;
  category: { id: number; name_ne: string; name_en: string } | null;
  brand: { id: number; brand_name: string; brand_type: string | null } | null;
  quantity: number;
  measurement_unit: { id: number; unit_symbol: string; unit_type: string | null } | null;
  quantity_period: string | null;
  feeds_per_day: number | null;
  animals_covered: number | null;
  quantity_per_day_base: number | null;
  base_unit: string | null;
  start_date: string | null;
  end_date: string | null;
  change_reason: string | null;
  notes: string | null;
  recorded_by: string | null;
}

export interface AdminFeedOverviewSummary {
  total_records: number;
  ongoing_records: number;
  animals_receiving_feed: number;
  farms_using_feed: number;
  product_usage: Array<{
    feed_name: string;
    unit?: string;
    record_count: number;
    total_daily: number;
  }>;
}

export interface AdminFeedSupplementUsage {
  id: number;
  record_date: string | null;
  farm_code: string | null;
  farm_name: string | null;
  animal: { animal_code: string; animal_name: string | null } | null;
  product: { id: number; product_name: string; product_name_ne: string | null } | null;
  product_name: string | null;
  quantity: number | null;
  measurement_unit: { id: number; unit_symbol: string } | null;
  notes: string | null;
}

export interface AdminFeedFilters {
  q: string;
  page: number;
  farmerCode?: string;
  farmCode?: string;
  animalCode?: string;
  categoryGroup?: string;
  ongoing?: string;
  isFeedaxProduct?: boolean;
  isActive?: boolean;
}
