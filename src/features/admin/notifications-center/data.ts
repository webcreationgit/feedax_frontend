import { loadAdminList, queryString } from "@/features/admin/data";
import type { AdminListResult } from "@/features/admin/types";
import { callLaravel, LaravelError } from "@/lib/auth/backend";
import { getSessionToken } from "@/lib/auth/session";

import type {
  AdminNotificationGroup,
  AdminNotificationItem,
  AdminSentNotification,
  AdminSentNotificationFilters,
  BroadcastMetaPayload,
  BroadcastSummary,
  EmailLogRow,
  EmailLogSummary,
  InAppLogSummary,
  NotificationBroadcastRow,
  NotificationSettingsBootstrap,
  PaginatedLogsResult,
  SmsLogRow,
  SmsLogSummary,
} from "./types";

export function loadNotificationsList(
  page: number,
  unreadOnly = false,
): Promise<AdminListResult<AdminNotificationItem>> {
  const query = queryString({ page, per_page: 20, unread: unreadOnly ? 1 : undefined });
  return loadAdminList<AdminNotificationItem>(`/notifications?${query}`);
}

export function loadSentNotifications(
  filters: AdminSentNotificationFilters,
): Promise<AdminListResult<AdminSentNotification>> {
  const query = queryString({
    q: filters.q || undefined,
    notification_type: filters.notificationType || undefined,
    page: filters.page,
    per_page: 20,
  });
  return loadAdminList<AdminSentNotification>(`/notifications/sent?${query}`);
}

export async function loadNotificationRules(): Promise<AdminNotificationGroup[] | null> {
  const token = await getSessionToken();

  if (!token) return null;

  try {
    const { data } = await callLaravel<{ groups: AdminNotificationGroup[] }>(
      "/notifications/rules",
      { token },
    );

    return Array.isArray(data?.groups) ? data.groups : null;
  } catch {
    return null;
  }
}

export async function loadNotificationSettingsBootstrap(): Promise<
  | { status: "ok"; data: NotificationSettingsBootstrap }
  | { status: "forbidden" | "unavailable" }
> {
  const token = await getSessionToken();
  if (!token) return { status: "forbidden" };

  try {
    const { data } = await callLaravel<NotificationSettingsBootstrap>(
      "/notifications/settings",
      { token },
    );
    if (!data) return { status: "unavailable" };
    return { status: "ok", data };
  } catch (error) {
    if (error instanceof LaravelError && error.status === 403) {
      return { status: "forbidden" };
    }
    return { status: "unavailable" };
  }
}

export async function loadBroadcastMeta(): Promise<BroadcastMetaPayload | null> {
  const token = await getSessionToken();
  if (!token) return null;

  try {
    const { data } = await callLaravel<BroadcastMetaPayload>(
      "/notifications/broadcast-meta",
      { token },
    );
    return data ?? null;
  } catch {
    return null;
  }
}

export async function loadBroadcastById(
  id: number,
): Promise<NotificationBroadcastRow | null> {
  const token = await getSessionToken();
  if (!token) return null;

  try {
    const { data } = await callLaravel<NotificationBroadcastRow>(
      `/notifications/broadcasts/${id}`,
      { token },
    );
    return data ?? null;
  } catch {
    return null;
  }
}

