export type StatusStage =
  | "planned"
  | "active"
  | "interview"
  | "positive"
  | "closed";

export interface ApplicationStatusMeta {
  readonly key: ApplicationStatus;
  readonly label: string;
  readonly order: number;
  readonly stage: StatusStage;
  readonly description: string;
  readonly colorHex: string;
  readonly dotClass: string;
  readonly badgeClass: string;
  readonly columnAccentClass: string;
}

export const APPLICATION_STATUS_KEYS = [
  "wishlist",
  "applied",
  "screening",
  "round_1",
  "round_2",
  "round_3",
  "hr_final",
  "offer",
  "selected",
  "rejected",
  "ghosted",
  "withdrawn",
] as const;

export type ApplicationStatus = (typeof APPLICATION_STATUS_KEYS)[number];

export const APPLICATION_STATUSES: readonly ApplicationStatusMeta[] = [
  {
    key: "wishlist",
    label: "Wishlist",
    order: 1,
    stage: "planned",
    description: "Saved role to apply for soon",
    colorHex: "#6b6860",
    dotClass: "bg-stone-500 dark:bg-stone-400",
    badgeClass:
      "bg-[#ece9df] text-[#474642] border-[#141413]/20 dark:bg-stone-800/70 dark:text-stone-300 dark:border-stone-600/60",
    columnAccentClass: "border-t-stone-500 dark:border-t-stone-400",
  },
  {
    key: "applied",
    label: "Applied",
    order: 2,
    stage: "active",
    description: "Application submitted",
    colorHex: "#d99b00",
    dotClass: "bg-[#d99b00] dark:bg-[#f5c438]",
    badgeClass:
      "bg-[#f5b700]/20 text-[#5c4300] border-[#d99b00]/45 dark:bg-[#f5c438]/15 dark:text-[#f5c438] dark:border-[#f5c438]/40",
    columnAccentClass: "border-t-[#f5b700] dark:border-t-[#f5c438]",
  },
  {
    key: "screening",
    label: "Screening",
    order: 3,
    stage: "active",
    description: "Recruiter screen or assessment",
    colorHex: "#0284c7",
    dotClass: "bg-sky-600 dark:bg-sky-400",
    badgeClass:
      "bg-sky-500/12 text-sky-900 border-sky-500/35 dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-400/40",
    columnAccentClass: "border-t-sky-600 dark:border-t-sky-400",
  },
  {
    key: "round_1",
    label: "Round 1",
    order: 4,
    stage: "interview",
    description: "First interview round",
    colorHex: "#4f46e5",
    dotClass: "bg-indigo-600 dark:bg-indigo-400",
    badgeClass:
      "bg-indigo-500/12 text-indigo-900 border-indigo-500/35 dark:bg-indigo-500/15 dark:text-indigo-300 dark:border-indigo-400/40",
    columnAccentClass: "border-t-indigo-600 dark:border-t-indigo-400",
  },
  {
    key: "round_2",
    label: "Round 2",
    order: 5,
    stage: "interview",
    description: "Second interview round",
    colorHex: "#7c3aed",
    dotClass: "bg-violet-600 dark:bg-violet-400",
    badgeClass:
      "bg-violet-500/12 text-violet-900 border-violet-500/35 dark:bg-violet-500/15 dark:text-violet-300 dark:border-violet-400/40",
    columnAccentClass: "border-t-violet-600 dark:border-t-violet-400",
  },
  {
    key: "round_3",
    label: "Round 3",
    order: 6,
    stage: "interview",
    description: "Third interview round",
    colorHex: "#a21caf",
    dotClass: "bg-fuchsia-700 dark:bg-fuchsia-400",
    badgeClass:
      "bg-fuchsia-500/12 text-fuchsia-900 border-fuchsia-500/35 dark:bg-fuchsia-500/15 dark:text-fuchsia-300 dark:border-fuchsia-400/40",
    columnAccentClass: "border-t-fuchsia-600 dark:border-t-fuchsia-400",
  },
  {
    key: "hr_final",
    label: "HR / Final round",
    order: 7,
    stage: "interview",
    description: "Final executive or HR round",
    colorHex: "#c2410c",
    dotClass: "bg-orange-700 dark:bg-orange-400",
    badgeClass:
      "bg-orange-500/15 text-orange-950 border-orange-600/35 dark:bg-orange-500/15 dark:text-orange-300 dark:border-orange-400/40",
    columnAccentClass: "border-t-orange-600 dark:border-t-orange-400",
  },
  {
    key: "offer",
    label: "Offer",
    order: 8,
    stage: "positive",
    description: "Written or verbal offer received",
    colorHex: "#0d9488",
    dotClass: "bg-teal-600 dark:bg-teal-400",
    badgeClass:
      "bg-teal-500/14 text-teal-900 border-teal-600/35 dark:bg-teal-500/15 dark:text-teal-300 dark:border-teal-400/40",
    columnAccentClass: "border-t-teal-600 dark:border-t-teal-400",
  },
  {
    key: "selected",
    label: "Selected",
    order: 9,
    stage: "positive",
    description: "Offer accepted / selected",
    colorHex: "#15803d",
    dotClass: "bg-emerald-600 dark:bg-emerald-400",
    badgeClass:
      "bg-emerald-500/15 text-emerald-950 border-emerald-600/35 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-400/40",
    columnAccentClass: "border-t-emerald-600 dark:border-t-emerald-400",
  },
  {
    key: "rejected",
    label: "Rejected",
    order: 10,
    stage: "closed",
    description: "Not moving forward",
    colorHex: "#dc2626",
    dotClass: "bg-red-600 dark:bg-rose-400",
    badgeClass:
      "bg-red-500/12 text-red-900 border-red-600/35 dark:bg-red-500/15 dark:text-rose-300 dark:border-rose-400/40",
    columnAccentClass: "border-t-red-600 dark:border-t-rose-400",
  },
  {
    key: "ghosted",
    label: "Ghosted",
    order: 11,
    stage: "closed",
    description: "No response after application or interview follow-ups",
    colorHex: "#71717a",
    dotClass: "bg-zinc-500 dark:bg-zinc-400",
    badgeClass:
      "bg-zinc-500/12 text-zinc-800 border-dashed border-zinc-500/50 dark:bg-zinc-500/18 dark:text-zinc-300 dark:border-zinc-400/45",
    columnAccentClass: "border-t-zinc-500 dark:border-t-zinc-400",
  },
  {
    key: "withdrawn",
    label: "Withdrawn",
    order: 12,
    stage: "closed",
    description: "Candidate withdrew application",
    colorHex: "#64748b",
    dotClass: "bg-slate-600 dark:bg-slate-400",
    badgeClass:
      "bg-slate-500/12 text-slate-800 border-slate-500/35 dark:bg-slate-500/15 dark:text-slate-300 dark:border-slate-400/40",
    columnAccentClass: "border-t-slate-500 dark:border-t-slate-400",
  },
] as const;

export const APPLICATION_STATUS_MAP: Record<
  ApplicationStatus,
  ApplicationStatusMeta
> = APPLICATION_STATUSES.reduce(
  (acc, item) => {
    acc[item.key] = item;
    return acc;
  },
  {} as Record<ApplicationStatus, ApplicationStatusMeta>,
);

export const INTERVIEW_STATUS_KEYS: readonly ApplicationStatus[] = [
  "screening",
  "round_1",
  "round_2",
  "round_3",
  "hr_final",
  "offer",
  "selected",
];

export const ACTIVE_PIPELINE_STATUS_KEYS: readonly ApplicationStatus[] = [
  "applied",
  "screening",
  "round_1",
  "round_2",
  "round_3",
  "hr_final",
  "offer",
];

export function isValidApplicationStatus(
  value: unknown,
): value is ApplicationStatus {
  return (
    typeof value === "string" &&
    (APPLICATION_STATUS_KEYS as readonly string[]).includes(value)
  );
}

export function getStatusMeta(
  status: ApplicationStatus,
): ApplicationStatusMeta {
  return APPLICATION_STATUS_MAP[status];
}
