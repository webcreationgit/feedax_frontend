"use client";

import Link from "next/link";

import { Alert } from "@/components/ui/alert";
import { buttonStyles } from "@/components/ui/button";
import { useTranslation } from "@/hooks/use-translation";

export function AdminSecurityNotice({ twoFactorEnabled }: { twoFactorEnabled: boolean }) {
  const { t, locale } = useTranslation();

  if (twoFactorEnabled) return null;

  return (
    <Alert
      tone="warning"
      title={t("auth.admin2fa.title")}
      action={
        <Link
          href="/admin/settings?tab=data_system"
          className={buttonStyles({ variant: "secondary", size: "sm" })}
        >
          {locale === "ne" ? "2FA सेटअप गर्नुहोस्" : "Set up 2FA"}
        </Link>
      }
    >
      {t("auth.admin2fa.description")}
    </Alert>
  );
}
