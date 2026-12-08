export interface AdminActivityLogEntry {
  id: number;
  log_name: string | null;
  description: string;
  event: string | null;
  subject_type: string | null;
  subject_id: number | null;
  causer_name: string | null;
  causer_id: number | null;
  properties: Record<string, unknown> | null;
  created_at: string | null;
}

export interface AdminActivityLogFilters {
  q: string;
  logName: string;
  description: string;
  causerId: string;
  subjectType: string;
  from: string;
  to: string;
  page: number;
}
