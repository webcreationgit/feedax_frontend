/** Plain data transferred from dashboard Server Components to client views. */

export interface FarmerProfile {
  farmer_code: string;
  full_name: string;
  membership_status: string | null;
  farmer_type: string | null;
  registration_date: string | null;
}

export interface FarmListItem {
  farm_code: string;
  farm_name: string;
  farm_type: string | null;
  farm_status: string | null;
  owner: { farmer_code: string; full_name: string } | null;
}

export interface AnimalSummary {
  total_animals: number;
  by_status: Record<string, number>;
  by_type: Record<string, number>;
  animals_with_active_qr: number;
  active_group_memberships: number;
}

export interface MilkSummary {
  from: string;
  to: string;
  period_days: number;
  total_litres: number;
  recorded_days: number;
  missing_days: number;
  average_per_recorded_day: number | null;
}

export interface FeedSummaryGroup {
  feeding_scope: string;
  base_unit: string;
  total_quantity: number;
  total_quantity_per_day: number;
  record_count: number;
}

export interface FeedSummary {
  from: string;
  to: string;
  period_days: number;
  groups: FeedSummaryGroup[];
  excluded_records: number;
}

export interface FarmerFarmSummary {
  farm: FarmListItem;
  animals: AnimalSummary | null;
  milk: MilkSummary | null;
  feed: FeedSummary | null;
}

export interface FarmerDashboardFeedItem {
  id: number;
  feed_name_snapshot: string;
  feeding_scope: string | null;
  farm_code: string | null;
  farm_name?: string | null;
  animal?: { animal_code: string; animal_name: string | null } | null;
  animal_group?: { id: number; group_name: string } | null;
  quantity: number;
  measurement_unit?: { id: number; unit_symbol: string } | null;
  quantity_per_day_base: number | null;
  base_unit: string | null;
  start_date: string | null;
  end_date: string | null;
}

export interface FarmerDashboardVaccineItem {
  id: number;
  animal_code?: string | null;
  animal_name?: string | null;
  vaccine_name: string;
  next_due_date: string | null;
  is_due?: boolean;
  vaccination_status?: string;
}

export interface FarmerDashboardCheckupItem {
  id: number;
  animal_code?: string | null;
  animal_name?: string | null;
  diagnosis: string | null;
  health_category: string | null;
  next_checkup_date: string | null;
}

export interface FarmerDashboardCalvingItem {
  id: number;
  animal_code?: string | null;
  animal_name?: string | null;
  expected_calving_date?: string | null;
  event_date: string | null;
  pregnancy_status?: string | null;
}

export interface FarmerDashboardData {
  profile: FarmerProfile | null;
  farms: FarmerFarmSummary[];
  todayMilk?: {
    totalLitres: number;
    morningLitres: number;
    eveningLitres: number;
    animalsProducing: number;
  } | null;
  recentFeed?: FarmerDashboardFeedItem[];
  upcomingVaccinations?: FarmerDashboardVaccineItem[];
  upcomingCheckups?: FarmerDashboardCheckupItem[];
  upcomingCalvings?: FarmerDashboardCalvingItem[];
  counts?: {
    dueVaccinations: number;
    upcomingCheckups: number;
    expectedCalvings: number;
    recentFeed: number;
  };
}

export interface StaffFollowup {
  id: number;
  title: string;
  due_date: string | null;
  priority: string | null;
  status: string | null;
  is_overdue: boolean;
  farmer: { farmer_code: string; full_name: string } | null;
  farm: { farm_code: string; farm_name: string } | null;
}

export interface FarmVisit {
  id: number;
  visit_date: string | null;
  visit_type: string | null;
  status: string | null;
  purpose: string | null;
  farmer: { farmer_code: string; full_name: string } | null;
  farm: { farm_code: string; farm_name: string } | null;
  staff: { id: number; employee_code: string; name: string | null } | null;
}

export interface StaffDashboardData {
  counts: {
    farmers: number | null;
    openFollowups: number | null;
    overdueFollowups: number | null;
    plannedVisits: number | null;
  };
  followups: StaffFollowup[] | null;
  visits: FarmVisit[] | null;
}

export interface DataQualityFlag {
  id: number;
  entity_type: string;
  entity_id: number;
  flag_type: string;
  severity: string;
  description: string | null;
  status: string;
  created_at: string | null;
}

export interface StaffActivityRow {
  employee_code: string;
  staff_name: string | null;
  visits: number;
  completed_visits: number;
  followups_open: number;
  followups_overdue_now: number;
}

export interface AdminMilkSummary {
  totalLitres: number;
  records: number;
  recordedDays: number;
  missingDays: number;
  coveragePct: number | null;
  farmsReporting: number;
}

export interface AdminFeedSummary {
  recordsIncluded: number;
  recordsExcluded: number;
  groups: number;
  totalsByBaseUnit: Record<string, number>;
}

export interface AdminStaffSummary {
  staffInScope: number;
  visits: number;
  completedVisits: number;
  farmersServed: number;
  followupsOverdueNow: number;
}

export interface AdminDashboardMetrics {
  totalFarmers: number | null;
  activeFarmers: number | null;
  totalFarms: number | null;
  totalAnimals: number | null;
  activeAnimals: number | null;
  totalStaff: number | null;
  activeStaff: number | null;
  milkLitres: number | null;
  feedRecords: number | null;
  pendingFollowups: number | null;
  openFlags: number | null;
}

export interface AdminDashboardPeriod {
  days: number;
  from: string;
  to: string;
  /** Nepal business date used as the reporting date. */
  reportingDate: string;
}

export interface AdminDashboardRecents {
  farmers: Array<{ code: string; name: string; at: string | null }>;
  farms: Array<{ code: string; name: string; at: string | null }>;
  visits: Array<{ id: number; label: string; at: string | null; status: string | null }>;
  followups: Array<{ id: number; label: string; at: string | null; status: string | null }>;
}

export interface AdminDashboardActivityPoint {
  date: string;
  farmers: number;
  farms: number;
  animals: number;
}

export interface AdminDashboardMilkPoint {
  date: string;
  litres: number;
}

export interface AdminDashboardCharts {
  activity: AdminDashboardActivityPoint[];
  milk: AdminDashboardMilkPoint[];
}

export interface AdminDashboardData {
  period: AdminDashboardPeriod;
  metrics: AdminDashboardMetrics;
  periodMetrics: {
    farmersRegistered: number | null;
    farmsCreated: number | null;
    animalsRegistered: number | null;
  };
  milk: AdminMilkSummary | null;
  feed: AdminFeedSummary | null;
  staff: {
    summary: AdminStaffSummary;
    rows: StaffActivityRow[];
  } | null;
  flags: DataQualityFlag[] | null;
  recents: AdminDashboardRecents;
  charts: AdminDashboardCharts;
}
