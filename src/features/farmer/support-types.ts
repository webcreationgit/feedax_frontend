export interface FarmerSupportCategory {
  id: number;
  name_ne: string;
  name_en: string | null;
  is_active: boolean;
}

export interface FarmerSupportMessage {
  id: number;
  sender_user_id: number | null;
  sender_name?: string | null;
  message: string;
  is_internal_note: boolean;
  created_at: string | null;
}

export interface FarmerSupportFeedback {
  id?: number;
  rating?: number | null;
  comments?: string | null;
}

export interface FarmerSupportTicket {
  id: number;
  ticket_number: string;
  subject: string;
  description: string;
  priority: string;
  status: string;
  category?: { id: number; name_ne: string; name_en: string | null } | null;
  resolution_summary?: string | null;
  resolved_at?: string | null;
  feedback?: FarmerSupportFeedback | null;
  created_at: string | null;
}
