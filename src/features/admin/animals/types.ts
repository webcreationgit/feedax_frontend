export interface AdminAnimalType {
  id: number;
  code: string;
  name_ne: string;
  name_en: string | null;
  display_name: string;
  is_active: boolean;
  animals_count?: number;
  breeds_count?: number;
}

export interface AdminAnimalBreed {
  id: number;
  animal_type: string | null;
  animal_type_name?: string | null;
  animals_count?: number;
  name_ne: string;
  name_en: string;
  display_name: string;
  is_active: boolean;
}

export interface AdminAnimalRow {
  animal_code: string;
  animal_name: string | null;
  ear_tag_number: string | null;
  has_photo?: boolean;
  animal_type: string | null;
  animal_type_name?: string | null;
  animal_type_other?: string | null;
  gender: string | null;
  date_of_birth: string | null;
  approximate_age_months: number | null;
  age_is_estimated: boolean | null;
  animal_status: string | null;
  lactation_status: string | null;
  registration_date: string | null;
  farm: {
    farm_code: string;
    farm_name: string;
    owner_farmer_code: string | null;
  } | null;
  breed: AdminAnimalBreed | null;
  active_qr_code: {
    id: number;
    qr_identifier: string;
    status: string;
    issued_at: string | null;
  } | null;
}

export interface AdminAnimalDetail extends AdminAnimalRow {
  acquisition_date: string | null;
  acquisition_type: string | null;
  notes: string | null;
  dam: { animal_code: string; animal_name: string | null } | null;
  created_at: string | null;
  updated_at: string | null;
}

export interface AdminAnimalGroupMember {
  id: number;
  start_date: string | null;
  end_date: string | null;
  is_active: boolean;
  animal: {
    animal_code: string;
    animal_name: string | null;
    animal_type: string | null;
    animal_status: string | null;
  } | null;
}

export interface AdminAnimalGroup {
  id: number;
  group_name: string;
  description: string | null;
  is_active: boolean;
  farm_code: string | null;
  members: AdminAnimalGroupMember[];
}

export interface AdminHealthRecord {
  id: number;
  animal_code?: string | null;
  animal_name?: string | null;
  farm?: {
    farm_code: string;
    farm_name: string;
    farmer?: { farmer_code: string; full_name: string } | null;
  } | null;
  record_date: string | null;
  health_category: string | null;
  record_kind?: string | null;
  feed_product?: { id: number; product_name: string; product_name_ne?: string | null; approved_usage?: string | null } | null;
  quantity?: number | null;
  measurement_unit?: { id: number; unit_symbol: string } | null;
  health_status?: string | null;
  symptoms_observed: string | null;
  diagnosis: string | null;
  treatment: string | null;
  medicine_name: string | null;
  veterinarian_name: string | null;
  veterinarian_contact?: string | null;
  next_checkup_date: string | null;
  notes: string | null;
  verification_status: string | null;
  recorded_by?: string | null;
}

export interface AdminVaccinationSchedule {
  id: number;
  vaccine_name: string;
  interval_days: number;
  is_active: boolean;
}

export interface AdminVaccination {
  id: number;
  animal_code?: string | null;
  animal_name?: string | null;
  farm?: {
    farm_code: string;
    farm_name: string;
    farmer?: { farmer_code: string; full_name: string } | null;
  } | null;
  vaccine_name: string;
  vaccination_date: string | null;
  next_due_date: string | null;
  is_due: boolean;
  vaccination_status?: "completed" | "overdue" | "upcoming" | "scheduled";
  batch_number: string | null;
  administered_by: string | null;
  notes: string | null;
  recorded_by?: string | null;
  revision_count?: number | null;
  data_source?: string | null;
}

export interface AdminReproductiveRecord {
  id: number;
  animal_code?: string | null;
  animal_name?: string | null;
  farm?: {
    farm_code: string;
    farm_name: string;
    farmer?: { farmer_code: string; full_name: string } | null;
  } | null;
  event_type: string | null;
  event_date: string | null;
  breeding_reference_id?: number | null;
  semen_or_bull_details: string | null;
  technician_name: string | null;
  outcome: string | null;
  expected_calving_date?: string | null;
  pregnancy_status?: string | null;
  notes: string | null;
  recorded_by?: string | null;
}

export interface AdminCalvingRecord {
  id: number;
  animal_code?: string | null;
  animal_name?: string | null;
  farm?: {
    farm_code: string;
    farm_name: string;
    farmer?: { farmer_code: string; full_name: string } | null;
  } | null;
  mother_animal?: {
    animal_code: string;
    animal_name: string | null;
    farm?: {
      farm_code: string;
      farm_name: string;
      farmer?: { farmer_code: string; full_name: string } | null;
    } | null;
  } | null;
  calving_date: string | null;
  calving_number: number | null;
  calving_type: string | null;
  outcome: string | null;
  calf_gender?: string | null;
  calf_health_condition?: string | null;
  calf_details?: string | null;
  complications: string | null;
  calf: { animal_code: string; animal_name: string | null } | null;
  recorded_by?: string | null;
}

export interface AdminAnimalMilkSummaryItem {
  id: number;
  production_date: string | null;
  session: string | null;
  entry_status: string | null;
  quantity_litres: number | null;
  fat_percentage: number | null;
  snf_percentage: number | null;
  notes: string | null;
  recorded_by: string | null;
}

export interface AdminAnimalProfileSummary {
  animal: AdminAnimalDetail;
  status: {
    current: string | null;
    history: AdminAnimalStatusHistory[];
  };
  ownership: {
    current_farm: {
      farm_code: string;
      farm_name: string;
      farmer?: { farmer_code: string; full_name: string } | null;
    } | null;
    history: AdminAnimalOwnershipHistory[];
  };
  milk: {
    total_litres?: number;
    recorded_days?: number;
    missing_days?: number;
    average_per_recorded_day?: number | null;
    recent?: AdminAnimalMilkSummaryItem[];
  };
  feed_records?: Array<{
    id: number;
    farm_code: string | null;
    farm_name?: string | null;
    feeding_scope: string | null;
    animal_group?: { id: number; group_name: string } | null;
    product?: { id: number; product_name: string } | null;
    feed_name_snapshot: string;
    category?: { id: number; name_ne: string; name_en: string } | null;
    quantity: number;
    measurement_unit?: { id: number; unit_symbol: string } | null;
    quantity_period: string | null;
    feeds_per_day: number | null;
    quantity_per_day_base: number | null;
    base_unit: string | null;
    start_date: string | null;
    end_date: string | null;
    notes: string | null;
    recorded_by: string | null;
  }>;
  groups: Array<{
    id: number;
    group_name: string;
    start_date: string | null;
  }>;
}

export interface AdminAnimalStatusHistory {
  id: number;
  previous_status: string | null;
  new_status: string;
  effective_date: string | null;
  reason: string | null;
  changed_by?: string | null;
}

export interface AdminAnimalOwnershipHistory {
  id: number;
  previous_farm?: { farm_code: string; farm_name: string } | null;
  new_farm?: { farm_code: string; farm_name: string } | null;
  transfer_date: string | null;
  transfer_type: string | null;
  reason: string | null;
  recorded_by?: string | null;
}

export interface AdminAnimalFilters {
  q: string;
  animalType: string;
  animalStatus: string;
  gender: string;
  breedId?: string;
  ageGroup?: string;
  farmCode?: string;
  lactationStatus?: string;
  page: number;
}
