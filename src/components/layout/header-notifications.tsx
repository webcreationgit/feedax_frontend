"use client";

import { Bell } from "lucide-react";
import { use } from "react";

import { DropdownMenu, type DropdownMenuEntry } from "@/components/ui/dropdown-menu";
import type { HeaderNotificationSummary } from "@/features/admin/notifications";
import { useTranslation } from "@/hooks/use-translation";
import { formatDateTime, formatNumber } from "@/lib/i18n/format";

interface HeaderNotificationsProps {
  summary: HeaderNotificationSummary;
}

export function StreamingHeaderNotifications({
  summary,
}: {
  summary: Promise<HeaderNotificationSummary>;
}) {
  return <HeaderNotifications summary={use(summary)} />;
}

/** Read-only notification preview. Full notification management is a later module. */
export function HeaderNotifications({ summary }: HeaderNotificationsProps) {
  const { locale, t } = useTranslation();

  const entries: DropdownMenuEntry[] = summary.available
    ? summary.items.length > 0
      ? summary.items.map((notification) => ({
          label: notification.title || t("header.notifications"),
          description: [
            notification.message,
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