async function loadPaginatedLogs<T, S>(
  path: string,
): Promise<PaginatedLogsResult<T, S>> {
  const token = await getSessionToken();
  if (!token) {
    return {
      status: "forbidden",
      rows: [],
      total: 0,
      page: 1,
      lastPage: 1,
      summary: null,
    };
  }

  try {
    const { data, meta } = await callLaravel<T[]>(path, { token });
    if (!Array.isArray(data)) {
      return {
        status: "unavailable",
        rows: [],
        total: 0,
        page: 1,
        lastPage: 1,
        summary: null,
      };
    }
    const extraMeta = (meta ?? {}) as {
      total?: number;
      current_page?: number;
      last_page?: number;
      summary?: S;
    };
    return {
      status: "ok",
      rows: data,
      total: extraMeta.total ?? data.length,
      page: extraMeta.current_page ?? 1,
      lastPage: extraMeta.last_page ?? 1,
      summary: extraMeta.summary ?? null,
    };
  } catch (error) {
    if (error instanceof LaravelError && error.status === 403) {
      return {
        status: "forbidden",
        rows: [],
        total: 0,
        page: 1,
        lastPage: 1,
        summary: null,
      };
    }
    return {
      status: "unavailable",
      rows: [],
      total: 0,
      page: 1,
      lastPage: 1,
      summary: null,
    };
  }
}

export function loadBroadcastHistory(filters: {
  q?: string;
  status?: string;
  page?: number;
}): Promise<PaginatedLogsResult<NotificationBroadcastRow, BroadcastSummary>> {
  const qs = queryString({
    q: filters.q || undefined,
    status: filters.status || undefined,
    page: filters.page ?? 1,
    per_page: 15,
  });
  return loadPaginatedLogs<NotificationBroadcastRow, BroadcastSummary>(
    `/notifications/broadcasts?${qs}`,
  );
}

export function loadSmsLogs(filters: {
  q?: string;
  status?: string;
  provider?: string;
  country_code?: string;
  purpose?: string;
  from?: string;
  to?: string;
  sort_by?: string;
  sort_dir?: string;
  page?: number;
}): Promise<PaginatedLogsResult<SmsLogRow, SmsLogSummary>> {
  const qs = queryString({
    q: filters.q || undefined,
    status: filters.status || undefined,
    provider: filters.provider || undefined,
    country_code: filters.country_code || undefined,
    purpose: filters.purpose || undefined,
    from: filters.from || undefined,
    to: filters.to || undefined,
    sort_by: filters.sort_by || undefined,
    sort_dir: filters.sort_dir || undefined,
    page: filters.page ?? 1,
    per_page: 20,
  });
  return loadPaginatedLogs<SmsLogRow, SmsLogSummary>(
    `/notifications/sms-logs?${qs}`,
  );
}

export function loadInAppLogs(filters: {
  q?: string;
  category?: string;
  source_module?: string;
  read_status?: string;
  from?: string;
  to?: string;
  sort_by?: string;
  sort_dir?: string;
  page?: number;
}): Promise<PaginatedLogsResult<AdminSentNotification, InAppLogSummary>> {
  const qs = queryString({
    q: filters.q || undefined,
    category: filters.category || undefined,
    source_module: filters.source_module || undefined,
    read_status: filters.read_status || undefined,
    from: filters.from || undefined,
    to: filters.to || undefined,
    sort_by: filters.sort_by || undefined,
    sort_dir: filters.sort_dir || undefined,
    page: filters.page ?? 1,
    per_page: 20,
  });
  return loadPaginatedLogs<AdminSentNotification, InAppLogSummary>(
    `/notifications/in-app-logs?${qs}`,
  );
}

export function loadEmailLogs(filters: {
  q?: string;
  status?: string;
  provider?: string;
  notification_type?: string;
  from?: string;
  to?: string;
  sort_by?: string;
  sort_dir?: string;
  page?: number;
}): Promise<PaginatedLogsResult<EmailLogRow, EmailLogSummary>> {
  const qs = queryString({
    q: filters.q || undefined,
    status: filters.status || undefined,
    provider: filters.provider || undefined,
    notification_type: filters.notification_type || undefined,
    from: filters.from || undefined,
    to: filters.to || undefined,
    sort_by: filters.sort_by || undefined,
    sort_dir: filters.sort_dir || undefined,
    page: filters.page ?? 1,
    per_page: 20,
  });
  return loadPaginatedLogs<EmailLogRow, EmailLogSummary>(
    `/notifications/email-logs?${qs}`,
  );
}
