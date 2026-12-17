"use client";

import { LogOut } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useLogout } from "@/hooks/use-logout";
import { useTranslation } from "@/hooks/use-translation";
import { cn } from "@/utils/cn";

export function LogoutButton({ className }: { className?: string }) {
  const { t } = useTranslation();
  const { logout, pending, failed } = useLogout();

  return (
    <div className={cn("min-w-0", className)}>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        loading={pending}
        onClick={() => void logout()}
        className="w-full justify-start"
      >
        <LogOut aria-hidden="true" />
        {t("auth.logout")}
      </Button>
      {failed && (
        <p role="alert" className="mt-1.5 px-1 text-[11px] text-danger-700">
          {t("auth.error.network")}
        </p>
      )}
    </div>
  );
}
