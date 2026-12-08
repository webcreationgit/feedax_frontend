import { cache } from "react";

import { callLaravel } from "@/lib/auth/backend";
import { getSessionToken } from "@/lib/auth/session";

export interface HeaderNotificationItem {
  id: number;
  title: string;
  message: string;
  readAt: string | null;
  createdAt: string | null;
}

export interface HeaderNotificationSummary {
  /** False when Laravel refused or could not answer; the UI says so explicitly. */
  available: boolean;
  unread: number;
  items: HeaderNotificationItem[];
}

interface LaravelNotification {
  id?: unknown;
  title?: unknown;
  message?: unknown;
  read_at?: unknown;
  created_at?: unknown;
}

function readString(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function readIsoDate(value: unknown): string | null {
  return typeof value === "string" && value.length > 0 ? value : null;
}

function toNotification(value: LaravelNotification): HeaderNotificationItem | null {
  if (!Number.isInteger(value.id)) return null;

  return {
    id: value.id as number,
    title: readString(value.title),
    message: readString(value.message),
    readAt: readIsoDate(value.read_at),
    createdAt: readIsoDate(value.created_at),
  };
}

/**
 * Small server read used by the admin header. Wrapped in React cache() so
 * parallel reads in the same server render share one backend request pair.
 */
export const loadHeaderNotifications = cache(
  async (): Promise<HeaderNotificationSummary> => {
    const token = await getSessionToken();

    if (!token) {
      return { available: false, unread: 0, items: [] };
    }

    try {
      // The count rides along in the list's meta, so the shell makes one call
      // for the bell instead of two on every admin page.
      const list = await callLaravel<LaravelNotification[]>("/notifications?per_page=5", {
        token,
      });

      const items = Array.isArray(list.data)
        ? list.data
            .map(toNotification)
            .filter((item): item is HeaderNotificationItem => item !== null)
        : [];

      const unread = list.meta?.unread_count;

      return {
        available: true,
        unread: typeof unread === "number" && unread >= 0 ? unread : 0,
        items,
      };
    } catch {
      // A missing 2FA enrollment or an unavailable endpoint must not break the
      // shell. The header reports the unavailable state rather than inventing data.
      return { available: false, unread: 0, items: [] };
    }
  },
);
