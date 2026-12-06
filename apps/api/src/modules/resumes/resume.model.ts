import mongoose, { Schema, type Document, type Model } from "mongoose";
import type {
  CloudinaryDeliveryType,
  CloudinaryResourceType,
} from "../../infrastructure/cloudinary/cloudinary.service.js";

export interface IResume extends Document {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  name: string;
  originalFilename: string;
  mimeType: string;
  format: string;
  bytes: number;
  cloudinaryPublicId: string;
  cloudinaryAssetId?: string;
  resourceType: CloudinaryResourceType;
  deliveryType: CloudinaryDeliveryType;
  version?: number;
  fileUrl: string;
  createdAt: Date;
  updatedAt: Date;
}

const resumeSchema = new Schema<IResume>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160,
    },
    originalFilename: {
      type: String,
      required: true,
      trim: true,
      maxlength: 255,
    },
    mimeType: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    format: {
      type: String,
      trim: true,
      maxlength: 20,
      default: "",
    },
    bytes: {
      type: Number,
      required: true,
      min: 1,
    },
    cloudinaryPublicId: {
      type: String,
      required: true,
      trim: true,
      maxlength: 300,
    },
    cloudinaryAssetId: {
      type: String,
      trim: true,
      maxlength: 120,
    },
    resourceType: {
      type: String,
      enum: ["image", "video", "raw"],
      required: true,
      default: "raw",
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
    fileUrl: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1000,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

resumeSchema.index({ userId: 1, createdAt: -1 });
resumeSchema.index({ userId: 1, name: 1 });

export const Resume: Model<IResume> =
  mongoose.models.Resume || mongoose.model<IResume>("Resume", resumeSchema);
export const ResumeModel = Resume;
