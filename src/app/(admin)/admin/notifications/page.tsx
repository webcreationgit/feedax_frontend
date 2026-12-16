import { dehydrate, HydrationBoundary } from "@tanstack/react-query";
import type { Metadata } from "next";

import { Card } from "@/components/ui/card";
import { TabLinkStrip } from "@/components/ui/tabs";
import { BroadcastForm } from "@/features/admin/notifications-center/broadcast-form";
import {
  loadNotificationRules,
  loadNotificationsList,
  loadSentNotifications,
} from "@/features/admin/notifications-center/data";
import { NotificationRulesView } from "@/features/admin/notifications-center/notification-rules-view";
import { NotificationsInboxQueryView } from "@/features/admin/notifications-center/notifications-inbox-query-view";
import { SentHistoryQueryTable } from "@/features/admin/notifications-center/sent-history-query-table";
import {
  compactQuery,
  readPage,
  readParam,
  type AdminSearchParams,
} from "@/features/admin/params";
import { hasAdminPermission } from "@/features/navigation/admin-navigation";
import { requireRole } from "@/lib/auth/session";
import {
  makeQueryClient,
  QUERY_STALE_TIME_MS,
} from "@/lib/query/query-client";
import { queryKeys } from "@/lib/query/query-keys";

export const instant = false;
export const metadata: Metadata = {
  title: "Notifications · Admin",
  robots: { index: false, follow: false },
};

const tabs = ["rules", "logs"] as const;
type Tab = (typeof tabs)[number];

const tabLabels: Record<Tab, string> = {
  rules: "Rules & Templates",
  logs: "Notification Logs",
};

export default async function AdminNotificationsPage({
  searchParams,
}: {
  searchParams: Promise<AdminSearchParams>;
}) {
  const user = await requireRole("admin", "/admin/notifications");
  const params = await searchParams;
  const rawTab = readParam(params.tab);
  const canManage = hasAdminPermission(
    user.roles,
    user.permissions,
    "notification.manage",
  );
  const page = readPage(params.page);

  if (!canManage) {
    const queryClient = makeQueryClient();

    await queryClient.prefetchQuery({
      queryKey: queryKeys.admin.notifications({ page }),
      queryFn: () => loadNotificationsList(page),
      staleTime: QUERY_STALE_TIME_MS.interactive,
    });

    return (
      <HydrationBoundary state={dehydrate(queryClient)}>
        <NotificationsInboxQueryView page={page} />
      </HydrationBoundary>
    );
  }

  const tab: Tab =
    rawTab === "logs" || rawTab === "sent" || rawTab === "broadcast"
      ? "logs"
      : "rules";

  if (tab === "logs") {
    const filters = {
      q: readParam(params.q),
      notificationType: readParam(params.notification_type),
      page,
    };
    const query = compactQuery({
      q: filters.q,
      notification_type: filters.notificationType,
    });

    const queryClient = makeQueryClient();

    await queryClient.prefetchQuery({
      queryKey: queryKeys.admin.sentNotifications(filters),
      queryFn: () => loadSentNotifications(filters),
      staleTime: QUERY_STALE_TIME_MS.reference,
    });

    return (
      <div className="space-y-4">
        <NotificationTabNav active={tab} />
        <BroadcastForm />
        <HydrationBoundary state={dehydrate(queryClient)}>
          <SentHistoryQueryTable filters={filters} query={query} />
        </HydrationBoundary>
      </div>
    );
  }

  const groups = await loadNotificationRules();

  return (
    <div className="space-y-4">
      <NotificationTabNav active={tab} />
      {groups === null ? (
        <Card className="border border-line bg-surface p-5">
          <p className="text-sm font-semibold text-ink">
            Notification rules are unavailable.
          </p>
          <p className="mt-1 text-xs text-muted">
            Refresh the page or check that the notification service is running.
          </p>
        </Card>
      ) : (
        <NotificationRulesView groups={groups} />
      )}
    </div>
  );
}

function NotificationTabNav({ active }: { active: Tab }) {
  return (
    <TabLinkStrip
      ariaLabel="Notifications"
      activeId={active}
      items={tabs.map((value) => ({
        id: value,
        label: tabLabels[value],
        href:
          value === "rules"
            ? "/admin/notifications"
            : `/admin/notifications?tab=${value}`,
      }))}
    />
  );
}
