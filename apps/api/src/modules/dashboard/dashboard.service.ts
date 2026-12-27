import mongoose from "mongoose";
import {
  ACTIVE_PIPELINE_STATUS_KEYS,
  APPLICATION_STATUSES,
  WORK_TYPE_KEYS,
  type ApplicationStatus,
  type WorkType,
} from "@hireflow/shared";
import {
  ApplicationModel,
  type IApplication,
  type IStatusHistoryEntry,
} from "../applications/application.model.js";
import {
  getUpcomingInterviewsSnapshot,
  type InterviewDto,
} from "../interviews/interviews.service.js";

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

export interface DashboardOverviewDto {
  totalApplications: number;
  submittedApplications: number;
  activeApplications: number;
  interviewedCount: number;
  respondedCount: number;
  offerCount: number;
  responseRate: number;
  interviewRate: number;
  upcomingInterviewsCount: number;
  upcomingInterviews: InterviewDto[];
  countsByStatus: StatusCountItem[];
  countsByWorkType: Record<WorkType, number>;
  applicationsOverTime: TimelineBucketItem[];
  recentActivity: RecentActivityItem[];
}

const RESPONSE_REACHED_SET = new Set<ApplicationStatus>([
  "screening",
  "round_1",
  "round_2",
  "round_3",
  "hr_final",
  "offer",
  "selected",
]);

const INTERVIEW_REACHED_SET = new Set<ApplicationStatus>([
  "round_1",
  "round_2",
  "round_3",
  "hr_final",
  "offer",
  "selected",
]);

const ACTIVE_SET = new Set<ApplicationStatus>(ACTIVE_PIPELINE_STATUS_KEYS);

function getStartOfUtcWeek(date: Date): Date {
  const copy = new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
  );
  const day = copy.getUTCDay(); // 0 = Sunday, 1 = Monday
  const diffToMonday = day === 0 ? -6 : 1 - day;
  copy.setUTCDate(copy.getUTCDate() + diffToMonday);
  return copy;
}

