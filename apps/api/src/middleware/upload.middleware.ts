import path from "node:path";
import type { NextFunction, Request, Response } from "express";
import multer from "multer";
import AppError from "../common/errors/AppError.js";

export interface UploadMiddlewareOptions {
  /** Maximum file size in bytes (default: 10MB) */
  maxFileSize?: number;
  /** Maximum number of files allowed (default: 1) */
  maxFiles?: number;
  /** Allowed MIME types */
  allowedMimeTypes?: string[];
  /** Allowed lowercase file extensions without dot (e.g. ['pdf', 'docx']) */
  allowedExtensions?: string[];
  /** Specific form field name (if omitted, accepts any field name via upload.any()) */
  fieldName?: string;
}

const DEFAULT_MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB
const DEFAULT_MAX_FILES = 1;

const RESUME_ALLOWED_MIME_TYPES = [
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "text/plain",
  "application/rtf",
  "text/rtf",
];

const RESUME_ALLOWED_EXTENSIONS = ["pdf", "doc", "docx", "txt", "rtf"];

function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) {
    return `${Math.round(bytes / 1024)}KB`;
  }
  return `${Math.round(bytes / (1024 * 1024))}MB`;
}

/**
 * Reusable Multer memory-storage upload middleware
 * with structured error handling and file size/type validation.
 */
export function createUploadMiddleware(options: UploadMiddlewareOptions = {}) {
  const maxFileSize = options.maxFileSize ?? DEFAULT_MAX_FILE_SIZE;
  const maxFiles = options.maxFiles ?? DEFAULT_MAX_FILES;
  const allowedMimeTypes = options.allowedMimeTypes;
  const allowedExtensions = options.allowedExtensions;

  const storage = multer.memoryStorage();

  const upload = multer({
    storage,
    limits: {
      fileSize: maxFileSize,
      files: maxFiles,
    },
    fileFilter: (_req, file, cb) => {
      const mime = (file.mimetype || "").toLowerCase();
      const ext = path.extname(file.originalname || "").replace(".", "").toLowerCase();

      const mimeMatches =
        !allowedMimeTypes ||
        allowedMimeTypes.length === 0 ||
        allowedMimeTypes.includes(mime);

      const extMatches =
        !allowedExtensions ||
        allowedExtensions.length === 0 ||
        (ext.length > 0 && allowedExtensions.includes(ext));

      // Allow if MIME matches, or if browser sent generic octet-stream with a valid extension
      const isValid =
        (mimeMatches && extMatches) ||
        (mime === "application/octet-stream" && extMatches);

      if (!isValid) {
        const supported = allowedExtensions?.length
          ? allowedExtensions.map((e) => `.${e}`).join(", ")
          : allowedMimeTypes?.join(", ") || "supported formats";
        return cb(
          new AppError(
            `Unsupported file type. Allowed formats: ${supported}`,
            400,
          ),
        );
      }

      cb(null, true);
    },
  });

  const handler = options.fieldName
    ? upload.single(options.fieldName)
    : upload.any();

  return (req: Request, res: Response, next: NextFunction) => {
    handler(req, res, (err) => {
      if (err) {
        if (err instanceof multer.MulterError) {
          if (err.code === "LIMIT_FILE_SIZE") {
            return next(
              new AppError(
                `File size exceeds maximum allowed limit of ${formatBytes(maxFileSize)}`,
                400,
              ),
            );
          }
          if (err.code === "LIMIT_FILE_COUNT") {
            return next(
              new AppError(
                `Maximum ${maxFiles} file${maxFiles > 1 ? "s" : ""} can be uploaded at once`,
                400,
              ),
            );
          }
          if (err.code === "LIMIT_UNEXPECTED_FILE") {
            return next(
              new AppError(
                `Unexpected field for file upload: ${err.field || "unknown"}`,
                400,
              ),
            );
          }
          return next(new AppError(`Upload error: ${err.message}`, 400));
        }

        if (err instanceof AppError) {
          return next(err);
        }

        return next(
          new AppError(err.message || "Failed to process file upload", 400),
        );
      }

      next();
    });
  };
}

/**
 * Resume upload middleware (PDF, DOC, DOCX, TXT, RTF up to 10MB, single file under "file")
 */
export const resumeUploadMiddleware = createUploadMiddleware({
  maxFileSize: 10 * 1024 * 1024,
  maxFiles: 1,
  fieldName: "file",
  allowedMimeTypes: RESUME_ALLOWED_MIME_TYPES,
  allowedExtensions: RESUME_ALLOWED_EXTENSIONS,
});

export default createUploadMiddleware;
