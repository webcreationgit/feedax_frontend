export interface AdminVisitRow {
  id: number;
  visit_date: string | null;
  visit_type: string | null;
  status: string | null;
  purpose: string | null;
  observations: string | null;
  recommendations: string | null;
  next_followup_date: string | null;
  farmer: { farmer_code: string; full_name: string } | null;
  farm: { farm_code: string; farm_name: string } | null;
  staff: { id: number; employee_code: string; name: string | null } | null;
  created_at: string | null;
}

export interface AdminVisitFilters {
  q: string;
  status: string;
  visitType: string;
  staffId?: string;
  farmerCode?: string;
  farmCode?: string;
  from?: string;
  to?: string;
  page: number;
}
