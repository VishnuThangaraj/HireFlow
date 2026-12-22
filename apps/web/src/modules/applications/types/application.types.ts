import type {
  ApplicationSortField,
  ApplicationStatus,
  WorkType,
} from "@hireflow/shared";

export interface StatusHistoryItem {
  id: string;
  fromStatus: ApplicationStatus | null;
  toStatus: ApplicationStatus;
  note?: string;
  changedAt: string;
}

export interface ApplicationResumeSummary {
  id: string;
  name: string;
  originalFilename: string;
  format: string;
  mimeType: string;
  bytes: number;
  fileUrl: string;
}

export interface JobApplication {
  id: string;
  userId: string;
  company: string;
  companyWebsite?: string;
  jobTitle: string;
  jobLink?: string;
  postLink?: string;
  coverLetterLink?: string;
  jobDescription?: string;
  location: string;
  workType: WorkType;
  salary?: string;
  source: string;
  appliedDate: string;
  contactPerson?: string;
  notes?: string;
  resumeId?: string | null;
  resume?: ApplicationResumeSummary | null;
  status: ApplicationStatus;
  statusHistory: StatusHistoryItem[];
  createdAt: string;
  updatedAt: string;
}

export interface ApplicationFilters {
  search?: string;
  status?: string;
  workType?: WorkType | "";
  dateFrom?: string;
  dateTo?: string;
  sortBy?: ApplicationSortField;
  sortOrder?: "asc" | "desc";
}

export interface CreateApplicationPayload {
  company: string;
  companyWebsite?: string;
  jobTitle: string;
  jobLink?: string;
  postLink?: string;
  coverLetterLink?: string;
  jobDescription?: string;
  location: string;
  workType: WorkType;
  salary?: string;
  source: string;
  appliedDate: string;
  contactPerson?: string;
  notes?: string;
  resumeId?: string | null;
  status: ApplicationStatus;
  statusNote?: string;
}

export type UpdateApplicationPayload = Partial<CreateApplicationPayload>;

export interface ChangeStatusPayload {
  status: ApplicationStatus;
  note?: string;
  changedAt?: string;
}
