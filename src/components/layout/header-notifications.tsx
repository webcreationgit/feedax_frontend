"use client";

import { Bell } from "lucide-react";
import { use } from "react";

import { DropdownMenu, type DropdownMenuEntry } from "@/components/ui/dropdown-menu";
import type { HeaderNotificationSummary } from "@/features/admin/notifications";
import { useNotificationsList } from "@/features/admin/notifications-center/use-notifications-query";
import { useTranslation } from "@/hooks/use-translation";
import { formatDateTime, formatEmbeddedBusinessDates, formatNumber } from "@/lib/i18n/format";

interface HeaderNotificationsProps {
  summary: HeaderNotificationSummary;
  inboxHref?: string;
}

export function StreamingHeaderNotifications({
  summary,
  inboxHref,
}: {
  summary: Promise<HeaderNotificationSummary>;
  inboxHref?: string;
}) {
  const initial = use(summary);
  const { data } = useNotificationsList({ page: 1 });
  const latest: HeaderNotificationSummary = data?.status === "ok"
    ? {
        available: true,
        unread: data.unreadCount ?? initial.unread,
        items: data.rows.slice(0, 5).map((row) => ({
          id: row.id,
          title: row.title ?? "",
          message: row.message ?? "",
          createdAt: row.created_at,
          readAt: row.read_at,
        })),
      }
    : data
      ? { available: false, unread: 0, items: [] }
      : initial;

  return <HeaderNotifications summary={latest} inboxHref={inboxHref} />;
}

export function HeaderNotifications({ summary, inboxHref }: HeaderNotificationsProps) {
  const { locale, t } = useTranslation();

  const entries: DropdownMenuEntry[] = summary.available
    ? summary.items.length > 0
      ? summary.items.map((notification) => ({
          id: notification.id,
          label: notification.title || t("header.notifications"),
          description: [
            notification.message
              ? formatEmbeddedBusinessDates(notification.message, locale)
              : "",
            formatDateTime(notification.createdAt ?? "", locale),
          ]
            .filter(Boolean)
            .join(" · "),
          icon: (
            <span
              aria-hidden="true"
              className={
                notification.readAt
                  ? "size-2 rounded-full bg-line"
                  : "size-2 rounded-full bg-brand-500"
              }
            />
          ),
        }))
      : [{ label: t("header.noNotifications"), disabled: true }]
    : [{ label: t("header.notificationsUnavailable"), disabled: true }];

  if (inboxHref) {
    entries.push({ separator: true }, { id: "notifications-inbox", label: t("header.viewAllNotifications"), href: inboxHref });
  }

  const unreadLabel =
    summary.unread > 0
      ? `${t("header.notifications")} (${formatNumber(summary.unread, locale)})`
      : t("header.notifications");

  return (
    <DropdownMenu
      triggerLabel={unreadLabel}
      triggerIcon={
        <span className="relative">
          <Bell aria-hidden="true" />
          {summary.unread > 0 && (
            <span
              aria-hidden="true"
              className="absolute -right-1.5 -top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-danger-600 px-1 text-[9px] font-bold leading-none text-white"
            >
              {summary.unread > 99 ? "99+" : formatNumber(summary.unread, locale)}
            </span>
          )}
        </span>
      }
      iconOnly
      variant="ghost"
      entries={entries}
      panelClassName="w-80 max-w-[calc(100vw-2rem)]"
    />
  );
}
