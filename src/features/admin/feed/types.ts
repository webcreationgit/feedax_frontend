export interface AdminFeedCategory {
  id: number;
  name_ne: string;
  name_en: string;
  kind: string | null;
  is_active: boolean;
}

export interface AdminBrand {
  id: number;
  brand_name: string;
  brand_type: string | null;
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
}

export interface AdminFeedProduct {
  id: number;
  product_name: string;
  product_name_ne: string | null;
  brand: { id: number; brand_name: string; brand_type: string | null } | null;
  category: { id: number; name_ne: string; name_en: string; kind: string | null } | null;
  is_feedax_product: boolean;
  standard_unit: AdminMeasurementUnit | null;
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
    record_count: number;
    total_daily: number;
  }>;
}

export interface AdminFeedFilters {
  q: string;
  page: number;
  farmerCode?: string;
  farmCode?: string;
  animalCode?: string;
  ongoing?: string;
}
