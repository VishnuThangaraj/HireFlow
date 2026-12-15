import mongoose, { Schema, type Document, type Model } from "mongoose";
import { USER_ROLES, type UserRole } from "@hireflow/shared";
import type {
  CloudinaryDeliveryType,
  CloudinaryResourceType,
} from "../../infrastructure/cloudinary/cloudinary.service.js";

export interface IUserProfileImage {
  url: string;
  publicId: string;
  assetId?: string;
  resourceType: CloudinaryResourceType;
  deliveryType: CloudinaryDeliveryType;
  version?: number;
  format?: string;
  bytes?: number;
}

export interface IUser extends Document {
  _id: mongoose.Types.ObjectId;
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  profileImage?: IUserProfileImage | null;
  autoGhostingEnabled: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const userProfileImageSchema = new Schema<IUserProfileImage>(
  {
    url: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1000,
    },
    publicId: {
      type: String,
      required: true,
      trim: true,
      maxlength: 300,
    },
    assetId: {
      type: String,
      trim: true,
      maxlength: 120,
    },
    resourceType: {
      type: String,
      enum: ["image", "video", "raw"],
      required: true,
      default: "image",
    },
    deliveryType: {
      type: String,
      enum: ["upload", "authenticated", "private"],
      required: true,
      default: "upload",
    },
    version: {
      type: Number,
    },
    format: {
      type: String,
      trim: true,
      maxlength: 20,
    },
    bytes: {
      type: Number,
      min: 1,
    },
  },
  { _id: false },
);

const userSchema = new Schema<IUser>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 80,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    role: {
      type: String,
      enum: USER_ROLES,
      default: "user",
      required: true,
    },
    profileImage: {
      type: userProfileImageSchema,
      default: null,
    },
    autoGhostingEnabled: {
      type: Boolean,
      default: false,
      required: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

export const User: Model<IUser> =
  mongoose.models.User || mongoose.model<IUser>("User", userSchema);
export const UserModel = User;
