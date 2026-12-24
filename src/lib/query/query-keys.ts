/**
 * Query key factories (qk-factory-pattern, qk-hierarchical-organization).
 *
 * Every key is an array whose tail carries exactly the variables the query
 * depends on (qk-include-dependencies), so two filter combinations never
 * share a cache entry. All parts are JSON-serializable (qk-serializable).
 *
 * Auth isolation is NOT encoded in keys: personalized data is protected by
 * `resetBrowserQueryClient()` on login/logout plus Laravel's per-token
 * authorization on every request.
 */

export interface NotificationListFilters {
  page: number;
  unreadOnly?: boolean;
}

export interface SentNotificationFilters {
  q: string;
  notificationType: string;
  page: number;
}

export interface AdminFarmerListFilters {
  q: string;
  membershipStatus: string;
  farmerType: string;
  page: number;
  countryCode?: string;
}

export interface FarmerAnimalListFilters {
  q: string;
  farmCode: string;
  animalType: string;
  animalStatus: string;
  page: number;
}

export const queryKeys = {
  admin: {
    /** All admin farmer-directory queries; invalidate this after a farmer change. */
    farmersRoot: ["admin", "farmers"] as const,
    farmers: (filters: AdminFarmerListFilters) =>
      ["admin", "farmers", "list", filters] as const,
    /** All admin notification queries; invalidate this to refresh the center. */
    notificationsRoot: ["admin", "notifications"] as const,
    notifications: (filters: NotificationListFilters) =>
      ["admin", "notifications", "inbox", filters] as const,
    sentRoot: ["admin", "notifications", "sent"] as const,
    sentNotifications: (filters: SentNotificationFilters) =>
      ["admin", "notifications", "sent", "list", filters] as const,
  },
  farmer: {
    /** All farmer animal queries; invalidate this after animal mutations. */
    animalsRoot: ["farmer", "animals"] as const,
    animals: (filters: FarmerAnimalListFilters) =>
      ["farmer", "animals", "list", filters] as const,
  },
} as const;
