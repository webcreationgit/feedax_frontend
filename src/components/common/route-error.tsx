"use client";

import { useEffect } from "react";

import { Button } from "@/components/ui/button";
import { ErrorState } from "@/components/ui/error-state";
import { useTranslation } from "@/hooks/use-translation";

interface RouteErrorProps {
  error: unknown;
  /** Next.js 16 route error recovery callback. */
  retry: () => void;
}

export function RouteError({ error, retry }: RouteErrorProps) {
  const { t } = useTranslation();

  useEffect(() => {
    // Development only: production errors are sanitized and never logged here.
    if (process.env.NODE_ENV !== "production") {
      console.error(error);
    }
  }, [error]);

  return (
    <div className="mx-auto w-full max-w-2xl py-10">
      <ErrorState
        title={t("errors.title")}
        description={t("errors.description")}
        action={
          <Button variant="secondary" onClick={retry}>
            {t("common.retry")}
          </Button>
        }
      />
    </div>
  );
}
