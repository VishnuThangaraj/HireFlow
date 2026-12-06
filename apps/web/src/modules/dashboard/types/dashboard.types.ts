import type { ApplicationStatus, WorkType } from "@hireflow/shared";

export interface StatusCountItem {
  status: ApplicationStatus;
  label: string;
  count: number;
  colorHex: string;
}

export interface TimelineBucketItem {
  label: string;
  weekStart: string;
  count: number;
}

export interface RecentActivityItem {
  id: string;
  applicationId: string;
  company: string;
  companyWebsite?: string;
  jobTitle: string;
  fromStatus: ApplicationStatus | null;
  toStatus: ApplicationStatus;
  note?: string;
  changedAt: string;
}

export interface DashboardOverview {
  totalApplications: number;
  submittedApplications: number;
  activeApplications: number;
  interviewedCount: number;
  respondedCount: number;
  offerCount: number;
  responseRate: number;
  interviewRate: number;
  countsByStatus: StatusCountItem[];
  countsByWorkType: Record<WorkType, number>;
  applicationsOverTime: TimelineBucketItem[];
  recentActivity: RecentActivityItem[];
}
