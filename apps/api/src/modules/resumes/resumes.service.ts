import path from "node:path";
import type { Readable } from "node:stream";
import mongoose from "mongoose";
import AppError from "../../common/errors/AppError.js";
import {
  deleteFromCloudinary,
  fetchCloudinaryStream,
  getDefaultResumesFolder,
  uploadBufferToCloudinary,
  type CloudinaryDeliveryType,
  type CloudinaryResourceType,
} from "../../infrastructure/cloudinary/cloudinary.service.js";
import { Application } from "../applications/application.model.js";
import { Resume, type IResume } from "./resume.model.js";
import type { RenameResumeInput } from "./resumes.validation.js";

export interface LinkedApplicationSummary {
  id: string;
  company: string;
  jobTitle: string;
}

export interface ResumeDto {
  id: string;
  userId: string;
  name: string;
  originalFilename: string;
  mimeType: string;
  format: string;
  bytes: number;
  fileUrl: string;
  usageCount: number;
  linkedApplications: LinkedApplicationSummary[];
  createdAt: string;
  updatedAt: string;
}

export interface ResumeCloudGateway {
  upload: typeof uploadBufferToCloudinary;
  remove: typeof deleteFromCloudinary;
  fetchStream: typeof fetchCloudinaryStream;
}

export const defaultResumeCloudGateway: ResumeCloudGateway = {
  upload: uploadBufferToCloudinary,
  remove: deleteFromCloudinary,
  fetchStream: fetchCloudinaryStream,
};

const EXTENSION_TO_MIME: Record<string, string> = {
  pdf: "application/pdf",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  txt: "text/plain",
  rtf: "application/rtf",
};

const MIME_TO_EXTENSION: Record<string, string> = {
  "application/pdf": "pdf",
  "application/msword": "doc",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
  "text/plain": "txt",
  "application/rtf": "rtf",
  "text/rtf": "rtf",
};

function resolveFormatAndMime(
  originalFilename: string,
  rawMimeType: string,
): { format: string; mimeType: string } {
  const ext = path
    .extname(originalFilename)
    .replace(".", "")
    .toLowerCase()
    .slice(0, 20);
  const lowerMime = (rawMimeType || "").toLowerCase();

  const format = ext || MIME_TO_EXTENSION[lowerMime] || "";
  const mimeType =
    lowerMime && lowerMime !== "application/octet-stream"
      ? lowerMime
      : (EXTENSION_TO_MIME[format] ?? "application/octet-stream");

  return { format, mimeType };
}

function deriveDisplayName(originalFilename: string, customName?: string): string {
  const trimmedCustom = customName?.trim();
  if (trimmedCustom) {
    return trimmedCustom.slice(0, 160);
  }
  const ext = path.extname(originalFilename);
  const base = path.basename(originalFilename, ext).trim();
  return (base || "Resume").slice(0, 160);
}

