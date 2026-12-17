export interface AdminFarmMilkRecord {
  id: number;
  farm_code: string | null;
  farm_name?: string | null;
  farmer?: { farmer_code: string; full_name: string } | null;
  production_date: string | null;
  session: string | null;
  entry_status: string | null;
  quantity_litres: number | null;
  fat_percentage: number | null;
  snf_percentage: number | null;
  quality_source: string | null;
  animals_milked: number | null;
  notes: string | null;
  verification_status: string | null;
  recorded_by: string | null;
}

export interface AdminAnimalMilkRecord {
  id: number;
  farm_code: string | null;
  farm_name?: string | null;
  farmer?: { farmer_code: string; full_name: string } | null;
  animal: { animal_code: string; animal_name: string | null } | null;
  production_date: string | null;
  session: string | null;
  entry_status: string | null;
  quantity_litres: number | null;
  fat_percentage: number | null;
  snf_percentage: number | null;
  quality_source: string | null;
  notes: string | null;
  verification_status: string | null;
  recorded_by: string | null;
}

export interface AdminMilkFilters {
  farmerCode?: string;
  farmCode?: string;
  from: string;
  to: string;
  session: string;
  status: string;
  animalCode: string;
}

export interface DailyConsolidatedMilkRow {
  key: string;
  production_date: string;
  farmer_code: string | null;
  farmer_name: string | null;
  farm_code: string | null;
  farm_name: string | null;
  animal_code: string | null;
  animal_name: string | null;
  morning_litres: number | null;
  evening_litres: number | null;
  total_litres: number;
  fat_percentage: number | null;
  snf_percentage: number | null;
  entry_status: string | null;
  recorded_by: string | null;
}

export interface MilkOverviewData {
  today_summary: {
    date: string;
    total_litres: number;
    morning_litres: number;
    evening_litres: number;
    animals_producing: number;
    avg_per_animal: number;
  };
  daily_animal_rows: DailyConsolidatedMilkRow[];
  animal_records: AdminAnimalMilkRecord[];
  farm_records: AdminFarmMilkRecord[];
  animal_comparison: Array<{
    animal_code: string;
    animal_name: string | null;
    farm_code: string | null;
    farm_name: string | null;
    total_litres: number;
    recorded_days: number;
    avg_per_day: number;
  }>;
  farm_comparison: Array<{
    farm_code: string;
    farm_name: string;
    farmer_name: string | null;
    total_litres: number;
    records: number;
  }>;
  low_production_animals: Array<{
    animal_code: string;
    animal_name: string | null;
    farm_code: string | null;
    farm_name: string | null;
    total_litres: number;
    recorded_days: number;
    avg_per_day: number;
  }>;
}

export interface MilkBucketRow {
  key: string;
  label?: string;
  start?: string;
  end?: string;
  total_litres: number;
  recorded_days: number;
  missing_days: number;
  has_data: boolean;
}

export interface MilkSessionRow {
  session: string;
  total_litres: number;
  recorded_days: number;
  missing_days: number;
  average_per_recorded_day: number | null;
}

export interface MilkAnimalComparisonRow {
  animal_code: string;
  animal_name: string | null;
  total_litres: number;
  records: number;
  days_with_data: number;
  average_per_recorded_day: number | null;
}
