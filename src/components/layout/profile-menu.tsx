"use client";

import { LogOut, Settings, UserRound } from "lucide-react";
import { useRouter } from "next/navigation";

import { Avatar } from "@/components/ui/avatar";
import { DropdownMenu, type DropdownMenuEntry } from "@/components/ui/dropdown-menu";
import { useLogout } from "@/hooks/use-logout";
import { useTranslation } from "@/hooks/use-translation";

interface ProfileMenuProps {
  name: string;
  /** Self-service profile page, when the shell has one. */
  profileHref?: string;
  /** Account settings page. Farmers open this from the profile menu. */
  settingsHref?: string;
  settingsLabel?: string;
}

/**
 * Account menu. Admin settings stay disabled until that self-service page
 * exists; the farmer shell links Settings to the farmer account page.
 */
export function ProfileMenu({
  name,
  profileHref,
  settingsHref,
  settingsLabel,
}: ProfileMenuProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const { logout, pending, failed } = useLogout();

  const entries: DropdownMenuEntry[] = [
    profileHref
      ? {
          label: t("header.profile"),
          icon: <UserRound aria-hidden="true" />,
          onSelect: () => router.push(profileHref),
        }
      : {
          label: t("header.profile"),
          icon: <UserRound aria-hidden="true" />,
          disabled: true,
        },
    settingsHref
      ? {
          label: settingsLabel ?? t("header.accountSettings"),
          icon: <Settings aria-hidden="true" />,
          onSelect: () => router.push(settingsHref),
        }
      : {
          label: t("header.accountSettings"),
          icon: <Settings aria-hidden="true" />,
          disabled: true,
        },
    { separator: true },
    {
      label: t("auth.logout"),
      icon: <LogOut aria-hidden="true" />,
      tone: "danger",
      disabled: pending,
      onSelect: () => void logout(),
    },
  ];

  return (
    <div className="relative">
      <DropdownMenu
        triggerLabel={t("header.accountMenu")}
        triggerIcon={<Avatar name={name} size="sm" />}
        iconOnly
        variant="ghost"
        entries={entries}
      />
      {failed && (
        <p
          role="alert"
          className="absolute right-0 top-full z-50 mt-2 w-52 rounded-lg border border-danger-100 bg-danger-50 px-2.5 py-2 text-[11px] text-danger-700 shadow-card"
        >
          {t("auth.error.network")}
        </p>
      )}
    </div>
  );
}
