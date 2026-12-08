import { Skeleton } from "@/components/ui/skeleton";

/*
 * The title and the tab labels are static text, so they paint immediately and
 * only the panels below shimmer. Matches the shipped tab bar's underline look
 * so nothing jumps when the real page arrives.
 */
const TABS = [
  "General & Language",
  "Farmer, Farm & Animal",
  "Feed & Milk Rules",
  "Loyalty & Recognition",
  "Notifications & SMS",
  "Data & System",
];

export default function AdminSettingsLoading() {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xl font-bold text-ink">System Settings</p>
          <p className="text-xs text-muted">
            Manage simple platform, language, registration, feed, milk, and system settings.
          </p>
        </div>
        <p className="text-xs text-muted">Country: Nepal only · NPR · Asia/Kathmandu</p>
      </div>

      <div className="flex flex-wrap overflow-x-auto border-b border-line px-1">
        {TABS.map((label, index) => (
          <span
            key={label}
            className={
              index === 0
                ? "whitespace-nowrap border-b-2 border-brand-600 px-4 py-2.5 text-sm font-semibold text-brand-700"
                : "whitespace-nowrap border-b-2 border-transparent px-4 py-2.5 text-sm font-medium text-muted"
            }
          >
            {label}
          </span>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, index) => (
          <div key={index} className="rounded-card border border-line bg-surface p-5">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="mt-3 h-4 w-40" />
            <Skeleton className="mt-2 h-3 w-32" />
          </div>
        ))}
      </div>
    </div>
  );
}
