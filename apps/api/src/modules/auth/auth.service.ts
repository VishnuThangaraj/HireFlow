import path from "node:path";
import bcrypt from "bcryptjs";
import {
  PROFILE_IMAGE_ALLOWED_EXTENSIONS,
  PROFILE_IMAGE_ALLOWED_MIME_TYPES,
  type UserRole,
} from "@hireflow/shared";
import AppError from "../../common/errors/AppError.js";
import { signAuthToken } from "../../common/utils/jwt.js";
import env from "../../config/env.js";
import {
  deleteFromCloudinary,
  getDefaultProfileImagesFolder,
  uploadBufferToCloudinary,
  type CloudinaryDeliveryType,
  type CloudinaryResourceType,
} from "../../infrastructure/cloudinary/cloudinary.service.js";
import { User, type IUser } from "./user.model.js";
import type {
  ChangePasswordInput,
  LoginInput,
  RegisterInput,
  UpdateProfileInput,
} from "./auth.validation.js";

export interface PublicUserDto {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  profileImageUrl: string | null;
  autoGhostingEnabled: boolean;
  createdAt: string;
}

export interface AuthResult {
  user: PublicUserDto;
  token: string;
}

export interface ProfileImageCloudGateway {
  upload: typeof uploadBufferToCloudinary;
  remove: typeof deleteFromCloudinary;
}

export const defaultProfileImageCloudGateway: ProfileImageCloudGateway = {
  upload: uploadBufferToCloudinary,
  remove: deleteFromCloudinary,
};

const PNG_SIGNATURE = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);

function formatMaxSizeLabel(bytes: number): string {
  if (bytes < 1024 * 1024) {
    return `${Math.round(bytes / 1024)}KB`;
  }
  const mb = bytes / (1024 * 1024);
  return `${Number.isInteger(mb) ? mb : mb.toFixed(1)}MB`;
}

function detectImageFormat(buffer: Buffer): "jpg" | "png" | "webp" | null {
  if (
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) {
    return "jpg";
  }

  if (buffer.length >= 8 && buffer.subarray(0, 8).equals(PNG_SIGNATURE)) {
    return "png";
  }

  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "webp";
  }

  return null;
}

function toPublicUser(
  user: Pick<
    IUser,
    "_id" | "name" | "email" | "role" | "profileImage" | "createdAt"
  > & { autoGhostingEnabled?: boolean },
): PublicUserDto {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
    profileImageUrl: user.profileImage?.url ?? null,
    autoGhostingEnabled: Boolean(user.autoGhostingEnabled),
    createdAt: user.createdAt.toISOString(),
  };
}

export async function registerUser(input: RegisterInput): Promise<AuthResult> {
  const existing = await User.findOne({ email: input.email }).lean();
  if (existing) {
    throw new AppError("An account with this email already exists", 409, [
      { field: "email", message: "An account with this email already exists" },
    ]);
  }

  const passwordHash = await bcrypt.hash(input.password, 10);
  const created = await User.create({
    name: input.name,
    email: input.email,
    passwordHash,
    role: "user",
  });

  const token = signAuthToken({
    sub: created._id.toString(),
    email: created.email,
    role: created.role,
  });

  return {
    user: toPublicUser(created),
    token,
  };
}

export async function loginUser(input: LoginInput): Promise<AuthResult> {
  const user = await User.findOne({ email: input.email }).select("+passwordHash");
  if (!user) {
    throw new AppError("Invalid email or password", 401);
  }

  const passwordMatches = await bcrypt.compare(input.password, user.passwordHash);
  if (!passwordMatches) {
    throw new AppError("Invalid email or password", 401);
  }

  const token = signAuthToken({
    sub: user._id.toString(),
    email: user.email,
    role: user.role,
  });

  return {
    user: toPublicUser(user),
    token,
  };
}

export async function getCurrentUser(userId: string): Promise<PublicUserDto> {
  const user = await User.findById(userId).lean();
  if (!user) {
    throw new AppError("User not found", 404);
  }

  return toPublicUser(
    user as Pick<
      IUser,
      | "_id"
      | "name"
      | "email"
      | "role"
      | "profileImage"
      | "autoGhostingEnabled"
      | "createdAt"
    >,
  );
}

export async function updateUserProfile(
  userId: string,
  input: UpdateProfileInput,
): Promise<AuthResult> {
  const user = await User.findById(userId);
  if (!user) {
    throw new AppError("User not found", 404);
  }

  if (input.email !== undefined && input.email !== user.email) {
    const existing = await User.findOne({
      email: input.email,
      _id: { $ne: user._id },
    }).lean();

    if (existing) {
      throw new AppError("An account with this email already exists", 409, [
        { field: "email", message: "An account with this email already exists" },
      ]);
    }
    user.email = input.email;
  }

  if (input.name !== undefined) {
    user.name = input.name;
  }

  if (input.autoGhostingEnabled !== undefined) {
    user.autoGhostingEnabled = input.autoGhostingEnabled;
  }

  await user.save();

  const token = signAuthToken({
    sub: user._id.toString(),
    email: user.email,
    role: user.role,
  });

  return {
    user: toPublicUser(user),
    token,
  };
}

