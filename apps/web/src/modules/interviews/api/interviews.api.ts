import api from "@/common/service/api";
import type { ApiResponse } from "@/modules/auth/types/auth.types";
import type {
  CreateInterviewPayload,
  InterviewFilters,
  ScheduledInterview,
  UpdateInterviewPayload,
} from "../types/interview.types";

export const interviewsApi = {
  async list(filters: InterviewFilters = {}): Promise<ScheduledInterview[]> {
    const params: Record<string, string> = {};
    if (filters.scope) params.scope = filters.scope;
    if (filters.eventType) params.eventType = filters.eventType;
    if (filters.status) params.status = filters.status;
    if (filters.roundType) params.roundType = filters.roundType;
    if (filters.mode) params.mode = filters.mode;
    if (filters.applicationId) params.applicationId = filters.applicationId;
    if (filters.search?.trim()) params.search = filters.search.trim();

    const res = await api.get<
      ApiResponse<{ interviews: ScheduledInterview[] }>
    >("/interviews", { params });
    return res.data.data?.interviews ?? [];
  },

  async getById(id: string): Promise<ScheduledInterview> {
    const res = await api.get<
      ApiResponse<{ interview: ScheduledInterview }>
    >(`/interviews/${id}`);
    return res.data.data!.interview;
  },

  async create(payload: CreateInterviewPayload): Promise<ScheduledInterview> {
    const res = await api.post<
      ApiResponse<{ interview: ScheduledInterview }>
    >("/interviews", payload);
    return res.data.data!.interview;
  },

  async update(
    id: string,
    payload: UpdateInterviewPayload,
  ): Promise<ScheduledInterview> {
    const res = await api.patch<
      ApiResponse<{ interview: ScheduledInterview }>
    >(`/interviews/${id}`, payload);
    return res.data.data!.interview;
  },

  async remove(id: string): Promise<void> {
    await api.delete(`/interviews/${id}`);
  },
};