function sanitizeDownloadFilename(name: string, format: string): string {
  const cleaned = name
    .replace(/[\r\n"/\\<>:*?|]+/g, "_")
    .replace(/\s+/g, " ")
    .trim();
  const base = cleaned || "resume";
  if (!format) return base;
  const suffix = `.${format.toLowerCase()}`;
  return base.toLowerCase().endsWith(suffix) ? base : `${base}${suffix}`;
}

export function serializeResume(
  doc: IResume,
  linkedApplications: LinkedApplicationSummary[] = [],
): ResumeDto {
  return {
    id: doc._id.toString(),
    userId: doc.userId.toString(),
    name: doc.name,
    originalFilename: doc.originalFilename,
    mimeType: doc.mimeType,
    format: doc.format,
    bytes: doc.bytes,
    fileUrl: doc.fileUrl,
    usageCount: linkedApplications.length,
    linkedApplications,
    createdAt: new Date(doc.createdAt).toISOString(),
    updatedAt: new Date(doc.updatedAt).toISOString(),
  };
}

async function getLinkedApplicationsMap(
  userId: string,
  resumeIds?: mongoose.Types.ObjectId[],
): Promise<Map<string, LinkedApplicationSummary[]>> {
  const filter: Record<string, unknown> = {
    userId: new mongoose.Types.ObjectId(userId),
    resumeId:
      resumeIds && resumeIds.length > 0 ? { $in: resumeIds } : { $ne: null },
  };

  const apps = await Application.find(filter)
    .select("_id company jobTitle resumeId")
    .sort({ appliedDate: -1 })
    .lean();

  const map = new Map<string, LinkedApplicationSummary[]>();
  for (const app of apps) {
    if (!app.resumeId) continue;
    const key = app.resumeId.toString();
    const list = map.get(key) ?? [];
    list.push({
      id: app._id.toString(),
      company: app.company,
      jobTitle: app.jobTitle,
    });
    map.set(key, list);
  }
  return map;
}

export async function listResumes(userId: string): Promise<ResumeDto[]> {
  const docs = await Resume.find({
    userId: new mongoose.Types.ObjectId(userId),
  }).sort({ createdAt: -1 });

  if (docs.length === 0) return [];

  const linkedMap = await getLinkedApplicationsMap(
    userId,
    docs.map((d) => d._id),
  );

  return docs.map((doc) =>
    serializeResume(doc, linkedMap.get(doc._id.toString()) ?? []),
  );
}

export async function uploadResume(
  userId: string,
  file: Express.Multer.File | undefined,
  customName?: string,
  gateway: ResumeCloudGateway = defaultResumeCloudGateway,
): Promise<ResumeDto> {
  if (!file) {
    throw new AppError("Please select a resume file to upload", 400);
  }
  if (!file.buffer || file.size === 0) {
    throw new AppError("Cannot upload an empty resume file", 400);
  }

  const originalFilename = (file.originalname || "resume.pdf").slice(0, 255);
  const { format, mimeType } = resolveFormatAndMime(
    originalFilename,
    file.mimetype,
  );
  const name = deriveDisplayName(originalFilename, customName);

  const uploadResult = await gateway.upload(file.buffer, {
    folder: getDefaultResumesFolder(),
    resource_type: "raw",
    filename_override: originalFilename,
    use_filename: true,
    unique_filename: true,
  });

  const resourceType: CloudinaryResourceType =
    uploadResult.resource_type === "image" || uploadResult.resource_type === "video"
      ? uploadResult.resource_type
      : "raw";
  const deliveryType: CloudinaryDeliveryType =
    uploadResult.type === "authenticated" || uploadResult.type === "private"
      ? uploadResult.type
      : "upload";

  const doc = await Resume.create({
    userId: new mongoose.Types.ObjectId(userId),
    name,
    originalFilename,
    mimeType,
    format,
    bytes: uploadResult.bytes || file.size,
    cloudinaryPublicId: uploadResult.public_id,
    cloudinaryAssetId: uploadResult.asset_id ?? undefined,
    resourceType,
    deliveryType,
    version: uploadResult.version ?? undefined,
    fileUrl: uploadResult.secure_url,
  });

  return serializeResume(doc, []);
}

export async function renameResume(
  userId: string,
  resumeId: string,
  input: RenameResumeInput,
): Promise<ResumeDto> {
  const doc = await Resume.findOne({
    _id: resumeId,
    userId: new mongoose.Types.ObjectId(userId),
  });

  if (!doc) {
    throw new AppError("Resume not found", 404);
  }

  doc.name = input.name;
  await doc.save();

  const linkedMap = await getLinkedApplicationsMap(userId, [doc._id]);
  return serializeResume(doc, linkedMap.get(doc._id.toString()) ?? []);
}

export async function deleteResume(
  userId: string,
  resumeId: string,
  gateway: ResumeCloudGateway = defaultResumeCloudGateway,
): Promise<{ id: string }> {
  const doc = await Resume.findOne({
    _id: resumeId,
    userId: new mongoose.Types.ObjectId(userId),
  });

  if (!doc) {
    throw new AppError("Resume not found", 404);
  }

  const usageCount = await Application.countDocuments({
    userId: new mongoose.Types.ObjectId(userId),
    resumeId: doc._id,
  });

  if (usageCount > 0) {
    throw new AppError(
      `Cannot delete "${doc.name}" because it is attached to ${usageCount} job application${usageCount === 1 ? "" : "s"}.`,
      409,
    );
  }

  await gateway.remove(
    doc.cloudinaryPublicId,
    doc.resourceType,
    doc.deliveryType,
  );
  await doc.deleteOne();

  return { id: doc._id.toString() };
}

export async function getResumeFileStream(
  userId: string,
  resumeId: string,
  gateway: ResumeCloudGateway = defaultResumeCloudGateway,
): Promise<{
  stream: Readable;
  filename: string;
  mimeType: string;
  contentLength?: number;
}> {
  const doc = await Resume.findOne({
    _id: resumeId,
    userId: new mongoose.Types.ObjectId(userId),
  });

  if (!doc) {
    throw new AppError("Resume not found", 404);
  }

  const result = await gateway.fetchStream({
    publicId: doc.cloudinaryPublicId,
    resourceType: doc.resourceType,
    deliveryType: doc.deliveryType,
    version: doc.version,
    format: doc.format,
    fileUrl: doc.fileUrl,
  });

  return {
    stream: result.stream,
    filename: sanitizeDownloadFilename(doc.name, doc.format),
    mimeType: doc.mimeType || result.contentType || "application/octet-stream",
    contentLength: result.contentLength,
  };
}
