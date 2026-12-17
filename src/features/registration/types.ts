export interface RegionOption {
  id: number;
  parent_id: number | null;
  level: "province" | "district" | "municipality" | "ward";
  name_ne: string;
  name_en: string | null;
}

export interface RegistrationStatus {
  farmer_code: string;
  full_name: string;
  status: "pending" | "active" | "suspended" | "inactive" | "closed";
  manual_mobile_verification_pending?: boolean;
  submitted_at: string | null;
  reviewed_at: string | null;
  reason: string | null;
  can_resubmit: boolean;
}
