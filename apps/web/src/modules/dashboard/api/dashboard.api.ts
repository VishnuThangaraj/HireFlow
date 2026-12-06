import api, { type ApiEnvelope } from "@/common/service/api";
import type { DashboardOverview } from "../types/dashboard.types";

export const dashboardApi = {
  async getOverview(): Promise<DashboardOverview> {
    const res = await api.get<ApiEnvelope<DashboardOverview>>(
      "/dashboard/overview",
    );
    return res.data.data!;
  },
};
