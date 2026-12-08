export interface AdminLoyaltyLevel {
  id: number;
  level_code: string;
  name_ne: string;
  name_en: string;
  rank_order: number;
  description_ne: string | null;
  description_en: string | null;
  is_active: boolean;
}

export interface AdminRecognition {
  id: number;
  recognition_type: string;
  title: string;
  description: string | null;
  has_media: boolean;
  publication_status: string;
  created_at: string | null;
}

export interface AdminBenefit {
  id: number;
  name_ne: string;
  name_en: string;
  benefit_type: string | null;
  description_ne: string | null;
  description_en: string | null;
  available_for: string | null;
  start_date: string | null;
  end_date: string | null;
  is_active: boolean;
}

