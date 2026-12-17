export interface AdminSupportCategory {
  id: number;
  name_ne: string;
  name_en: string;
  default_department: string | null;
  is_active: boolean;
}

export interface AdminSupportMessage {
  id: number;
  ticket_id: number;
  sender_user_id: number | null;
  sender_name: string | null;
  message: string;
  is_internal_note: boolean;
  created_at: string | null;
}

export interface AdminSupportTicket {
  id: number;
  ticket_number: string | null;
  farmer_id: number;
  farmer_code: string | null;
  category: AdminSupportCategory | null;
  channel: string | null;
  subject: string;
  description: string | null;
  priority: string;
  status: string;
  assigned_to_user_id: number | null;
  resolved_at: string | null;
  closed_at: string | null;
  resolution_summary: string | null;
  messages?: AdminSupportMessage[];
  created_at: string | null;
}

export interface AdminSupportFilters {
  q: string;
  status: string;
  priority: string;
  categoryId?: string;
  assigneeUserId?: string;
  overdueOnly?: boolean;
  page: number;
}
