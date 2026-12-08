export interface AdminUserDetail {
  id: number;
  name: string;
  mobile: string;
  email: string | null;
  preferred_language: "ne" | "en";
  status: "active" | "inactive" | "suspended" | null;
  mobile_verified_at: string | null;
  last_login_at: string | null;
  two_factor_enabled: boolean;
  roles: string[];
  permissions?: string[];
}

export interface UserSummaryStats {
  total: number;
  active: number;
  inactive: number;
  suspended: number;
  twoFactorEnabled: number;
}

export interface CreateUserInput {
  name: string;
  mobile: string;
  email?: string;
  password?: string;
  preferred_language?: "ne" | "en";
  roles: string[];
}

export interface UpdateUserInput {
  name?: string;
  email?: string | null;
  preferred_language?: "ne" | "en";
  status?: "active" | "inactive" | "suspended";
}

export interface ActionResponse<T = unknown> {
  success: boolean;
  message: string;
  data?: T;
  errors?: Record<string, string[]>;
}
