import type { BadgeTone } from "@/components/ui/badge";
import type { TranslationKey } from "@/lib/i18n";

type Translate = (key: TranslationKey) => string;

const labelKeys = {
  membership: {
    pending: "dash.membership.pending",
    active: "dash.membership.active",
    suspended: "dash.membership.suspended",
    inactive: "dash.membership.inactive",
    closed: "dash.membership.closed",
  },
  farmerType: {
    feedax: "dash.farmerType.feedax",
    non_feedax: "dash.farmerType.non_feedax",
    unknown: "dash.farmerType.unknown",
  },
  farmType: {
    dairy: "dash.farmType.dairy",
    mixed: "dash.farmType.mixed",
    calf_rearing: "dash.farmType.calf_rearing",
    other: "dash.farmType.other",
  },
  farmStatus: {
    active: "dash.farmStatus.active",
    inactive: "dash.farmStatus.inactive",
  },
  followupStatus: {
    open: "dash.followupStatus.open",
    in_progress: "dash.followupStatus.in_progress",
    done: "dash.followupStatus.done",
    cancelled: "dash.followupStatus.cancelled",
  },
  priority: {
    low: "dash.priority.low",
    normal: "dash.priority.normal",
    high: "dash.priority.high",
    urgent: "dash.priority.urgent",
  },
  visitStatus: {
    scheduled: "dash.visitStatus.scheduled",
    completed: "dash.visitStatus.completed",
    missed: "dash.visitStatus.missed",
    cancelled: "dash.visitStatus.cancelled",
  },
  visitType: {
    routine: "dash.visitType.routine",
    followup: "dash.visitType.followup",
    complaint: "dash.visitType.complaint",
    training: "dash.visitType.training",
    trial: "dash.visitType.trial",
  },
  flagType: {
    unusual_quantity: "dash.flagType.unusual_quantity",
    missing_session: "dash.flagType.missing_session",
    missing_unit: "dash.flagType.missing_unit",
    duplicate_suspected: "dash.flagType.duplicate_suspected",
    inconsistent_age: "dash.flagType.inconsistent_age",
    long_inactivity: "dash.flagType.long_inactivity",
  },
  severity: {
    low: "dash.severity.low",
    medium: "dash.severity.medium",
    high: "dash.severity.high",
  },
  userStatus: {
    active: "dash.userStatus.active",
    inactive: "dash.userStatus.inactive",
    suspended: "dash.userStatus.suspended",
  },
  employmentStatus: {
    active: "dash.employmentStatus.active",
    on_leave: "dash.employmentStatus.on_leave",
    left: "dash.employmentStatus.left",
  },
  flagStatus: {
    open: "dash.flagStatus.open",
    reviewed_ok: "dash.flagStatus.reviewed_ok",
    corrected: "dash.flagStatus.corrected",
    dismissed: "dash.flagStatus.dismissed",
  },
  role: {
    super_admin: "dash.role.super_admin",
    admin: "dash.role.admin",
    manager: "dash.role.manager",
    supervisor: "dash.role.supervisor",
    field_officer: "dash.role.field_officer",
    technical_officer: "dash.role.technical_officer",
    support_staff: "dash.role.support_staff",
    data_analyst: "dash.role.data_analyst",
    farmer: "dash.role.farmer",
  },
  feedingScope: {
    animal: "dash.feedingScope.animal",
    group: "dash.feedingScope.group",
    farm: "dash.feedingScope.farm",
  },
} as const satisfies Record<string, Record<string, TranslationKey>>;

export type DashboardLabelGroup = keyof typeof labelKeys;

export function dashboardLabel(
  t: Translate,
  group: DashboardLabelGroup,
  value: string | null | undefined,
): string {
  if (!value) return "";

  const keys: Record<string, TranslationKey> = labelKeys[group];

  return keys[value] ? t(keys[value]) : value;
}

export function dashboardTone(value: string | null | undefined): BadgeTone {
  switch (value) {
    case "active":
    case "completed":
    case "done":
    case "corrected":
    case "reviewed_ok":
      return "success";
    case "pending":
    case "open":
    case "in_progress":
    case "scheduled":
      return "info";
    case "overdue":
    case "urgent":
    case "high":
    case "missed":
    case "suspended":
      return "danger";
    case "medium":
    case "on_leave":
      return "warning";
    default:
      return "neutral";
  }
}
