import type { Request, Response } from "express";
import { asyncHandler } from "../../common/utils/asyncHandler.js";
import { sendResponse } from "../../common/utils/response.js";
import {
  createInterview,
  deleteInterview,
  getInterviewById,
  listInterviews,
  updateInterview,
} from "./interviews.service.js";
import type {
  CreateInterviewInput,
  ListInterviewsQuery,
  UpdateInterviewInput,
} from "./interviews.validation.js";

export const list = asyncHandler(async (req: Request, res: Response) => {
  const interviews = await listInterviews(
    req.user!.id,
    req.query as unknown as ListInterviewsQuery,
  );
  return sendResponse(res, 200, "Interviews fetched", { interviews });
});

export const create = asyncHandler(async (req: Request, res: Response) => {
  const interview = await createInterview(
    req.user!.id,
    req.body as CreateInterviewInput,
  );
  return sendResponse(res, 201, "Interview scheduled", { interview });
});

export const getOne = asyncHandler(async (req: Request, res: Response) => {
  const interview = await getInterviewById(req.user!.id, String(req.params.id));
  return sendResponse(res, 200, "Interview fetched", { interview });
});

export const update = asyncHandler(async (req: Request, res: Response) => {
  const interview = await updateInterview(
    req.user!.id,
    String(req.params.id),
    req.body as UpdateInterviewInput,
  );
  return sendResponse(res, 200, "Interview updated", { interview });
});

export const remove = asyncHandler(async (req: Request, res: Response) => {
  const result = await deleteInterview(req.user!.id, String(req.params.id));
  return sendResponse(res, 200, "Interview deleted", result);
});
