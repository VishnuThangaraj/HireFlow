import type { Request, Response } from "express";
import { asyncHandler } from "../../common/utils/asyncHandler.js";
import { sendResponse } from "../../common/utils/response.js";
import {
  deleteResume,
  getResumeFileStream,
  listResumes,
  renameResume,
  uploadResume,
} from "./resumes.service.js";
import type {
  RenameResumeInput,
  UploadResumeBody,
} from "./resumes.validation.js";

export const list = asyncHandler(async (req: Request, res: Response) => {
  const resumes = await listResumes(req.user!.id);
  return sendResponse(res, 200, "Resumes fetched", { resumes });
});

export const upload = asyncHandler(async (req: Request, res: Response) => {
  const body = (req.body || {}) as UploadResumeBody;
  const resume = await uploadResume(req.user!.id, req.file, body.name);
  return sendResponse(res, 201, "Resume uploaded", { resume });
});

export const rename = asyncHandler(async (req: Request, res: Response) => {
  const resume = await renameResume(
    req.user!.id,
    String(req.params.id),
    req.body as RenameResumeInput,
  );
  return sendResponse(res, 200, "Resume renamed", { resume });
});

export const remove = asyncHandler(async (req: Request, res: Response) => {
  const result = await deleteResume(req.user!.id, String(req.params.id));
  return sendResponse(res, 200, "Resume deleted", result);
});

export const streamFile = asyncHandler(async (req: Request, res: Response) => {
  const isDownload = req.query.download === "1" || req.query.download === "true";
  const { stream, filename, mimeType, contentLength } =
    await getResumeFileStream(req.user!.id, String(req.params.id));

  res.setHeader("Content-Type", mimeType);
  res.setHeader(
    "Content-Disposition",
    `${isDownload ? "attachment" : "inline"}; filename="${filename}"`,
  );
  if (contentLength !== undefined) {
    res.setHeader("Content-Length", String(contentLength));
  }

  stream.pipe(res);
});
