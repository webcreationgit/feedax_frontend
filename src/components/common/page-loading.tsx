"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { useTranslation } from "@/hooks/use-translation";

/** Shared route-level loading state. Layouts stay interactive while it shows. */
export function PageLoading() {
  const { t } = useTranslation();

  return (
    <div aria-busy="true" className="space-y-4">
      <p role="status" className="sr-only">
        {t("common.loading")}
      </p>
      <Skeleton className="h-6 w-44" />
      <Skeleton className="h-4 w-64 max-w-full" />
      <div className="grid gap-4 pt-2 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="rounded-xl border border-line bg-surface p-4 shadow-card"
          >
            <Skeleton className="h-10 w-10 rounded-lg" />
            <Skeleton className="mt-3 h-3 w-24" />
            <Skeleton className="mt-2 h-5 w-16" />
          </div>
        ))}
      </div>
      <Skeleton className="h-64 w-full rounded-xl" />
    </div>
  );
}
