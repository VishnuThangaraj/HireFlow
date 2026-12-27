import type {
  ApplicationStatus,
  InterviewMode,
  InterviewRoundType,
  InterviewScope,
  InterviewStatus,
  ScheduleEventType,
  WorkType,
} from "@hireflow/shared";

export interface InterviewApplicationSummary {
  id: string;
  company: string;
  companyWebsite?: string;
  jobTitle: string;
  location: string;
  workType: WorkType;
  status: ApplicationStatus;
}

export interface ScheduledInterview {
  id: string;
  userId: string;
  applicationId: string;
  application: InterviewApplicationSummary | null;
  eventType: ScheduleEventType;
  title: string;
  roundType: InterviewRoundType;
  scheduledAt: string;
  durationMinutes: number;
  mode: InterviewMode;
  meetingLink?: string;
  location?: string;
  interviewer?: string;
  platform?: string;
  assessmentLink?: string;
  notes?: string;
  status: InterviewStatus;
  createdAt: string;
  updatedAt: string;
}

export interface InterviewFilters {
  scope?: InterviewScope;
  eventType?: ScheduleEventType | "";
  status?: string;
  roundType?: InterviewRoundType | "";
  mode?: InterviewMode | "";
  applicationId?: string;
  search?: string;
}

export interface CreateInterviewPayload {
  applicationId: string;
  eventType: ScheduleEventType;
  title: string;
  roundType: InterviewRoundType;
  scheduledAt: string;
  durationMinutes: number;
  mode?: InterviewMode;
  meetingLink?: string;
  location?: string;
  interviewer?: string;
  platform?: string;
  assessmentLink?: string;
  notes?: string;
  status?: InterviewStatus;
  applicationStatus?: ApplicationStatus | "";
}

export type UpdateInterviewPayload = Partial<
  Omit<CreateInterviewPayload, "applicationStatus">
>;
