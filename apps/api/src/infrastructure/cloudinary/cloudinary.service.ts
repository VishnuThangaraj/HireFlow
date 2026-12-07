import https from "node:https";
import { Readable } from "node:stream";
import type { UploadApiErrorResponse, UploadApiResponse } from "cloudinary";
import AppError from "../../common/errors/AppError.js";
import cloudinary, {
  isCloudinaryConfigured,
} from "../../config/cloudinary.js";
import env from "../../config/env.js";

const CLOUDINARY_UPLOAD_TIMEOUT_MS = 120_000;

// Dedicated agent prevents Node's default globalAgent socket timeout
// from aborting multipart uploads before Cloudinary finishes processing.
const cloudinaryHttpsAgent = new https.Agent({
  keepAlive: true,
  timeout: CLOUDINARY_UPLOAD_TIMEOUT_MS,
});

export type CloudinaryResourceType = "image" | "video" | "raw";
export type CloudinaryDeliveryType = "upload" | "authenticated" | "private";

export interface CloudinaryUploadOptions {
  folder?: string;
  resource_type?: "auto" | CloudinaryResourceType;
  filename_override?: string;
  public_id?: string;
  use_filename?: boolean;
  unique_filename?: boolean;
  overwrite?: boolean;
  type?: CloudinaryDeliveryType;
  transformation?: Array<Record<string, unknown>> | Record<string, unknown>;
}

export interface CloudinaryAssetDescriptor {
  publicId: string;
  resourceType?: CloudinaryResourceType;
  deliveryType?: CloudinaryDeliveryType;
  version?: number;
  format?: string;
  fileUrl?: string;
}

function getBaseCloudinaryFolder(): string {
  return (env.CLOUDINARY_FOLDER_NAME || "hireflow").replace(/^\/+|\/+$/g, "");
}

export function getDefaultResumesFolder(): string {
  return `${getBaseCloudinaryFolder()}/resumes`;
}

export function getDefaultProfileImagesFolder(): string {
  return `${getBaseCloudinaryFolder()}/profile-images`;
}

/**
 * Upload an in-memory file buffer directly to Cloudinary via stream.
 */
export function uploadBufferToCloudinary(
  buffer: Buffer,
  options: CloudinaryUploadOptions = {},
): Promise<UploadApiResponse> {
  if (!isCloudinaryConfigured) {
    return Promise.reject(new AppError("Cloudinary is not configured", 500));
  }

  return new Promise((resolve, reject) => {
    const uploadOptions: Record<string, unknown> = {
      resource_type: options.resource_type ?? "raw",
      filename_override: options.filename_override,
      public_id: options.public_id,
      use_filename: options.use_filename ?? true,
      unique_filename: options.unique_filename ?? true,
      overwrite: options.overwrite,
      type: options.type ?? "upload",
      transformation: options.transformation,
      agent: cloudinaryHttpsAgent,
      timeout: CLOUDINARY_UPLOAD_TIMEOUT_MS,
    };

    if (options.folder !== undefined) {
      uploadOptions.folder = options.folder;
    } else if (!options.public_id) {
      uploadOptions.folder = getDefaultResumesFolder();
    }

    const stream = cloudinary.uploader.upload_stream(
      uploadOptions,
      (error?: UploadApiErrorResponse, result?: UploadApiResponse) => {
        if (error || !result) {
          return reject(
            error instanceof Error
              ? error
              : new AppError(
                  error?.message || "Cloudinary upload failed",
                  502,
                ),
          );
        }
        resolve(result);
      },
    );
    stream.end(buffer);
  });
}

/**
 * Delete an asset from Cloudinary by public ID.
 */
