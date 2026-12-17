export interface AdminFollowUpRow {
  id: number;
  title: string;
  description: string | null;
  due_date: string | null;
  priority: string | null;
  status: string | null;
  is_overdue: boolean;
  completed_at: string | null;
  completion_notes: string | null;
  farmer: { farmer_code: string; full_name: string } | null;
  farm: { farm_code: string; farm_name: string } | null;
  assigned_staff: { id: number; employee_code: string; name: string | null } | null;
  created_by: { name: string | null } | null;
  related_visit_id: number | null;
  created_at: string | null;
}

export interface AdminFollowUpFilters {
  q: string;
  status: string;
  priority: string;
  staffId?: string;
  farmerCode?: string;
  overdueOnly?: boolean;
  page: number;
}
