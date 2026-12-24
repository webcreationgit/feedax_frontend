"use client";

import { Bell, CheckCheck } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useTransition } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { useToast } from "@/components/ui/toast";
import {
  AdminFilterField,
  AdminFilters,
  AdminListUnavailable,
  AdminPager,
  adminSelectClassName,
} from "@/features/admin/admin-ui";
import type { AdminNotificationItem } from "@/features/admin/notifications-center/types";
import { useNotificationsList } from "@/features/admin/notifications-center/use-notifications-query";
import type { AdminActionResult, AdminListResult } from "@/features/admin/types";
import { useTranslation } from "@/hooks/use-translation";
import { formatDateTime, formatEmbeddedBusinessDates, formatNumber } from "@/lib/i18n/format";
import { queryKeys } from "@/lib/query/query-keys";

import {
  markAllFarmerNotificationsReadAction,
  markFarmerNotificationReadAction,
} from "./notification-actions";

export function FarmerNotificationsView({
  result: initialResult,
  page,
  query,
  unreadOnly,
}: {
  result: AdminListResult<AdminNotificationItem>;
  page: number;
  query: Record<string, string>;
  unreadOnly: boolean;
}) {
  const { t, locale } = useTranslation();
  const queryClient = useQueryClient();
  const toast = useToast();
  const [isPending, startTransition] = useTransition();
  const { data: result = initialResult } = useNotificationsList(
    unreadOnly ? { page, unreadOnly: true } : { page },
    initialResult,
  );

  const runAction = (action: () => Promise<AdminActionResult>) => {
    startTransition(async () => {
      const outcome = await action();
      if (outcome.success) {
        await queryClient.invalidateQueries({ queryKey: queryKeys.admin.notificationsRoot });
      } else {
        toast.error(outcome.message);
      }
    });
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={t("farmer.notifications.title")}
        description={t("farmer.notifications.description")}
        actions={
          result.status === "ok" ? (
            <Badge tone="brand">{formatNumber(result.total, locale)}</Badge>
          ) : undefined
        }
      />

      <AdminFilters action="/farmer/notifications" resetHref="/farmer/notifications">
        <AdminFilterField label={t("admin.filters.status")} htmlFor="farmer-notifications-filter">
          <select
            id="farmer-notifications-filter"
            name="unread"
            defaultValue={unreadOnly ? "1" : ""}
            className={adminSelectClassName}
          >
            <option value="">{t("admin.filters.all")}</option>
            <option value="1">{t("farmer.notifications.unreadOnly")}</option>
          </select>
        </AdminFilterField>
        <Button
          type="button"
          size="sm"
          disabled={isPending || result.status !== "ok"}
          onClick={() => runAction(markAllFarmerNotificationsReadAction)}
          className="bg-brand-600 text-white hover:bg-brand-700"
        >
          <CheckCheck aria-hidden="true" className="mr-1.5 size-4" />
          {t("farmer.notifications.markAllRead")}
        </Button>
      </AdminFilters>

      {result.status !== "ok" ? (
        <AdminListUnavailable status={result.status} />
      ) : result.rows.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Bell />}
            title={t("farmer.notifications.empty")}
            description={t("farmer.notifications.emptyDescription")}
          />
        </Card>
      ) : (
        <>
          <ul className="space-y-3">
            {result.rows.map((notification) => (
              <li key={notification.id}>
                <Card
                  className={
                    notification.read_at
                      ? "flex flex-wrap items-start justify-between gap-3"
                      : "flex flex-wrap items-start justify-between gap-3 border-brand-200 bg-brand-50/40"
                  }
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start gap-2">
                      <span
                        aria-hidden="true"
                        className={
                          notification.read_at
                            ? "mt-1.5 size-2 shrink-0 rounded-full bg-line"
                            : "mt-1.5 size-2 shrink-0 rounded-full bg-brand-500"
                        }
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-ink">
                          {notification.title || t("farmer.notifications.title")}
                        </p>
                        {notification.message && (
                          <p className="mt-0.5 text-xs leading-relaxed text-muted">
                            {formatEmbeddedBusinessDates(notification.message, locale)}
                          </p>
                        )}
                        <p className="mt-1.5 text-[11px] text-subtle">
                          {notification.created_at
                            ? formatDateTime(notification.created_at, locale)
                            : t("admin.value.notSet")}
                        </p>
                      </div>
                    </div>
                  </div>
                  {notification.read_at ? (
                    <Badge tone="neutral">{t("farmer.notifications.read")}</Badge>
                  ) : (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      disabled={isPending}
                      onClick={() => runAction(() => markFarmerNotificationReadAction(notification.id))}
                    >
                      {t("farmer.notifications.markRead")}
                    </Button>
                  )}
                </Card>
              </li>
            ))}
          </ul>

          <AdminPager
            basePath="/farmer/notifications"
            query={query}
            page={result.page}
            lastPage={result.lastPage}
            total={result.total}
          />
        </>
      )}
    </div>
  );
}
