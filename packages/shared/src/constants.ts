export const WORK_TYPE_KEYS = ["remote", "hybrid", "onsite"] as const;
export type WorkType = (typeof WORK_TYPE_KEYS)[number];

export interface WorkTypeMeta {
  readonly key: WorkType;
  readonly label: string;
}

export const WORK_TYPES: readonly WorkTypeMeta[] = [
  { key: "remote", label: "Remote" },
  { key: "hybrid", label: "Hybrid" },
  { key: "onsite", label: "Onsite" },
] as const;

export const WORK_TYPE_LABELS: Record<WorkType, string> = {
  remote: "Remote",
  hybrid: "Hybrid",
  onsite: "Onsite",
};

export const USER_ROLES = ["user", "admin"] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const APPLICATION_SORT_FIELDS = [
  "appliedDate",
  "updatedAt",
  "company",
  "jobTitle",
  "status",
] as const;
export type ApplicationSortField = (typeof APPLICATION_SORT_FIELDS)[number];

export const COMMON_JOB_SOURCES = [
  "LinkedIn",
  "Company Careers Page",
  "Referral",
  "Wellfound",
  "Indeed",
  "Glassdoor",
  "Recruiter Outreach",
  "Other",
] as const;

export const PROFILE_IMAGE_MAX_MB = 2;
export const PROFILE_IMAGE_MAX_BYTES = PROFILE_IMAGE_MAX_MB * 1024 * 1024;

export const PROFILE_IMAGE_ALLOWED_EXTENSIONS = [
  "jpg",
  "jpeg",
  "png",
  "webp",
] as const;

export const PROFILE_IMAGE_ALLOWED_MIME_TYPES = [
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
] as const;

export const AUTO_GHOSTING_INACTIVITY_MONTHS = 6;