function formatWeekLabel(date: Date): string {
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

export async function getDashboardOverview(
  userId: string,
): Promise<DashboardOverviewDto> {
  const [docs, upcomingInterviewsSnapshot] = await Promise.all([
    ApplicationModel.find({
      userId: new mongoose.Types.ObjectId(userId),
    })
      .select(
        "company companyWebsite jobTitle workType status appliedDate statusHistory",
      )
      .lean<
        Array<
          Pick<
            IApplication,
            | "_id"
            | "company"
            | "companyWebsite"
            | "jobTitle"
            | "workType"
            | "status"
            | "appliedDate"
            | "statusHistory"
          >
        >
      >(),
    getUpcomingInterviewsSnapshot(userId, 5),
  ]);

  const statusCountMap = new Map<ApplicationStatus, number>();
  for (const s of APPLICATION_STATUSES) {
    statusCountMap.set(s.key, 0);
  }

  const countsByWorkType: Record<WorkType, number> = {
    remote: 0,
    hybrid: 0,
    onsite: 0,
  };

  let activeApplications = 0;
  let submittedApplications = 0;
  let respondedCount = 0;
  let interviewedCount = 0;
  let offerCount = 0;

  const activityItems: Array<RecentActivityItem & { ts: number }> = [];

  // Build 8 weekly buckets ending with current week
  const currentWeekStart = getStartOfUtcWeek(new Date());
  const weekBuckets: Array<{
    key: string;
    label: string;
    startMs: number;
    endMs: number;
    count: number;
  }> = [];

  for (let i = 7; i >= 0; i--) {
    const start = new Date(currentWeekStart);
    start.setUTCDate(start.getUTCDate() - i * 7);
    const end = new Date(start);
    end.setUTCDate(end.getUTCDate() + 7);
    weekBuckets.push({
      key: start.toISOString().slice(0, 10),
      label: formatWeekLabel(start),
      startMs: start.getTime(),
      endMs: end.getTime(),
      count: 0,
    });
  }

  for (const doc of docs) {
    statusCountMap.set(
      doc.status,
      (statusCountMap.get(doc.status) ?? 0) + 1,
    );

    if ((WORK_TYPE_KEYS as readonly string[]).includes(doc.workType)) {
      countsByWorkType[doc.workType as WorkType] += 1;
    }

    if (ACTIVE_SET.has(doc.status)) {
      activeApplications += 1;
    }

    if (doc.status === "offer" || doc.status === "selected") {
      offerCount += 1;
    }

    const historyStatuses: ApplicationStatus[] = doc.statusHistory.map(
      (h: IStatusHistoryEntry) => h.toStatus,
    );
    const wasSubmitted =
      doc.status !== "wishlist" ||
      historyStatuses.some((st: ApplicationStatus) => st !== "wishlist");

    if (wasSubmitted) {
      submittedApplications += 1;
    }

    const reachedResponse =
      RESPONSE_REACHED_SET.has(doc.status) ||
      historyStatuses.some((st: ApplicationStatus) =>
        RESPONSE_REACHED_SET.has(st),
      );
    if (reachedResponse) {
      respondedCount += 1;
    }

    const reachedInterview =
      INTERVIEW_REACHED_SET.has(doc.status) ||
      historyStatuses.some((st: ApplicationStatus) =>
        INTERVIEW_REACHED_SET.has(st),
      );
    if (reachedInterview) {
      interviewedCount += 1;
    }

    const appliedMs = new Date(doc.appliedDate).getTime();
    for (const bucket of weekBuckets) {
      if (appliedMs >= bucket.startMs && appliedMs < bucket.endMs) {
        bucket.count += 1;
        break;
      }
    }

    for (const entry of doc.statusHistory) {
      const changedDate = new Date(entry.changedAt);
      activityItems.push({
        id: entry._id.toString(),
        applicationId: doc._id.toString(),
        company: doc.company,
        ...(doc.companyWebsite ? { companyWebsite: doc.companyWebsite } : {}),
        jobTitle: doc.jobTitle,
        fromStatus: entry.fromStatus,
        toStatus: entry.toStatus,
        ...(entry.note ? { note: entry.note } : {}),
        changedAt: changedDate.toISOString(),
        ts: changedDate.getTime(),
      });
    }
  }

  activityItems.sort((a, b) => b.ts - a.ts);

  const responseRate =
    submittedApplications > 0
      ? Math.round((respondedCount / submittedApplications) * 100)
      : 0;
  const interviewRate =
    submittedApplications > 0
      ? Math.round((interviewedCount / submittedApplications) * 100)
      : 0;

  return {
    totalApplications: docs.length,
    submittedApplications,
    activeApplications,
    interviewedCount,
    respondedCount,
    offerCount,
    responseRate,
    interviewRate,
    upcomingInterviewsCount: upcomingInterviewsSnapshot.count,
    upcomingInterviews: upcomingInterviewsSnapshot.items,
    countsByStatus: APPLICATION_STATUSES.map((s) => ({
      status: s.key,
      label: s.label,
      count: statusCountMap.get(s.key) ?? 0,
      colorHex: s.colorHex,
    })),
    countsByWorkType,
    applicationsOverTime: weekBuckets.map((b) => ({
      label: b.label,
      weekStart: b.key,
      count: b.count,
    })),
    recentActivity: activityItems.slice(0, 12).map(({ ts: _ts, ...item }) => item),
  };
}

export async function getRecentActivity(
  userId: string,
): Promise<RecentActivityItem[]> {
  const docs = await ApplicationModel.find({ userId })
    .select("company companyWebsite jobTitle statusHistory")
    .lean();

  const activityItems: Array<RecentActivityItem & { ts: number }> = [];

  for (const doc of docs) {
    for (const entry of doc.statusHistory) {
      const changedDate = new Date(entry.changedAt);
      activityItems.push({
        id: entry._id.toString(),
        applicationId: doc._id.toString(),
        company: doc.company,
        ...(doc.companyWebsite ? { companyWebsite: doc.companyWebsite } : {}),
        jobTitle: doc.jobTitle,
        fromStatus: entry.fromStatus,
        toStatus: entry.toStatus,
        ...(entry.note ? { note: entry.note } : {}),
        changedAt: changedDate.toISOString(),
        ts: changedDate.getTime(),
      });
    }
  }

  activityItems.sort((a, b) => b.ts - a.ts);

  return activityItems.map(({ ts: _ts, ...item }) => item);
}
