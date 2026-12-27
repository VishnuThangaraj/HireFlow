export const INTERVIEW_ROUND_TYPE_KEYS = [
  "screening",
  "technical",
  "system_design",
  "behavioral",
  "hr_final",
  "assignment",
  "other",
] as const;

export type InterviewRoundType = (typeof INTERVIEW_ROUND_TYPE_KEYS)[number];

export interface InterviewRoundTypeMeta {
  readonly key: InterviewRoundType;
  readonly label: string;
  readonly badgeClass: string;
  readonly dotClass: string;
}

export const INTERVIEW_ROUND_TYPES: readonly InterviewRoundTypeMeta[] = [
  {
    key: "screening",
    label: "Screening",
    badgeClass:
      "bg-sky-500/12 text-sky-900 border-sky-500/35 dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-400/40",
    dotClass: "bg-sky-600 dark:bg-sky-400",
  },
  {
    key: "technical",
    label: "Technical",
    badgeClass:
      "bg-indigo-500/12 text-indigo-900 border-indigo-500/35 dark:bg-indigo-500/15 dark:text-indigo-300 dark:border-indigo-400/40",
    dotClass: "bg-indigo-600 dark:bg-indigo-400",
  },
  {
    key: "system_design",
    label: "System Design",
    badgeClass:
      "bg-violet-500/12 text-violet-900 border-violet-500/35 dark:bg-violet-500/15 dark:text-violet-300 dark:border-violet-400/40",
    dotClass: "bg-violet-600 dark:bg-violet-400",
  },
  {
    key: "behavioral",
    label: "Behavioral",
    badgeClass:
      "bg-teal-500/14 text-teal-900 border-teal-600/35 dark:bg-teal-500/15 dark:text-teal-300 dark:border-teal-400/40",
    dotClass: "bg-teal-600 dark:bg-teal-400",
  },
  {
    key: "hr_final",
    label: "HR / Final",
    badgeClass:
      "bg-orange-500/15 text-orange-950 border-orange-600/35 dark:bg-orange-500/15 dark:text-orange-300 dark:border-orange-400/40",
    dotClass: "bg-orange-700 dark:bg-orange-400",
  },
  {
    key: "assignment",
    label: "Assignment Review",
    badgeClass:
      "bg-fuchsia-500/12 text-fuchsia-900 border-fuchsia-500/35 dark:bg-fuchsia-500/15 dark:text-fuchsia-300 dark:border-fuchsia-400/40",
    dotClass: "bg-fuchsia-700 dark:bg-fuchsia-400",
  },
  {
    key: "other",
    label: "Other",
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
  "rescheduled",
  "completed",
  "cancelled",
] as const;

export type InterviewStatus = (typeof SCHEDULED_INTERVIEW_STATUS_KEYS)[number];

export interface InterviewStatusMeta {
  readonly key: InterviewStatus;
  readonly label: string;
  readonly badgeClass: string;
  readonly dotClass: string;
}

export const SCHEDULED_INTERVIEW_STATUSES: readonly InterviewStatusMeta[] = [
  {
    key: "scheduled",
    label: "Scheduled",
    badgeClass:
      "bg-[#f5b700]/22 text-[#5c4300] border-[#d99b00]/45 dark:bg-[#f5c438]/15 dark:text-[#f5c438] dark:border-[#f5c438]/40",
    dotClass: "bg-[#d99b00] dark:bg-[#f5c438]",
  },
  {
    key: "rescheduled",
    label: "Rescheduled",
    badgeClass:
      "bg-sky-500/12 text-sky-900 border-sky-500/35 dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-400/40",
    dotClass: "bg-sky-600 dark:bg-sky-400",
  },
  {
    key: "completed",
    label: "Completed",
    badgeClass:
      "bg-emerald-500/15 text-emerald-950 border-emerald-600/35 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-400/40",
    dotClass: "bg-emerald-600 dark:bg-emerald-400",
  },
  {
    key: "cancelled",
    label: "Cancelled",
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

export const INTERVIEW_SCOPE_KEYS = ["upcoming", "past", "all"] as const;
export type InterviewScope = (typeof INTERVIEW_SCOPE_KEYS)[number];

export const INTERVIEW_DEFAULT_DURATION_MINUTES = 60;
export const INTERVIEW_DURATION_PRESETS = [30, 45, 60, 90, 120] as const;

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

export function isValidInterviewStatus(
  value: unknown,
): value is InterviewStatus {
  return (
    typeof value === "string" &&
    (SCHEDULED_INTERVIEW_STATUS_KEYS as readonly string[]).includes(value)
  );
}
