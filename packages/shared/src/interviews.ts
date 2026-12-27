import {
  APPLICATION_STATUS_MAP,
  type ApplicationStatus,
} from "./statuses.js";

export const SCHEDULE_EVENT_TYPE_KEYS = ["interview", "assessment"] as const;
export type ScheduleEventType = (typeof SCHEDULE_EVENT_TYPE_KEYS)[number];

export interface ScheduleEventTypeMeta {
  readonly key: ScheduleEventType;
  readonly label: string;
  readonly shortLabel: string;
  readonly badgeClass: string;
  readonly dotClass: string;
}

export const SCHEDULE_EVENT_TYPES: readonly ScheduleEventTypeMeta[] = [
  {
    key: "interview",
    label: "Interview",
    shortLabel: "Interview",
    badgeClass:
      "bg-[#f5b700]/22 text-[#5c4300] border-[#d99b00]/45 dark:bg-[#f5c438]/15 dark:text-[#f5c438] dark:border-[#f5c438]/40",
    dotClass: "bg-[#d99b00] dark:bg-[#f5c438]",
  },
  {
    key: "assessment",
    label: "Assessment",
    shortLabel: "Assessment",
    badgeClass:
      "bg-violet-500/14 text-violet-900 border-violet-500/35 dark:bg-violet-500/18 dark:text-violet-300 dark:border-violet-400/40",
    dotClass: "bg-violet-600 dark:bg-violet-400",
  },
] as const;

export const SCHEDULE_EVENT_TYPE_MAP: Record<
  ScheduleEventType,
  ScheduleEventTypeMeta
> = SCHEDULE_EVENT_TYPES.reduce(
  (acc, item) => {
    acc[item.key] = item;
    return acc;
  },
  {} as Record<ScheduleEventType, ScheduleEventTypeMeta>,
);

export const INTERVIEW_ROUND_TYPE_KEYS = [
  "screening",
  "technical",
  "system_design",
  "behavioral",
  "hr_final",
  "assignment",
  "coding_test",
  "take_home",
  "aptitude",
  "case_study",
  "portfolio_review",
  "other",
] as const;

export type InterviewRoundType = (typeof INTERVIEW_ROUND_TYPE_KEYS)[number];

export interface InterviewRoundTypeMeta {
  readonly key: InterviewRoundType;
  readonly label: string;
  readonly eventTypes: readonly ScheduleEventType[];
  readonly badgeClass: string;
  readonly dotClass: string;
}

