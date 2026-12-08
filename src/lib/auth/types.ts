export type PreferredLanguage = "ne" | "en";

/** User data safe to render in the browser. Tokens and contact details are excluded. */
export interface AuthUser {
  id: number;
  name: string;
  roles: string[];
  permissions: string[];
  preferredLanguage: PreferredLanguage;
  twoFactorEnabled: boolean;
  /** The farmer profile this account owns, when it has one. */
  farmerCode: string | null;
}

export interface AuthenticatedResponse {
  status: "authenticated";
  user: AuthUser;
  redirectTo: string;
}

export interface TwoFactorChallengeResponse {
  status: "two_factor_required";
  challengeToken: string;
}

export type AuthResponse = AuthenticatedResponse | TwoFactorChallengeResponse;

export interface AuthErrorResponse {
  message: string;
  errors?: Record<string, string[]>;
  retryAfterSeconds?: number;
}

export type SessionLookup =
  | { status: "authenticated"; user: AuthUser }
  | { status: "anonymous" }
  | { status: "expired" }
  | { status: "forbidden" };
