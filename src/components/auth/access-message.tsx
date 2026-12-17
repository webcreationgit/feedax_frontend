"use client";

import Link from "next/link";

import { buttonStyles } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useTranslation } from "@/hooks/use-translation";
import type { TranslationKey } from "@/lib/i18n";

interface AccessMessageProps {
  titleKey: TranslationKey;
  descriptionKey: TranslationKey;
  primaryHref: string;
  primaryLabelKey: TranslationKey;
}

export function AccessMessage({
  titleKey,
  descriptionKey,
  primaryHref,
  primaryLabelKey,
}: AccessMessageProps) {
  const { t } = useTranslation();

  return (
    <Card className="w-full max-w-md">
      <h1 className="text-2xl font-bold tracking-tight text-ink">{t(titleKey)}</h1>
      <p className="mt-2 text-sm leading-relaxed text-muted">{t(descriptionKey)}</p>
      <div className="mt-6 flex flex-wrap gap-2">
        <Link
          href={primaryHref}
          className={buttonStyles({ variant: "primary", size: "sm" })}
        >
          {t(primaryLabelKey)}
        </Link>
        <Link href="/" className={buttonStyles({ variant: "secondary", size: "sm" })}>
          {t("common.backToHome")}
        </Link>
      </div>
    </Card>
  );
}
