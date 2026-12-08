"use client";

import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useTranslation } from "@/hooks/use-translation";

export default function NotFound() {
  const { t } = useTranslation();

  return (
    <div className="grid min-h-dvh place-items-center bg-canvas px-4 py-12">
      <Card className="w-full max-w-md text-center">
        <Badge tone="warning">404</Badge>
        <h1 className="mt-3 text-xl font-bold tracking-tight text-ink">
          {t("errors.notFound.title")}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          {t("errors.notFound.description")}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <Link href="/" className={buttonStyles({ size: "sm" })}>
            {t("errors.backHome")}
          </Link>
          <Link
            href="/login"
            className={buttonStyles({ variant: "secondary", size: "sm" })}
          >
            {t("errors.backDashboard")}
          </Link>
        </div>
      </Card>
    </div>
  );
}
