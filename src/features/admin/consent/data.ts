import { cache } from "react";

import { loadAdminArray, loadAdminList, queryString } from "@/features/admin/data";
import type { AdminListResult } from "@/features/admin/types";

import type {
  AdminConsentType,
  AdminPrivacyRequest,
  AdminRetentionPolicy,
} from "./types";

export const loadConsentTypes = cache(
  (): Promise<AdminConsentType[]> =>
    loadAdminArray<AdminConsentType>("/consent-types"),
);

export function loadPrivacyRequests(
  page: number,
  status = "",
): Promise<AdminListResult<AdminPrivacyRequest>> {
  const query = queryString({ page, status, per_page: 20 });
  return loadAdminList<AdminPrivacyRequest>(`/privacy-requests?${query}`);
}

export const loadRetentionPolicies = cache(
  (): Promise<AdminRetentionPolicy[]> =>
    loadAdminArray<AdminRetentionPolicy>("/data-retention-policies"),
);
