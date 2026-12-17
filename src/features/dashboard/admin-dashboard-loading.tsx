import { Skeleton } from "@/components/ui/skeleton";

/** Server-rendered skeleton for the dashboard while its data requests resolve. */
export function AdminDashboardLoading() {
  return (
    <div className="space-y-6" aria-busy="true">
      <div className="space-y-2 border-b border-line pb-4">
        <Skeleton className="h-3 w-28" />
        <Skeleton className="h-6 w-52" />
        <Skeleton className="h-3 w-full max-w-xl" />
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 8 }, (_, index) => (
          <div
            key={index}
            className="flex items-start gap-3 rounded-xl border border-line bg-surface p-4 shadow-card"
          >
            <Skeleton className="size-11 shrink-0 rounded-lg" />
            <div className="min-w-0 flex-1 space-y-2">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-5 w-16" />
            </div>
          </div>
        ))}
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        {Array.from({ length: 4 }, (_, index) => (
          <div
            key={index}
            className="overflow-hidden rounded-xl border border-line bg-surface shadow-card"
          >
            <div className="border-b border-line px-5 py-3.5">
              <Skeleton className="h-4 w-32" />
            </div>
            <div className="grid grid-cols-2 gap-2 p-4 sm:grid-cols-3">
              {Array.from({ length: 3 }, (_, metricIndex) => (
                <Skeleton key={metricIndex} className="h-16 rounded-lg" />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