export async function changeUserPassword(
  userId: string,
  input: ChangePasswordInput,
): Promise<void> {
  const user = await User.findById(userId).select("+passwordHash");
  if (!user) {
    throw new AppError("User not found", 404);
  }

  const passwordMatches = await bcrypt.compare(
    input.currentPassword,
    user.passwordHash,
  );
  if (!passwordMatches) {
    throw new AppError("Current password is incorrect", 400, [
      { field: "currentPassword", message: "Current password is incorrect" },
    ]);
  }

  user.passwordHash = await bcrypt.hash(input.newPassword, 10);
  await user.save();
}

export async function updateUserProfileImage(
  userId: string,
  file: Express.Multer.File | undefined,
  gateway: ProfileImageCloudGateway = defaultProfileImageCloudGateway,
): Promise<{ user: PublicUserDto }> {
  if (!file) {
    throw new AppError("Please select a profile image to upload", 400);
  }
  if (!file.buffer || file.size === 0 || file.buffer.length === 0) {
    throw new AppError("Cannot upload an empty profile image", 400);
  }

  const maxBytes = env.PROFILE_IMAGE_MAX_BYTES;
  const fileSize = Math.max(file.size, file.buffer.length);
  if (fileSize > maxBytes) {
    throw new AppError(
      `File size exceeds maximum allowed limit of ${formatMaxSizeLabel(maxBytes)}`,
      400,
    );
  }

  const originalFilename = (file.originalname || "avatar").slice(0, 255);
  const ext = path.extname(originalFilename).replace(".", "").toLowerCase();
  const mime = (file.mimetype || "").toLowerCase();
  const allowedMimes = PROFILE_IMAGE_ALLOWED_MIME_TYPES as readonly string[];
  const allowedExts = PROFILE_IMAGE_ALLOWED_EXTENSIONS as readonly string[];

  const mimeAllowed = allowedMimes.includes(mime);
  const extAllowed = ext.length > 0 && allowedExts.includes(ext);
  const hasAllowedType =
    (mimeAllowed && extAllowed) ||
    (mime === "application/octet-stream" && extAllowed);

  if (!hasAllowedType) {
    const supported = allowedExts.map((e) => `.${e}`).join(", ");
    throw new AppError(
      `Unsupported file type. Allowed formats: ${supported}`,
      400,
    );
  }

  const detectedFormat = detectImageFormat(file.buffer);
  if (!detectedFormat) {
    throw new AppError(
      "Invalid image file. Please upload a valid JPG, PNG, or WebP image.",
      400,
    );
  }

  const user = await User.findById(userId);
  if (!user) {
    throw new AppError("User not found", 404);
  }

  const previousImage = user.profileImage
    ? {
        publicId: user.profileImage.publicId,
        resourceType: user.profileImage.resourceType ?? "image",
        deliveryType: user.profileImage.deliveryType ?? "upload",
      }
    : null;

  const uploadResult = await gateway.upload(file.buffer, {
    folder: getDefaultProfileImagesFolder(),
    resource_type: "image",
    filename_override: originalFilename,
    use_filename: true,
    unique_filename: true,
    transformation: [
      { width: 512, height: 512, crop: "limit", quality: "auto" },
    ],
  });

  const resourceType: CloudinaryResourceType =
    uploadResult.resource_type === "raw" || uploadResult.resource_type === "video"
      ? uploadResult.resource_type
      : "image";
  const deliveryType: CloudinaryDeliveryType =
    uploadResult.type === "authenticated" || uploadResult.type === "private"
      ? uploadResult.type
      : "upload";

  user.profileImage = {
    url: uploadResult.secure_url,
    publicId: uploadResult.public_id,
    assetId: uploadResult.asset_id ?? undefined,
    resourceType,
    deliveryType,
    version: uploadResult.version ?? undefined,
    format: uploadResult.format ?? detectedFormat,
    bytes: uploadResult.bytes || file.buffer.length,
  };

  try {
    await user.save();
  } catch (err) {
    try {
      await gateway.remove(uploadResult.public_id, resourceType, deliveryType);
    } catch {
      // Best-effort rollback of newly uploaded Cloudinary asset
    }
    throw err;
  }

  if (
    previousImage?.publicId &&
    previousImage.publicId !== uploadResult.public_id
  ) {
    try {
      await gateway.remove(
        previousImage.publicId,
        previousImage.resourceType,
        previousImage.deliveryType,
      );
    } catch (cleanupError) {
      if (env.NODE_ENV !== "test") {
        console.warn(
          `[AUTH] Failed to remove old profile image (${previousImage.publicId}) from Cloudinary:`,
          cleanupError,
        );
      }
    }
  }

  return { user: toPublicUser(user) };
}

export async function deleteUserProfileImage(
  userId: string,
  gateway: ProfileImageCloudGateway = defaultProfileImageCloudGateway,
): Promise<{ user: PublicUserDto }> {
  const user = await User.findById(userId);
  if (!user) {
    throw new AppError("User not found", 404);
  }

  if (user.profileImage?.publicId) {
    await gateway.remove(
      user.profileImage.publicId,
      user.profileImage.resourceType ?? "image",
      user.profileImage.deliveryType ?? "upload",
    );
    user.profileImage = null;
    await user.save();
  }

  return { user: toPublicUser(user) };
}