export async function deleteFromCloudinary(
  publicId: string,
  resourceType: CloudinaryResourceType = "raw",
  deliveryType: CloudinaryDeliveryType = "upload",
): Promise<void> {
  if (!isCloudinaryConfigured) {
    throw new AppError("Cloudinary is not configured", 500);
  }

  const destroyOptions = {
    resource_type: resourceType,
    type: deliveryType,
    invalidate: true,
    agent: cloudinaryHttpsAgent,
    timeout: CLOUDINARY_UPLOAD_TIMEOUT_MS,
  };

  const result = (await cloudinary.uploader.destroy(
    publicId,
    destroyOptions,
  )) as { result?: string } | undefined;

  if (
    result?.result &&
    result.result !== "ok" &&
    result.result !== "not found"
  ) {
    throw new AppError(
      `Failed to delete file from Cloudinary (${result.result})`,
      502,
    );
  }
}

export function buildCloudinaryAssetUrl(
  asset: CloudinaryAssetDescriptor,
  forceSigned = false,
): string {
  const resourceType = asset.resourceType ?? "raw";
  const deliveryType = asset.deliveryType ?? "upload";

  if (asset.fileUrl && deliveryType === "upload" && !forceSigned) {
    return asset.fileUrl;
  }

  if (!isCloudinaryConfigured) {
    if (asset.fileUrl) return asset.fileUrl;
    throw new AppError("Cloudinary is not configured", 500);
  }

  const hasFormatSuffix =
    Boolean(asset.format) &&
    asset.publicId.toLowerCase().endsWith(`.${asset.format!.toLowerCase()}`);

  const resolvedFormat =
    resourceType !== "raw" && !hasFormatSuffix ? asset.format : undefined;

  return cloudinary.url(asset.publicId, {
    resource_type: resourceType,
    type: deliveryType,
    version: asset.version,
    format: resolvedFormat,
    sign_url: forceSigned || deliveryType !== "upload",
    secure: true,
  });
}

export function buildCloudinaryPrivateDownloadUrl(
  asset: CloudinaryAssetDescriptor,
): string {
  if (!isCloudinaryConfigured) {
    throw new AppError("Cloudinary is not configured", 500);
  }

  const resourceType = asset.resourceType ?? "raw";
  const deliveryType = asset.deliveryType ?? "upload";
  const hasFormatSuffix =
    Boolean(asset.format) &&
    asset.publicId.toLowerCase().endsWith(`.${asset.format!.toLowerCase()}`);
  const format =
    resourceType === "raw" || hasFormatSuffix ? "" : (asset.format ?? "");

  return cloudinary.utils.private_download_url(asset.publicId, format, {
    resource_type: resourceType,
    type: deliveryType,
  });
}

export async function fetchCloudinaryStream(
  asset: CloudinaryAssetDescriptor,
): Promise<{
  stream: Readable;
  contentLength?: number;
  contentType?: string;
}> {
  const primaryUrl = buildCloudinaryAssetUrl(asset);
  let response = await fetch(primaryUrl);

  if (
    (response.status === 401 || response.status === 403) &&
    isCloudinaryConfigured
  ) {
    const signedUrl = buildCloudinaryAssetUrl(asset, true);
    response = await fetch(signedUrl);

    if (response.status === 401 || response.status === 403) {
      const privateDownloadUrl = buildCloudinaryPrivateDownloadUrl(asset);
      response = await fetch(privateDownloadUrl);
    }
  }

  if (!response.ok) {
    throw new AppError(
      response.status === 404
        ? "Resume file not found in cloud storage"
        : "Failed to fetch resume file from cloud storage",
      response.status === 404 ? 404 : 502,
    );
  }

  if (!response.body) {
    throw new AppError("Empty response stream from cloud storage", 502);
  }

  const nodeStream = Readable.fromWeb(
    response.body as import("node:stream/web").ReadableStream,
  );
  const lengthHeader = response.headers.get("content-length");
  const parsedLength = lengthHeader ? parseInt(lengthHeader, 10) : NaN;

  return {
    stream: nodeStream,
    contentLength: Number.isFinite(parsedLength) ? parsedLength : undefined,
    contentType: response.headers.get("content-type") ?? undefined,
  };
}

export default {
  uploadBufferToCloudinary,
  deleteFromCloudinary,
  buildCloudinaryAssetUrl,
  fetchCloudinaryStream,
};
