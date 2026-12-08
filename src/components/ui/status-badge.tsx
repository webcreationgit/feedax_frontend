import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Tooltip } from "@/components/ui/tooltip";
import { cn } from "@/utils/cn";

export type RecordStatus =
  "active" | "inactive" | "pending" | "suspended" | "archived" | "draft" | "completed";

const statusTones: Record<RecordStatus, BadgeTone> = {
  active: "success",
  inactive: "neutral",
  pending: "warning",
  suspended: "danger",
  archived: "neutral",
  draft: "info",
  completed: "brand",
};

const defaultStatusTooltips: Record<RecordStatus, string> = {
  active: "Currently active and in use",
  inactive: "Currently turned off or not active",
  pending: "Waiting to be reviewed or finished",
  suspended: "Temporarily paused or blocked",
  archived: "Saved for past history only",
  draft: "Saved as a draft, not final yet",
  completed: "Finished",
};

interface StatusBadgeProps {
  status: RecordStatus;
  /** Translated, human-readable status label. */
  label: string;
  tooltip?: string;
  className?: string;
}

export function StatusBadge({ status, label, tooltip, className }: StatusBadgeProps) {
  const tip = tooltip ?? defaultStatusTooltips[status];
  return (
    <Tooltip content={tip}>
      <Badge tone={statusTones[status]} className={cn("capitalize", className)}>
        {label}
      </Badge>
    </Tooltip>
  );
}