export const INTERVIEW_ROUND_TYPES: readonly InterviewRoundTypeMeta[] = [
  {
    key: "screening",
    label: "Screening",
    eventTypes: ["interview"],
    badgeClass:
      "bg-sky-500/12 text-sky-900 border-sky-500/35 dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-400/40",
    dotClass: "bg-sky-600 dark:bg-sky-400",
  },
  {
    key: "technical",
    label: "Technical",
    eventTypes: ["interview"],
    badgeClass:
      "bg-indigo-500/12 text-indigo-900 border-indigo-500/35 dark:bg-indigo-500/15 dark:text-indigo-300 dark:border-indigo-400/40",
    dotClass: "bg-indigo-600 dark:bg-indigo-400",
  },
  {
    key: "system_design",
    label: "System Design",
    eventTypes: ["interview", "assessment"],
    badgeClass:
      "bg-violet-500/12 text-violet-900 border-violet-500/35 dark:bg-violet-500/15 dark:text-violet-300 dark:border-violet-400/40",
    dotClass: "bg-violet-600 dark:bg-violet-400",
  },
  {
    key: "behavioral",
    label: "Behavioral",
    eventTypes: ["interview"],
    badgeClass:
      "bg-teal-500/14 text-teal-900 border-teal-600/35 dark:bg-teal-500/15 dark:text-teal-300 dark:border-teal-400/40",
    dotClass: "bg-teal-600 dark:bg-teal-400",
  },
  {
    key: "hr_final",
    label: "HR / Final",
    eventTypes: ["interview"],
    badgeClass:
      "bg-orange-500/15 text-orange-950 border-orange-600/35 dark:bg-orange-500/15 dark:text-orange-300 dark:border-orange-400/40",
    dotClass: "bg-orange-700 dark:bg-orange-400",
  },
  {
    key: "assignment",
    label: "Assignment Review",
    eventTypes: ["interview"],
    badgeClass:
      "bg-fuchsia-500/12 text-fuchsia-900 border-fuchsia-500/35 dark:bg-fuchsia-500/15 dark:text-fuchsia-300 dark:border-fuchsia-400/40",
    dotClass: "bg-fuchsia-700 dark:bg-fuchsia-400",
  },
  {
    key: "coding_test",
    label: "Coding Test",
    eventTypes: ["assessment"],
    badgeClass:
      "bg-indigo-500/12 text-indigo-900 border-indigo-500/35 dark:bg-indigo-500/15 dark:text-indigo-300 dark:border-indigo-400/40",
    dotClass: "bg-indigo-600 dark:bg-indigo-400",
  },
  {
    key: "take_home",
    label: "Take-Home Project",
    eventTypes: ["assessment"],
    badgeClass:
      "bg-fuchsia-500/12 text-fuchsia-900 border-fuchsia-500/35 dark:bg-fuchsia-500/15 dark:text-fuchsia-300 dark:border-fuchsia-400/40",
    dotClass: "bg-fuchsia-700 dark:bg-fuchsia-400",
  },
  {
    key: "aptitude",
    label: "Aptitude / Quiz",
    eventTypes: ["assessment"],
    badgeClass:
      "bg-sky-500/12 text-sky-900 border-sky-500/35 dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-400/40",
    dotClass: "bg-sky-600 dark:bg-sky-400",
  },
  {
    key: "case_study",
    label: "Case Study",
    eventTypes: ["assessment"],
    badgeClass:
      "bg-teal-500/14 text-teal-900 border-teal-600/35 dark:bg-teal-500/15 dark:text-teal-300 dark:border-teal-400/40",
    dotClass: "bg-teal-600 dark:bg-teal-400",
  },
  {
    key: "portfolio_review",
    label: "Portfolio Review",
    eventTypes: ["assessment"],
    badgeClass:
      "bg-orange-500/15 text-orange-950 border-orange-600/35 dark:bg-orange-500/15 dark:text-orange-300 dark:border-orange-400/40",
    dotClass: "bg-orange-700 dark:bg-orange-400",
  },
  {
    key: "other",
    label: "Other",
    eventTypes: ["interview", "assessment"],
    badgeClass:
      "bg-[#ece9df] text-[#474642] border-[#141413]/20 dark:bg-stone-800/70 dark:text-stone-300 dark:border-stone-600/60",
    dotClass: "bg-stone-500 dark:bg-stone-400",
  },
] as const;

export const INTERVIEW_ROUND_TYPE_MAP: Record<
  InterviewRoundType,
  InterviewRoundTypeMeta
> = INTERVIEW_ROUND_TYPES.reduce(
  (acc, item) => {
    acc[item.key] = item;
    return acc;
  },
  {} as Record<InterviewRoundType, InterviewRoundTypeMeta>,
);

export const INTERVIEW_MODE_KEYS = ["video", "phone", "onsite"] as const;
export type InterviewMode = (typeof INTERVIEW_MODE_KEYS)[number];

export interface InterviewModeMeta {
  readonly key: InterviewMode;
  readonly label: string;
}

export const INTERVIEW_MODES: readonly InterviewModeMeta[] = [
  { key: "video", label: "Video call" },
  { key: "phone", label: "Phone call" },
  { key: "onsite", label: "Onsite" },
] as const;

export const INTERVIEW_MODE_LABELS: Record<InterviewMode, string> = {
  video: "Video call",
  phone: "Phone call",
  onsite: "Onsite",
};

export const SCHEDULED_INTERVIEW_STATUS_KEYS = [
  "scheduled",
  "in_progress",
  "rescheduled",
  "submitted",
  "completed",
  "cancelled",
] as const;

export type InterviewStatus = (typeof SCHEDULED_INTERVIEW_STATUS_KEYS)[number];

export interface InterviewStatusMeta {
  readonly key: InterviewStatus;
  readonly label: string;
  readonly assessmentLabel?: string;
  readonly eventTypes: readonly ScheduleEventType[];
  readonly badgeClass: string;
  readonly dotClass: string;
}

