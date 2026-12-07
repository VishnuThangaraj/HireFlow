import api, { type ApiEnvelope } from "@/common/service/api";
import type {
  DashboardOverview,
  RecentActivityItem,
} from "../types/dashboard.types";

export const dashboardApi = {
  async getOverview(): Promise<DashboardOverview> {
    const res = await api.get<ApiEnvelope<DashboardOverview>>(
      "/dashboard/overview",
    );
    return res.data.data!;
  },

  async getRecentActivity(): Promise<RecentActivityItem[]> {
    const res = await api.get<ApiEnvelope<RecentActivityItem[]>>(
      "/dashboard/activity",
    );
    return res.data.data!;
  },
};
