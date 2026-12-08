export interface AdminConsentType {
  id: number;
  slug: string;
  name_ne: string;
  name_en: string;
  description_ne: string | null;
  description_en: string | null;
  is_required: boolean;
  is_active: boolean;
  latest_version: {
    id: number;
    version: string | number;
    effective_from: string | null;
  } | null;
}

export interface AdminPrivacyRequest {
  id: number;
  farmer_id: number;
  farmer_code: string | null;
  request_type: string;
  description: string | null;
  status: string;
  resolution_notes: string | null;
  requested_at: string | null;
  resolved_at: string | null;
}

export interface AdminRetentionPolicy {
  id: number;
  entity_type: string;
  retention_days: number;
  action_after_expiry: string | null;
  is_active: boolean;
}