export const SCHEDULED_INTERVIEW_STATUSES: readonly InterviewStatusMeta[] = [
  {
    key: "scheduled",
    label: "Scheduled",
    assessmentLabel: "Pending",
    eventTypes: ["interview", "assessment"],
    badgeClass:
      "bg-[#f5b700]/22 text-[#5c4300] border-[#d99b00]/45 dark:bg-[#f5c438]/15 dark:text-[#f5c438] dark:border-[#f5c438]/40",
    dotClass: "bg-[#d99b00] dark:bg-[#f5c438]",
  },
  {
    key: "in_progress",
    label: "In Progress",
    assessmentLabel: "In Progress",
    eventTypes: ["assessment"],
    badgeClass:
      "bg-indigo-500/12 text-indigo-900 border-indigo-500/35 dark:bg-indigo-500/15 dark:text-indigo-300 dark:border-indigo-400/40",
    dotClass: "bg-indigo-600 dark:bg-indigo-400",
  },
  {
    key: "rescheduled",
    label: "Rescheduled",
    assessmentLabel: "Extended",
    eventTypes: ["interview", "assessment"],
    badgeClass:
      "bg-sky-500/12 text-sky-900 border-sky-500/35 dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-400/40",
    dotClass: "bg-sky-600 dark:bg-sky-400",
  },
  {
    key: "submitted",
    label: "Submitted",
    assessmentLabel: "Submitted",
    eventTypes: ["assessment"],
    badgeClass:
      "bg-teal-500/14 text-teal-900 border-teal-600/35 dark:bg-teal-500/15 dark:text-teal-300 dark:border-teal-400/40",
    dotClass: "bg-teal-600 dark:bg-teal-400",
  },
  {
    key: "completed",
    label: "Completed",
    assessmentLabel: "Completed",
    eventTypes: ["interview", "assessment"],
    badgeClass:
      "bg-emerald-500/15 text-emerald-950 border-emerald-600/35 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-400/40",
    dotClass: "bg-emerald-600 dark:bg-emerald-400",
  },
  {
    key: "cancelled",
    label: "Cancelled",
    assessmentLabel: "Cancelled",
    eventTypes: ["interview", "assessment"],
    badgeClass:
      "bg-red-500/12 text-red-900 border-red-600/35 dark:bg-red-500/15 dark:text-rose-300 dark:border-rose-400/40",
    dotClass: "bg-red-600 dark:bg-rose-400",
  },
] as const;

export const SCHEDULED_INTERVIEW_STATUS_MAP: Record<
  InterviewStatus,
  InterviewStatusMeta
> = SCHEDULED_INTERVIEW_STATUSES.reduce(
  (acc, item) => {
    acc[item.key] = item;
    return acc;
  },
  {} as Record<InterviewStatus, InterviewStatusMeta>,
);

export const ACTIVE_SCHEDULE_STATUS_KEYS: readonly InterviewStatus[] = [
  "scheduled",
  "in_progress",
  "rescheduled",
];

export const COMMON_ASSESSMENT_PLATFORMS = [
  "HackerRank",
  "LeetCode",
  "CodeSignal",
  "Codility",
  "TestGorilla",
  "HackerEarth",
  "GitHub",
  "Notion",
  "Google Forms",
  "Other",
] as const;

export const INTERVIEW_SCOPE_KEYS = ["upcoming", "past", "all"] as const;
export type InterviewScope = (typeof INTERVIEW_SCOPE_KEYS)[number];

export const INTERVIEW_DEFAULT_DURATION_MINUTES = 60;
export const INTERVIEW_DURATION_PRESETS = [30, 45, 60, 90, 120, 180] as const;

export const NON_SCHEDULABLE_APPLICATION_STATUSES: readonly ApplicationStatus[] =
  ["wishlist", "rejected", "ghosted"];

const NON_SCHEDULABLE_SET = new Set<ApplicationStatus>(
  NON_SCHEDULABLE_APPLICATION_STATUSES,
);

export function isApplicationSchedulable(status: ApplicationStatus): boolean {
  return !NON_SCHEDULABLE_SET.has(status);
}

export function getRoundTypesForEventType(
  eventType: ScheduleEventType,
): readonly InterviewRoundTypeMeta[] {
  return INTERVIEW_ROUND_TYPES.filter((r) => r.eventTypes.includes(eventType));
}

