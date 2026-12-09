import type { Request, Response } from "express";
import { asyncHandler } from "../../common/utils/asyncHandler.js";
import { sendResponse } from "../../common/utils/response.js";
import {
  changeApplicationStatus,
  createApplication,
  deleteApplication,
  getApplicationById,
  listApplications,
  updateApplication,
} from "./applications.service.js";
import type {
  ChangeStatusInput,
  CreateApplicationInput,
  ListApplicationsQuery,
  UpdateApplicationInput,
} from "./applications.validation.js";

export const list = asyncHandler(async (req: Request, res: Response) => {
  const applications = await listApplications(
    req.user!.id,
    req.query as unknown as ListApplicationsQuery,
  );
  return sendResponse(res, 200, "Applications fetched", { applications });
});

export const create = asyncHandler(async (req: Request, res: Response) => {
  const application = await createApplication(
    req.user!.id,
    req.body as CreateApplicationInput,
  );
  return sendResponse(res, 201, "Application created", { application });
});

export const getOne = asyncHandler(async (req: Request, res: Response) => {
  const application = await getApplicationById(
    req.user!.id,
    String(req.params.id),
  );
  return sendResponse(res, 200, "Application fetched", { application });
});

export const update = asyncHandler(async (req: Request, res: Response) => {
  const application = await updateApplication(
    req.user!.id,
    String(req.params.id),
    req.body as UpdateApplicationInput,
  );
  return sendResponse(res, 200, "Application updated", { application });
});

export const updateStatus = asyncHandler(
  async (req: Request, res: Response) => {
    const application = await changeApplicationStatus(
      req.user!.id,
      String(req.params.id),
      req.body as ChangeStatusInput,
    );
    return sendResponse(res, 200, "Application status updated", {
      application,
    });
  },
);

export const remove = asyncHandler(async (req: Request, res: Response) => {
  const result = await deleteApplication(req.user!.id, String(req.params.id));
  return sendResponse(res, 200, "Application deleted", result);
});
