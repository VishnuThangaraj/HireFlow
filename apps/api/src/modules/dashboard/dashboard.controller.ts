import type { Request, Response } from "express";
import { asyncHandler } from "../../common/utils/asyncHandler.js";
import { sendResponse } from "../../common/utils/response.js";
import { getDashboardOverview, getRecentActivity } from "./dashboard.service.js";

export const overview = asyncHandler(async (req: Request, res: Response) => {
  const data = await getDashboardOverview(req.user!.id);
  return sendResponse(res, 200, "Dashboard overview fetched", data);
});

export const recentActivity = asyncHandler(
  async (req: Request, res: Response) => {
    const data = await getRecentActivity(req.user!.id);
    return sendResponse(res, 200, "Recent activity fetched", data);
  },
);