export function getStatusesForEventType(
  eventType: ScheduleEventType,
): readonly InterviewStatusMeta[] {
  return SCHEDULED_INTERVIEW_STATUSES.filter((s) =>
    s.eventTypes.includes(eventType),
  );
}

export function getScheduleEventTypeMeta(
  eventType: ScheduleEventType,
): ScheduleEventTypeMeta {
  return SCHEDULE_EVENT_TYPE_MAP[eventType];
}

export function getInterviewRoundTypeMeta(
  roundType: InterviewRoundType,
): InterviewRoundTypeMeta {
  return INTERVIEW_ROUND_TYPE_MAP[roundType];
}

export function getInterviewStatusMeta(
  status: InterviewStatus,
): InterviewStatusMeta {
  return SCHEDULED_INTERVIEW_STATUS_MAP[status];
}

export function getScheduleStatusLabel(
  status: InterviewStatus,
  eventType: ScheduleEventType = "interview",
): string {
  const meta = SCHEDULED_INTERVIEW_STATUS_MAP[status];
  if (eventType === "assessment" && meta.assessmentLabel) {
    return meta.assessmentLabel;
  }
  return meta.label;
}

export function isValidInterviewStatus(
  value: unknown,
): value is InterviewStatus {
  return (
    typeof value === "string" &&
    (SCHEDULED_INTERVIEW_STATUS_KEYS as readonly string[]).includes(value)
  );
}

export function isActiveScheduleStatus(status: InterviewStatus): boolean {
  return (ACTIVE_SCHEDULE_STATUS_KEYS as readonly string[]).includes(status);
}

const PROGRESSIVE_INTERVIEW_STAGES: readonly ApplicationStatus[] = [
  "screening",
  "round_1",
  "round_2",
  "round_3",
  "hr_final",
];

function nextProgressiveStage(current: ApplicationStatus): ApplicationStatus {
  const idx = PROGRESSIVE_INTERVIEW_STAGES.indexOf(current);
  if (idx === -1) return "round_1";
  if (idx < PROGRESSIVE_INTERVIEW_STAGES.length - 1) {
    return PROGRESSIVE_INTERVIEW_STAGES[idx + 1];
  }
  return current;
}

/**
 * Returns the recommended forward-moving application status when scheduling
 * an interview or assessment. Never regresses an application to an earlier
 * stage (nor changes offers/selected/closed applications).
 */
export function getSuggestedApplicationStatus(
  currentStatus: ApplicationStatus,
  eventType: ScheduleEventType,
  roundType: InterviewRoundType,
): ApplicationStatus {
  if (!isApplicationSchedulable(currentStatus)) {
    return currentStatus;
  }

  const currentOrder = APPLICATION_STATUS_MAP[currentStatus].order;
  // Don't automatically move backwards from offer/selected/withdrawn
  if (currentOrder >= APPLICATION_STATUS_MAP.offer.order) {
    return currentStatus;
  }

  let target: ApplicationStatus;

  if (eventType === "assessment") {
    if (roundType === "system_design" || roundType === "case_study") {
      target =
        currentOrder < APPLICATION_STATUS_MAP.round_1.order
          ? "screening"
          : currentStatus;
    } else {
      target = "screening";
    }
  } else {
    switch (roundType) {
      case "screening":
      case "assignment":
        target = "screening";
        break;
      case "hr_final":
        target = "hr_final";
        break;
      case "system_design":
        target =
          currentOrder < APPLICATION_STATUS_MAP.round_2.order
            ? "round_2"
            : nextProgressiveStage(currentStatus);
        break;
      case "behavioral":
        target =
          currentOrder < APPLICATION_STATUS_MAP.round_1.order
            ? "round_1"
            : nextProgressiveStage(currentStatus);
        break;
      case "technical":
        target =
          currentOrder < APPLICATION_STATUS_MAP.round_1.order
            ? "round_1"
            : nextProgressiveStage(currentStatus);
        break;
      default:
        target =
          currentStatus === "applied"
            ? "screening"
            : nextProgressiveStage(currentStatus);
    }
  }

  return APPLICATION_STATUS_MAP[target].order > currentOrder
    ? target
    : currentStatus;
}
