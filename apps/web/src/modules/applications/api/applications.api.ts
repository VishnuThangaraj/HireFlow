import api from "@/common/service/api";
import type { ApiResponse } from "@/modules/auth/types/auth.types";
import type {
  ApplicationFilters,
  ChangeStatusPayload,
  CreateApplicationPayload,
  JobApplication,
  UpdateApplicationPayload,
} from "../types/application.types";

export const applicationsApi = {
  async list(filters: ApplicationFilters = {}): Promise<JobApplication[]> {
    const params: Record<string, string> = {};
    if (filters.search?.trim()) params.search = filters.search.trim();
    if (filters.status) params.status = filters.status;
    if (filters.workType) params.workType = filters.workType;
    if (filters.dateFrom) params.dateFrom = filters.dateFrom;
    if (filters.dateTo) params.dateTo = filters.dateTo;
    if (filters.sortBy) params.sortBy = filters.sortBy;
    if (filters.sortOrder) params.sortOrder = filters.sortOrder;

    const res = await api.get<ApiResponse<{ applications: JobApplication[] }>>(
      "/applications",
      { params },
    );
    return res.data.data?.applications ?? [];
  },

  async getById(id: string): Promise<JobApplication> {
    const res = await api.get<ApiResponse<{ application: JobApplication }>>(
      `/applications/${id}`,
    );
    return res.data.data!.application;
  },

  async create(payload: CreateApplicationPayload): Promise<JobApplication> {
    const res = await api.post<ApiResponse<{ application: JobApplication }>>(
      "/applications",
      payload,
    );
    return res.data.data!.application;
  },

  async update(
    id: string,
    payload: UpdateApplicationPayload,
  ): Promise<JobApplication> {
    const res = await api.patch<ApiResponse<{ application: JobApplication }>>(
      `/applications/${id}`,
      payload,
    );
    return res.data.data!.application;
  },

  async changeStatus(
    id: string,
    payload: ChangeStatusPayload,
  ): Promise<JobApplication> {
    const res = await api.patch<ApiResponse<{ application: JobApplication }>>(
      `/applications/${id}/status`,
      payload,
    );
    return res.data.data!.application;
  },

  async remove(id: string): Promise<void> {
    await api.delete(`/applications/${id}`);
  },
};
