export interface AdminReportCatalogItem {
  code: string;
  name: string;
  permission: string;
  contains_identifiable_data: boolean;
  formats: string[];
}

export interface AdminReportExportLog {
  id: number;
  report_code: string;
  export_format: string;
  record_count: number | null;
  contains_identifiable_data: boolean;
  status: string;
  expires_at: string | null;
  created_at: string | null;
  download_url: string | null;
}

export interface AdminReportResult {
  meta: {
    report_code?: string;
    name?: string;
    from?: string;
    to?: string;
    notes?: string;
  };
  summary: Record<string, unknown>;
  columns: Array<string | { key: string; label: string }>;
  rows: Array<Record<string, unknown>>;
  related_reports?: Array<{ code: string; name: string }>;
}

export interface AdminReportFilters {
  page: number;
  from: string;
  to: string;
  farmerCode: string;
  farmCode: string;
  animalCode: string;
  regionId: string;
  categoryId: string;
  brandId: string;
  staffId: string;
  status: string;
  priority: string;
}
