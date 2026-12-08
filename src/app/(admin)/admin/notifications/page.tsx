import { dehydrate, HydrationBoundary } from "@tanstack/react-query";
import type { Metadata } from "next";
import Link from "next/link";

import {
  loadNotificationsList,
  loadSentNotifications,
} from "@/features/admin/notifications-center/data";
import { BroadcastForm } from "@/features/admin/notifications-center/broadcast-form";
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
import { cn } from "@/utils/cn";

export const instant = false;
export const metadata: Metadata = {
  title: "Notifications · Admin",
  robots: { index: false, follow: false },
};

const tabs = ["inbox", "broadcast", "sent"] as const;
type Tab = (typeof tabs)[number];

const tabLabels: Record<Tab, string> = {
  inbox: "My Inbox",
  broadcast: "Broadcast",
  sent: "Sent History",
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
  const tab: Tab =
    rawTab === "broadcast" || rawTab === "sent"
      ? canManage
        ? rawTab
        : "inbox"
      : "inbox";

  const page = readPage(params.page);

  if (tab === "broadcast" && canManage) {
    return (
      <div className="space-y-4">
        <TabNav active={tab} canManage={canManage} />
        <BroadcastForm />
      </div>
    );
  }

  // Server-prefetch the active tab into the HydrationBoundary so the first
  // paint already has data; the browser owns every later refetch through the
  // BFF proxy (instant revisits, background refresh, optimistic mutations).
  const queryClient = makeQueryClient();

  if (tab === "sent" && canManage) {
    const filters = {
      q: readParam(params.q),
      notificationType: readParam(params.notification_type),
      page,
    };
    const query = compactQuery({
      q: filters.q,
      notification_type: filters.notificationType,
    });

    await queryClient.prefetchQuery({
      queryKey: queryKeys.admin.sentNotifications(filters),
      queryFn: () => loadSentNotifications(filters),
      staleTime: QUERY_STALE_TIME_MS.reference,
    });

    return (
      <div className="space-y-4">
        <TabNav active={tab} canManage={canManage} />
        <HydrationBoundary state={dehydrate(queryClient)}>
          <SentHistoryQueryTable filters={filters} query={query} />
        </HydrationBoundary>
      </div>
    );
  }

  await queryClient.prefetchQuery({
    queryKey: queryKeys.admin.notifications({ page }),
    queryFn: () => loadNotificationsList(page),
    staleTime: QUERY_STALE_TIME_MS.interactive,
  });

  return (
    <div className="space-y-4">
      <TabNav active={tab} canManage={canManage} />
      <HydrationBoundary state={dehydrate(queryClient)}>
        <NotificationsInboxQueryView page={page} />
      </HydrationBoundary>
    </div>
  );
}

function TabNav({ active, canManage }: { active: Tab; canManage: boolean }) {
  const visible: Tab[] = canManage ? [...tabs] : ["inbox"];

  if (visible.length < 2) return null;

  return (
    <nav className="flex flex-wrap gap-2 border-b border-line pb-2" aria-label="Notifications">
      {visible.map((value) => (
        <Link
          key={value}
          href={
            value === "inbox" ? "/admin/notifications" : `/admin/notifications?tab=${value}`
          }
          aria-current={value === active ? "page" : undefined}
          className={cn(
            "rounded-control px-3 py-1.5 text-sm font-medium transition-colors",
            value === active
              ? "bg-brand-50 text-brand-600"
              : "text-muted hover:bg-canvas hover:text-ink",
          )}
        >
          {tabLabels[value]}
        </Link>
      ))}
    </nav>
  );
}
