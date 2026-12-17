/** Serializable admin directory rows passed from Server Components to views. */

export interface AdminRegion {
  id: number;
  parent_id?: number | null;
  code?: string | null;
  name_ne: string;
  name_en: string;
  level: string;
}

export interface AdminAddress {
  id?: number;
  address_type?: string | null;
  ward_number?: number | null;
  tole_or_village: string | null;
  address_details: string | null;
  is_primary: boolean;
  region: AdminRegion | null;
}

export interface AdminFarmerRow {
  farmer_code: string;
  full_name: string;
  mobile: string;
  has_photo?: boolean;
  primary_user?: { id: number; name: string | null; mobile_verified?: boolean } | null;
  registration_source?: string | null;
  preferred_language?: string | null;
  farms_count?: number;
  membership_status: string | null;
  farmer_type: string | null;
  registration_date: string | null;
  addresses: AdminAddress[];
}

export interface AdminFarmRow {
  farm_code: string;
  farm_name: string;
  farm_type: string | null;
  farm_status: string | null;
  livestock_capacity: number | null;
  land_area?: number | null;
  land_area_unit?: string | null;
  animals_count?: number;
  contact_person?: string | null;
  contact_phone?: string | null;
  owner: { farmer_code: string; full_name: string; mobile: string } | null;
  address: AdminAddress | null;
}

export interface AdminStaffRow {
  id: number;
  employee_code: string;
  department: string | null;
  designation: string | null;
  employment_status: string | null;
  user: { id: number; name: string; mobile: string; email: string | null } | null;
  supervisor: { id: number; employee_code: string } | null;
  region: AdminRegion | null;
}

export interface AdminUserRow {
  id: number;
  name: string;
  mobile: string;
  email: string | null;
  status: string | null;
  roles: string[];
  last_login_at: string | null;
  two_factor_enabled: boolean;
}

export interface AdminQualityFlagRow {
  id: number;
  entity_type: string;
  entity_id: number;
  flag_type: string;
  severity: string;
  description: string | null;
  status: string;
  created_at: string | null;
}

export type AdminListResult<T> =
  | {
      status: "ok";
      rows: T[];
      total: number;
      page: number;
      lastPage: number;
      unreadCount?: number;
    }
  | { status: "forbidden" }
  | { status: "unavailable" };

export interface AdminActionResult<T = unknown> {
  success: boolean;
  message: string;
  errors?: Record<string, string[]>;
  data?: T;
}

export interface AdminFarmerDetail extends AdminFarmerRow {
  alternate_mobile: string | null;
  email: string | null;
  preferred_language?: string | null;
  registration_source: string | null;
  has_login: boolean;
  current_feed_brand: {
    id: number;
    brand_name: string;
    brand_type: string | null;
  } | null;
  notes?: string | null;
  created_at: string | null;
  updated_at: string | null;
}

export interface AdminMembershipHistoryRow {
  id: number;
  previous_status?: string | null;
  old_status?: string | null;
  new_status: string;
  reason: string | null;
  changed_at: string | null;
  changed_by?: { id?: number; name: string } | null;
}

export interface AdminFarmerAssignmentRow {
  id: number;
  assignment_type?: string | null;
  status?: string | null;
  start_date?: string | null;
  end_date?: string | null;
  remarks?: string | null;
  role_on_farmer?: string | null;
  assigned_from?: string | null;
  assigned_to?: string | null;
  is_active?: boolean;
  staff?: {
    id: number;
    employee_code: string;
    name?: string | null;
    user?: { name: string } | null;
  } | null;
}

export interface AdminFarmDetail extends AdminFarmRow {
  shed_environment_id?: number | null;
  milk_recording_mode: string | null;
  established_date: string | null;
  notes: string | null;
  created_at: string | null;
  updated_at: string | null;
}

export interface AdminStaffDetail extends AdminStaffRow {
  joining_date: string | null;
  created_at: string | null;
}

export interface AdminRecordRevision {
  id: number;
  entity_type: string;
  entity_id: number;
  old_values: Record<string, unknown> | null;
  new_values: Record<string, unknown> | null;
  reason: string | null;
  status: string;
  requested_by_user_id: number | null;
  approved_by_user_id: number | null;
  requested_at: string | null;
  decided_at: string | null;
}
